import { NextRequest, NextResponse } from "next/server";
import { applyAction, loadGame, newGame, portfolioBreakdown, restartCompany, simulationOf, stepMs } from "../../../game/engine";
import type { GameState } from "../../../game/engine";
import {validAction,validLedger,validRequestId} from "../../../lib/validation";

export const runtime="nodejs";
export const dynamic="force-dynamic";
const ACCESS="bw_access",REFRESH="bw_refresh";
type Config={url:string;anon:string;service:string};
type Tokens={access_token:string;refresh_token:string;expires_in:number};
type Session={id:string;access:string;tokens?:Tokens};
type Saved={state:GameState;revision:number;accountIdentifier?:string;conflict?:boolean;duplicate?:boolean;rateLimited?:boolean};
class ApiError extends Error{constructor(public status:number,message:string){super(message);}}

function config():Config|null{
  const url=process.env.SUPABASE_URL?.replace(/\/$/,""),anon=process.env.SUPABASE_ANON_KEY,service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!anon||!service)return null;
  if(!/^https:\/\/[^/]+$/.test(url))throw new ApiError(503,"Invalid Supabase URL in .env.local.");
  return {url,anon,service};
}
function json(body:unknown,status=200){return NextResponse.json(body,{status,headers:{"Cache-Control":"no-store, private","Vary":"Cookie"}});}
function cookieOptions(req:NextRequest){return {httpOnly:true,sameSite:"strict" as const,secure:req.nextUrl.protocol==="https:"||process.env.BLACKWELL_APP_ORIGIN?.startsWith("https://")===true,path:"/"};}
function finish(req:NextRequest,res:NextResponse,t?:Tokens){
  if(t){res.cookies.set(ACCESS,t.access_token,{...cookieOptions(req),maxAge:Math.max(60,t.expires_in||3600)});
    res.cookies.set(REFRESH,t.refresh_token,{...cookieOptions(req),maxAge:60*60*24*7});}
  return res;
}
function clear(req:NextRequest,res:NextResponse){
  for(const n of [ACCESS,REFRESH])res.cookies.set(n,"",{...cookieOptions(req),maxAge:0});
  return res;
}
async function fetchApi(c:Config,path:string,body?:unknown,access?:string,service=false){
  const key=service?c.service:c.anon;
  const response=await fetch(c.url+path,{method:body===undefined?"GET":"POST",headers:{apikey:key,Authorization:"Bearer "+(access??key),"Content-Type":"application/json"},body:body===undefined?undefined:JSON.stringify(body),cache:"no-store",signal:AbortSignal.timeout(15000)});
  return response;
}
async function token(c:Config,grant:"password"|"refresh_token",body:unknown):Promise<Tokens|null>{
  const res=await fetchApi(c,"/auth/v1/token?grant_type="+grant,body);
  if(!res.ok){if(res.status===400||res.status===401||res.status===403)return null;throw new ApiError(res.status===429?429:503,"Authentication is temporarily unavailable.");}
  const t=await res.json() as Tokens;
  if(typeof t.access_token!=="string"||typeof t.refresh_token!=="string")throw new ApiError(503,"Invalid authentication response.");
  return t;
}
async function user(c:Config,access:string):Promise<string|null>{
  const res=await fetchApi(c,"/auth/v1/user",undefined,access);
  if(!res.ok){if(res.status===401||res.status===403||res.status===400)return null;throw new ApiError(503,"Authentication is temporarily unavailable.");}
  const u=await res.json();
  return validRequestId(u.id)?u.id:null;
}
async function session(req:NextRequest,c:Config):Promise<Session|null>{
  const access=req.cookies.get(ACCESS)?.value;
  if(access){const id=await user(c,access);if(id)return {id,access};}
  const refresh=req.cookies.get(REFRESH)?.value;
  if(!refresh)return null;
  const t=await token(c,"refresh_token",{refresh_token:refresh});
  if(!t)return null;
  const id=await user(c,t.access_token);
  return id?{id,access:t.access_token,tokens:t}:null;
}
async function accountIdentifier(c:Config,id:string):Promise<string>{
  const res=await fetchApi(c,"/rest/v1/bw_profiles?user_id=eq."+encodeURIComponent(id)+"&select=account_identifier",undefined,undefined,true);
  if(!res.ok)throw new ApiError(503,"Private account profile is unavailable.");
  const rows=await res.json() as {account_identifier:string}[];
  return rows[0]?.account_identifier??"";
}
async function saved(c:Config,id:string,profile=false):Promise<Saved|null>{
  const res=await fetchApi(c,"/rest/v1/bw_games?user_id=eq."+encodeURIComponent(id)+"&select=state,revision",undefined,undefined,true);
  if(!res.ok)throw new ApiError(503,"Account storage is unavailable. Check the SQL setup.");
  const rows=await res.json() as Saved[];
  const result=rows[0]??null;
  if(result&&profile)result.accountIdentifier=await accountIdentifier(c,id);
  return result;
}
async function rpc(c:Config,name:string,body:unknown):Promise<Saved>{
  const res=await fetchApi(c,"/rest/v1/rpc/"+name,body,undefined,true);
  if(!res.ok)throw new ApiError(503,"The database did not confirm the update. Reload before retrying.");
  return await res.json() as Saved;
}
function failure(e:unknown){return e instanceof ApiError?json({error:e.message},e.status):json({error:"Server unavailable. Check the connection and setup."},503);}
function localMode(){return process.env.NODE_ENV==="development"&&!process.env.SUPABASE_URL&&!process.env.SUPABASE_ANON_KEY&&!process.env.SUPABASE_SERVICE_ROLE_KEY;}
export async function GET(req:NextRequest){
  try{
    const c=config();
    if(!c)return json({mode:localMode()?"local":"unconfigured",error:localMode()?undefined:"Set up the Supabase environment variables to enable private accounts."});
    const s=await session(req,c);
    if(!s)return clear(req,json({mode:"remote",authenticated:false}));
    const data=await saved(c,s.id,true);
    return finish(req,json({mode:"remote",authenticated:true,...(data??{state:null,revision:0})}),s.tokens);
  }catch(e){return failure(e);}
}
export async function POST(req:NextRequest){
  let refreshed:Tokens|undefined;
  try{
    // Reject cross-site requests and form submissions. Never accept an arbitrary account ID.
    const allowed=process.env.BLACKWELL_APP_ORIGIN||req.nextUrl.origin;
    if(req.headers.get("origin")!==allowed||!req.headers.get("content-type")?.startsWith("application/json"))throw new ApiError(403,"Origin or request format rejected.");
    const c=config();if(!c)throw new ApiError(503,"Supabase is not configured.");
    const raw=await req.text();
    if(raw.length>8_000_000)throw new ApiError(413,"Request is too large.");
    let body:any;try{body=JSON.parse(raw);}catch{throw new ApiError(400,"Invalid JSON.");}
    if(!body||typeof body!=="object"||Array.isArray(body))throw new ApiError(400,"Invalid command.");
    if(body.kind==="login"){
      if(typeof body.email!=="string"||body.email.length>320||typeof body.password!=="string"||!body.password||body.password.length>1024)throw new ApiError(400,"Enter your email and password.");
      const t=await token(c,"password",{email:body.email,password:body.password});
      if(!t)throw new ApiError(401,"Account or password could not be verified.");
      const id=await user(c,t.access_token);
      if(!id)throw new ApiError(401,"Account could not be verified.");
      const data=await saved(c,id,true);
      return finish(req,json({mode:"remote",authenticated:true,...(data??{state:null,revision:0})}),t);
    }
    if(body.kind==="logout"){
      const access=req.cookies.get(ACCESS)?.value;
      // Always clear local session cookies, including if revocation is unavailable.
      if(access){try{await fetchApi(c,"/auth/v1/logout?scope=local",{},access);}catch{}}
      return clear(req,json({authenticated:false}));
    }
    const s=await session(req,c);
    if(!s)return clear(req,json({error:"Session expired. Sign in again."},401));
    refreshed=s.tokens;
    if(body.kind==="initialize"){
      const existing=await saved(c,s.id,true);
      if(existing)return finish(req,json(existing),refreshed);
      let initial=newGame(),origin="server";
      if(body.legacy!==undefined){
        const imported=loadGame(JSON.stringify(body.legacy));
        if(!imported||!validLedger(imported)||!portfolioBreakdown(imported).valid)throw new ApiError(400,"The local save could not be validated. Your original file is unchanged.");
        initial=imported;origin="legacy";
      }
      const result=await rpc(c,"bw_initialize",{p_user:s.id,p_state:initial,p_origin:origin});
      return finish(req,json({...result,accountIdentifier:await accountIdentifier(c,s.id)}),refreshed);
    }
    if(body.kind!=="action"&&body.kind!=="restart")throw new ApiError(400,"Unknown command.");
    if(!validRequestId(body.requestId)||!Number.isSafeInteger(body.revision)||body.revision<0)throw new ApiError(400,"Invalid command revision.");
    if(body.kind==="action"&&!validAction(body.action))throw new ApiError(400,"Invalid financial command.");
    const prior=await saved(c,s.id);
    if(!prior)throw new ApiError(409,"Initialize your account first.");
    if(prior.revision!==body.revision)return finish(req,json({...prior,conflict:true,error:"Account changed. Latest state loaded; review before retrying."},409),refreshed);
    const next=body.kind==="restart"?restartCompany(prior.state):applyAction(prior.state,body.action);
    if(!validLedger(next)||!portfolioBreakdown(next).valid)throw new ApiError(422,"Financial integrity check failed. No update was recorded.");
    const tick=body.kind==="action"&&body.action.type==="tick";
    const result=await rpc(c,"bw_commit",{p_user:s.id,p_revision:prior.revision,p_request:body.requestId,p_state:next,p_restart:body.kind==="restart",p_tick_ms:tick?Math.floor(stepMs[simulationOf(prior.state).speed]*.8):0});
    return finish(req,json(result,result.conflict?409:200),refreshed);
  }catch(e){return finish(req,failure(e),refreshed);}
}
