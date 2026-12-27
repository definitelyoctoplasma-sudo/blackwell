import type {Level} from "./puzzles";

// Deliberately deterministic, visible-path skill exercises.
// Scores measure accuracy/progress, never money, wagers, or random rewards.
const levels:Level[]=["Practice","Standard","Advanced"];
const difficulty=(level:Level)=>Math.max(0,levels.indexOf(level));
const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));
const editionIndex=(e:number)=>Number.isSafeInteger(e)&&e>=0?e%10000:0;
const traces=[
  [12,14,-20,12,-10,18,-18,16,-8,14,-22,18,-10,14,-16,16],
  [16,-12,11,13,-18,17,-12,12,-16,20,-10,14,-20,16,-10,16],
  [14,-19,17,10,-22,16,-12,12,13,-17,18,-14,13,-11,15,-15],
];
export type TraceState={
  level:Level;edition:number;points:number[];deltas:number[];position:number;
  progress:number;tracking:boolean;status:"ready"|"playing"|"solved"|"ended";
};
export function makeTrace(level:Level,edition=0):TraceState{
  edition=editionIndex(edition);
  const deltas=[...traces[edition%traces.length]];
  const points=[0];for(const d of deltas)points.push(points[points.length-1]+d);
  return {level,edition,points,deltas,position:0,progress:0,tracking:false,status:"ready"};
}
export function startTrace(s:TraceState):TraceState{
  return s.status==="ready"?{...s,status:"playing"}:s;
}
export function setTracking(s:TraceState,tracking:boolean):TraceState{
  return s.status==="playing"&&typeof tracking==="boolean"?{...s,tracking}:s;
}
export function traceSpeed(level:Level){return [.62,.85,1.16][difficulty(level)];}
export function stepTrace(s:TraceState,seconds:number):TraceState{
  if(s.status!=="playing"||!Number.isFinite(seconds)||seconds<=0)return s;
  let remaining=Math.min(seconds,.1)*traceSpeed(s.level),position=s.position,progress=s.progress;
  while(remaining>1e-9&&position<s.deltas.length&&progress<100){
    const i=Math.floor(position),length=Math.min(remaining,i+1-position);
    // The entire route including this segment is visible; there are no hidden outcomes.
    const change=s.tracking?s.deltas[i]*length:0;
    if(change>0&&progress+change>=100){
      position+=(100-progress)/s.deltas[i];
      progress=100;break;
    }
    progress=clamp(progress+change,0,100);
    position+=length;remaining-=length;
    if(Math.abs(position-Math.round(position))<1e-9)position=Math.round(position);
  }
  return {...s,position,progress,status:progress>=100?"solved":position>=s.deltas.length?"ended":"playing"};
}
export function traceValue(s:TraceState){
  const i=Math.min(s.deltas.length-1,Math.floor(s.position));
  return s.points[i]+(s.position-i)*s.deltas[i];
}

// A rotating pointer and a single visible target. The player marks its position.
// Each of ten trials is an accuracy measurement, with no prize distribution.
export const PRECISION_TRIALS=10;
export type PrecisionResult={error:number;accuracy:number};
export type PrecisionState={level:Level;edition:number;angle:number;results:PrecisionResult[];status:"ready"|"playing"|"review"|"solved"};
const targets=[35,170,290,115,245,15,200,325,85,150];
const mod=(n:number)=>((n%360)+360)%360;
export function makePrecision(level:Level,edition=0):PrecisionState{
  return {level,edition:editionIndex(edition),angle:0,results:[],status:"ready"};
}
export function precisionTarget(s:PrecisionState){return mod(targets[Math.min(Math.max(0,s.results.length-(s.status==="review"||s.status==="solved"?1:0)),PRECISION_TRIALS-1)]+s.edition*37);}
export function precisionTolerance(level:Level){return [40,30,22][difficulty(level)];}
export function startPrecision(s:PrecisionState):PrecisionState{
  return s.status==="ready"?{...s,status:"playing"}:s;
}
export function stepPrecision(s:PrecisionState,seconds:number):PrecisionState{
  if(s.status!=="playing"||!Number.isFinite(seconds)||seconds<=0)return s;
  return {...s,angle:mod(s.angle+Math.min(seconds,.1)*[100,150,205][difficulty(s.level)])};
}
export function markPrecision(s:PrecisionState):PrecisionState{
  if(s.status!=="playing")return s;
  const error=Math.abs(mod(s.angle-precisionTarget(s)+180)-180);
  const accuracy=Math.round(clamp(100*(1-error/precisionTolerance(s.level)),0,100));
  return {...s,results:[...s.results,{error:Math.round(error*10)/10,accuracy}],status:s.results.length+1===PRECISION_TRIALS?"solved":"review"};
}
export function nextPrecision(s:PrecisionState):PrecisionState{
  return s.status==="review"?{...s,status:"playing"}:s;
}
export function precisionScore(s:PrecisionState){
  return s.results.length?Math.round(s.results.reduce((sum,r)=>sum+r.accuracy,0)/s.results.length):0;
}
export type AccuracyRecord={score:number;edition:number;id:string};
export function addAccuracyRecord(records:AccuracyRecord[],record:AccuracyRecord):AccuracyRecord[]{
  if(!Number.isSafeInteger(record.score)||record.score<0||record.score>100||!Number.isSafeInteger(record.edition)||record.edition<0||typeof record.id!=="string"||!record.id)return records;
  const valid=records.filter(r=>r&&Number.isSafeInteger(r.score)&&r.score>=0&&r.score<=100&&Number.isSafeInteger(r.edition)&&r.edition>=0&&typeof r.id==="string"&&r.id!==record.id);
  return [...valid,record].sort((a,b)=>b.score-a.score).slice(0,5);
}
export function safeTileBest(previous:number,current:number,total:number){
  const valid=(n:number)=>Number.isSafeInteger(n)&&n>=0&&n<=total;
  return Math.max(valid(previous)?previous:0,valid(current)?current:0);
}
