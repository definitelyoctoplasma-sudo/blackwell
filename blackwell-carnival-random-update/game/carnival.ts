import type {Level} from "./puzzles";

const levels:Level[]=["Practice","Standard","Advanced"];
const difficulty=(level:Level)=>Math.max(0,levels.indexOf(level));
const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));
const mod=(n:number)=>((n%360)+360)%360;
const validSeed=(n:number)=>Number.isSafeInteger(n)&&n>=0&&n<=0xffffffff?n>>>0:0;
function generator(seed:number){
  let value=validSeed(seed);
  return ()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value/0x100000000;};
}
function shuffled<T>(values:T[],random:()=>number){
  const copy=[...values];
  for(let i=copy.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}

// Reactive chart: a randomized route is generated before play, but only the
// traveled path is displayed. Progress measures time spent matching direction.
export type TraceSegment={delta:number;duration:number};
export type ReactiveTrace={
  level:Level;seed:number;segments:TraceSegment[];index:number;elapsed:number;
  position:number;correctSeconds:number;requiredSeconds:number;tracking:boolean;
  points:number[];status:"ready"|"playing"|"solved"|"ended";
};
export function newReactiveTrace(level:Level,seed:number):ReactiveTrace{
  seed=validSeed(seed);
  const random=generator(seed),d=difficulty(level);
  const directions=shuffled(Array.from({length:24},(_,i)=>i<12?1:-1),random);
  const segments=directions.map(sign=>({
    delta:sign*(8+Math.floor(random()*10)),
    duration:([1.30,1.05,.85][d])*(.85+random()*.30),
  }));
  // Balanced rising and falling directions encourage actual reactive play.
  let total=0;const points=[0];
  for(const seg of segments){total+=seg.duration;points.push(points[points.length-1]+seg.delta);}
  return {level,seed,segments,index:0,elapsed:0,position:0,correctSeconds:0,requiredSeconds:total*.72,tracking:false,points,status:"ready"};
}
export function beginReactiveTrace(s:ReactiveTrace):ReactiveTrace{
  return s.status==="ready"?{...s,status:"playing"}:s;
}
export function reactTrack(s:ReactiveTrace,tracking:boolean):ReactiveTrace{
  return s.status==="playing"&&typeof tracking==="boolean"?{...s,tracking}:s;
}
export function reactiveDirection(s:ReactiveTrace){
  return (s.segments[Math.min(s.index,s.segments.length-1)]?.delta??1)>0?"rising":"falling";
}
export function reactiveProgress(s:ReactiveTrace){return clamp(s.correctSeconds/s.requiredSeconds*100,0,100);}
export function reactiveRemaining(s:ReactiveTrace){
  return Math.max(0,s.segments.reduce((n,x)=>n+x.duration,0)-s.elapsed);
}
export function stepReactiveTrace(s:ReactiveTrace,seconds:number):ReactiveTrace{
  if(s.status!=="playing"||!Number.isFinite(seconds)||seconds<=0)return s;
  let left=Math.min(seconds,.1),index=s.index,position=s.position,correctSeconds=s.correctSeconds,elapsed=s.elapsed;
  while(left>1e-9&&index<s.segments.length&&correctSeconds<s.requiredSeconds-1e-9){
    const seg=s.segments[index];
    const used=Math.min(left,seg.duration*(1-(position-index)));
    const correct=(seg.delta>0)===s.tracking;
    const actual=correct?Math.min(used,s.requiredSeconds-correctSeconds):used;
    if(correct)correctSeconds+=actual;
    position+=actual/seg.duration;elapsed+=actual;left-=actual;
    if(position>=index+1-1e-9){index++;position=index;}
    if(actual<used||actual<1e-10)break;
  }
  const solved=correctSeconds>=s.requiredSeconds-1e-9;
  return {...s,index,position,elapsed,correctSeconds:solved?s.requiredSeconds:correctSeconds,status:solved?"solved":index>=s.segments.length?"ended":"playing"};
}
export function reactiveValue(s:ReactiveTrace){
  const index=Math.min(s.segments.length-1,Math.floor(s.position));
  return s.points[index]+(s.position-index)*s.segments[index].delta;
}

// Memory board: all contents are presented before hiding them. A fixed number
// of selections is scored for recall, with mistakes counted as errors.
export type MemoryField={
  level:Level;seed:number;size:number;hazards:number[];selected:number[];
  status:"preview"|"playing"|"finished";
};
export function newMemoryField(level:Level,seed:number):MemoryField{
  seed=validSeed(seed);
  const d=difficulty(level),size=[5,6,7][d],count=[5,8,11][d];
  const hazards=shuffled(Array.from({length:size*size},(_,i)=>i),generator(seed)).slice(0,count).sort((a,b)=>a-b);
  return {level,seed,size,hazards,selected:[],status:"preview"};
}
export function memoryTarget(s:MemoryField){return s.size*s.size-s.hazards.length;}
export function beginMemoryField(s:MemoryField):MemoryField{
  return s.status==="preview"?{...s,status:"playing"}:s;
}
export function selectMemoryTile(s:MemoryField,index:number):MemoryField{
  if(s.status!=="playing"||!Number.isSafeInteger(index)||index<0||index>=s.size*s.size||s.selected.includes(index))return s;
  const selected=[...s.selected,index];
  return {...s,selected,status:selected.length>=memoryTarget(s)?"finished":"playing"};
}
export function memoryScore(s:MemoryField){return s.selected.reduce((n,i)=>n+Number(!s.hazards.includes(i)),0);}
export function memoryErrors(s:MemoryField){return s.selected.length-memoryScore(s);}

// Pointer timing: targets and speeds are randomized *before* each attempt.
// The visible position at the button press, not an outcome draw, determines accuracy.
export const TIMING_TRIALS=10;
export type TimingResult={error:number;accuracy:number};
export type TimingState={
  level:Level;seed:number;targets:number[];speeds:number[];angle:number;results:TimingResult[];
  status:"ready"|"playing"|"review"|"finished";
};
export function newTiming(level:Level,seed:number):TimingState{
  seed=validSeed(seed);
  const random=generator(seed),targets:number[]=[],speeds:number[]=[],d=difficulty(level);
  for(let i=0;i<TIMING_TRIALS;i++){
    const angle=i===0?Math.floor(random()*360):mod(targets[i-1]+60+Math.floor(random()*240));
    targets.push(angle);
    speeds.push(([95,140,180][d])*(.8+random()*.4));
  }
  return {level,seed,targets,speeds,angle:0,results:[],status:"ready"};
}
const timingIndex=(s:TimingState)=>Math.min(TIMING_TRIALS-1,Math.max(0,s.results.length-(s.status==="review"||s.status==="finished"?1:0)));
export function timingTarget(s:TimingState){return s.targets[timingIndex(s)];}
export function timingTolerance(level:Level){return [40,30,22][difficulty(level)];}
export function startTiming(s:TimingState):TimingState{return s.status==="ready"?{...s,status:"playing"}:s;}
export function stepTiming(s:TimingState,seconds:number):TimingState{
  if(s.status!=="playing"||!Number.isFinite(seconds)||seconds<=0)return s;
  return {...s,angle:mod(s.angle+Math.min(seconds,.1)*s.speeds[timingIndex(s)])};
}
export function markTiming(s:TimingState):TimingState{
  if(s.status!=="playing")return s;
  const error=Math.abs(mod(s.angle-timingTarget(s)+180)-180);
  const accuracy=Math.round(clamp(100*(1-error/timingTolerance(s.level)),0,100));
  const results=[...s.results,{error:Math.round(error*10)/10,accuracy}];
  return {...s,results,status:results.length===TIMING_TRIALS?"finished":"review"};
}
export function nextTiming(s:TimingState):TimingState{return s.status==="review"?{...s,status:"playing"}:s;}
export function timingScore(s:TimingState){
  return s.results.length?Math.round(s.results.reduce((n,r)=>n+r.accuracy,0)/s.results.length):0;
}
