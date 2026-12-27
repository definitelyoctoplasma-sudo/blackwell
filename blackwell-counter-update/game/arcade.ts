/** Pure, independent skill exercise state. No economy, currency, wagers or random rewards. */
export type Room = 0 | 1 | 2 | 3;
export type Level = "Practice" | "Standard" | "Advanced";
export const levels: Level[] = ["Practice", "Standard", "Advanced"];
export type Phase = "ready" | "preview" | "active" | "review" | "finished";
export type Result = { correct:boolean; elapsedMs:number; distance?:number };
export type Session = {
  room:Room; level:Level; edition:number; phase:Phase;
  round:number; results:Result[]; cursor:number; entered:number[];
  choice:number|null; stoppedAt:number|null; message:string;
};
export type Command =
  | { type:"start" }
  | { type:"new"; level:Level; edition:number }
  | { type:"hide"; round:number; elapsedMs:number }
  | { type:"answer"; round:number; choice:number; elapsedMs:number }
  | { type:"expire"; round:number; elapsedMs:number }
  | { type:"stop"; round:number; elapsedMs:number }
  | { type:"next"; round:number };
export const roomNames = ["Pattern","Reflection","Target","Timing"] as const;
export const descriptions = [
  "Remember a sequence of numbered symbols, then reproduce it in order.",
  "Find the direction shown by the mirror axis. Each question uses a new reference.",
  "Select the highlighted target. Accuracy, not chance, determines the result.",
  "Stop a moving marker inside a marked zone. Each round has one attempt.",
] as const;
export const arrows = ["↑","↗","→","↘","↓","↙","←","↖"] as const;
export const arrowNames = ["up","up-right","right","down-right","down","down-left","left","up-left"] as const;
const limits = [5,8,12,6] as const;
export function roundLimit(room:Room) { return limits[room]; }
const levelIndex = (level:Level) => levels.indexOf(level);
export function createSession(room:Room, level:Level = "Standard", edition=0):Session {
  return { room,level,edition,phase:"ready",round:0,results:[],cursor:0,entered:[],choice:null,stoppedAt:null,message:"Ready to practice." };
}
// Fixed sequence of puzzle variants. No chance-based outcomes.
const patterns = [[0,2,1,3,0,1,2,0],[3,1,0,2,3,0,1,3],[1,3,2,0,2,3,0,1],[2,0,3,1,0,2,3,1],[0,3,0,2,1,3,2,0],[2,1,3,0,3,2,1,0],[1,0,2,3,2,0,1,3],[3,2,0,1,2,3,1,0]];
export function patternFor(s:Session) {
  const length = Math.min(8, 3 + levelIndex(s.level) + Math.floor(s.round/2));
  return patterns[(s.round+s.edition) % patterns.length].slice(0,length);
}
export function previewDuration(s:Session) {
  return patternFor(s).length * [950,750,550][levelIndex(s.level)] + 500;
}
export function reflected(direction:number, axis:"vertical"|"horizontal") {
  // Direction is clockwise from north. Vertical mirror swaps east/west.
  return axis === "vertical" ? (8-direction)%8 : (12-direction)%8;
}
const directions = [1,6,3,0,7,4,2,5];
export function mirrorFor(s:Session) {
  const index = s.round + s.edition;
  const axis:"vertical"|"horizontal" = (index%2===0 || s.level==="Practice") ? "vertical" : "horizontal";
  const direction=directions[index%directions.length];
  const answer=reflected(direction,axis);
  const offsets=s.level==="Advanced"?[0,1,2,7]:[0,2,4,6];
  const options=offsets.map(offset=>(answer+offset)%8);
  // Vary the answer position deterministically.
  const shift=(index+Math.floor(index/4))%4;
  return { direction,axis,answer,options:[...options.slice(shift),...options.slice(0,shift)] };
}
export function targetSize(s:Session) { return s.level==="Advanced"?4:3; }
export function targetFor(s:Session) {
  const path=[4,0,8,2,6,1,7,3,5,0,6,2,7,1,5,8];
  const bigPath=[5,14,1,12,7,8,3,10,4,15,2,9,0,13,6,11];
  const positions=targetSize(s)===4?bigPath:path;
  return positions[(s.round+s.edition) % positions.length];
}
export function targetDuration(s:Session) {
  return s.level==="Practice" ? Infinity : s.level==="Standard"?2200:1300;
}
const centers=[50,32,68,42,75,25,58,38];
export function timingZone(s:Session) {
  const center=centers[(s.round+s.edition)%centers.length];
  const half=[12,8,5][levelIndex(s.level)];
  return { center,low:center-half,high:center+half };
}
export function timingPosition(s:Session, elapsedMs:number) {
  const period=[4400,3000,2000][levelIndex(s.level)];
  const phase=(Math.max(0,elapsedMs)%period)/period;
  return phase<=.5?phase*200:(1-phase)*200;
}
export function successes(s:Session) { return s.results.filter(r=>r.correct).length; }
export function accuracy(s:Session) { return s.results.length ? Math.round(successes(s)/s.results.length*100) : 0; }
export function meanElapsed(s:Session) {
  return s.results.length ? Math.round(s.results.reduce((sum,r)=>sum+r.elapsedMs,0)/s.results.length):0;
}
export function meanDistance(s:Session) {
  return s.results.length ? s.results.reduce((sum,r)=>sum+(r.distance??0),0)/s.results.length:0;
}
function beginRound(s:Session):Session {
  return {...s,phase:s.room===0?"preview":"active",cursor:0,entered:[],choice:null,stoppedAt:null,
    message:s.room===0?"Study the sequence.":s.room===1?"Find the reflected direction.":s.room===2?"Select the marked tile.":"Watch the marker and stop it inside the zone."};
}
function finishRound(s:Session, result:Result, message:string, extra:Partial<Session>={}):Session {
  return {...s,...extra,results:[...s.results,result],phase:"review",message};
}
const validMs=(n:number)=>Number.isFinite(n)&&n>=0&&n<=86_400_000;
export function advanceArcade(s:Session, a:Command):Session {
  if(a.type==="new") {
    return levels.includes(a.level)&&Number.isSafeInteger(a.edition)&&a.edition>=0&&a.edition<1_000_000
      ? createSession(s.room,a.level,a.edition):s;
  }
  if(a.type==="start")return s.phase==="ready"?beginRound(s):s;
  if(a.round!==s.round)return s; // old clicks and timers never settle a new question.
  if(a.type==="next") {
    if(s.phase!=="review")return s;
    return s.results.length>=roundLimit(s.room)?{...s,phase:"finished",message:"Practice complete."}
      :beginRound({...s,round:s.round+1});
  }
  if(!validMs(a.elapsedMs))return s;
  if(a.type==="hide")return s.room===0&&s.phase==="preview"&&a.elapsedMs>=previewDuration(s)
    ? {...s,phase:"active",message:"Repeat the sequence."}:s;
  if(s.phase!=="active")return s;
  if(a.type==="expire")return s.room===2&&a.elapsedMs>=targetDuration(s)
    ? finishRound(s,{correct:false,elapsedMs:a.elapsedMs},"Time elapsed."):s;
  if(a.type==="stop") {
    if(s.room!==3)return s;
    const stoppedAt=timingPosition(s,a.elapsedMs),zone=timingZone(s);
    const correct=stoppedAt>=zone.low&&stoppedAt<=zone.high;
    return finishRound(s,{correct,elapsedMs:a.elapsedMs,distance:Math.abs(stoppedAt-zone.center)},
      correct?"Inside the zone.":"Outside the zone.",{stoppedAt});
  }
  if(a.type!=="answer"||!Number.isSafeInteger(a.choice)||a.choice<0)return s;
  if(s.room===0) {
    if(a.choice>3)return s;
    const entered=[...s.entered,a.choice];
    const sequence=patternFor(s);
    if(a.choice!==sequence[s.cursor])return finishRound(s,{correct:false,elapsedMs:a.elapsedMs},"Sequence did not match.",{entered});
    return entered.length===sequence.length
      ? finishRound(s,{correct:true,elapsedMs:a.elapsedMs},"Sequence matched.",{entered,cursor:entered.length})
      : {...s,entered,cursor:entered.length,message:"Keep going."};
  }
  if(s.room===1) {
    const mirror=mirrorFor(s);
    if(a.choice>3)return s;
    const correct=mirror.options[a.choice]===mirror.answer;
    return finishRound(s,{correct,elapsedMs:a.elapsedMs},correct?"Correct reflection.":"Compare the reflection below.",{choice:a.choice});
  }
  if(s.room===2) {
    if(a.choice>=targetSize(s)**2)return s;
    const correct=a.elapsedMs<targetDuration(s)&&a.choice===targetFor(s);
    return finishRound(s,{correct,elapsedMs:a.elapsedMs},correct?"Target matched.":a.elapsedMs>=targetDuration(s)?"Time elapsed.":"Different tile selected.",{choice:a.choice});
  }
  return s;
}
export type PracticeRecord = {room:Room;level:Level;correct:number;total:number;meanMs:number;meanDistance:number};
export type PracticeRecords = Record<string,PracticeRecord>;
export const RECORD_KEY = "blackwell-arcade-practice";
export function recordKey(room:Room,level:Level) { return room+":"+level; }
export function readPracticeRecords(raw:string|null):PracticeRecords {
  if(!raw)return {};
  try{
    const data=JSON.parse(raw);
    if(!data||typeof data!=="object"||Array.isArray(data))return {};
    const records:PracticeRecords={};
    for(const [key,value] of Object.entries(data)){
      const r=value as PracticeRecord;
      if(!r||![0,1,2,3].includes(r.room)||!levels.includes(r.level)||key!==recordKey(r.room,r.level))continue;
      if(r.total!==roundLimit(r.room)||!Number.isInteger(r.correct)||r.correct<0||r.correct>r.total
        ||!validMs(r.meanMs)||!Number.isFinite(r.meanDistance)||r.meanDistance<0||r.meanDistance>100)continue;
      records[key]=r;
    }
    return records;
  }catch{return {};}
}
export function recordSession(records:PracticeRecords,s:Session):PracticeRecords {
  if(s.phase!=="finished"||s.results.length!==roundLimit(s.room))return records;
  const r:PracticeRecord={room:s.room,level:s.level,correct:successes(s),total:s.results.length,meanMs:meanElapsed(s),meanDistance:meanDistance(s)};
  // One completed result for each exercise and level, not a leaderboard.
  return {...records,[recordKey(s.room,s.level)]:r};
}
