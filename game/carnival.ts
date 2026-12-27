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
export const TRACE_VISUAL_MULTIPLIER=20;
export function traceVisualSpeed(level:Level){return TRACE_VISUAL_MULTIPLIER*484/(24*[1.30,1.05,.85][difficulty(level)]);}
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
    delta:sign*(5+Math.floor(random()*19)),
    duration:([.63,.51,.43][d])*(.72+random()*.56),
  }));
  // Normalize the total time of each direction, while preserving variable intervals.
  const up=segments.filter(x=>x.delta>0).reduce((n,x)=>n+x.duration,0),down=segments.filter(x=>x.delta<0).reduce((n,x)=>n+x.duration,0);
  for(const seg of segments)seg.duration*=((up+down)/2)/(seg.delta>0?up:down);
  let total=0;const points=[0];
  for(const seg of segments){total+=seg.duration;points.push(points[points.length-1]+seg.delta);}
  return {level,seed,segments,index:0,elapsed:0,position:0,correctSeconds:0,requiredSeconds:total*.65,tracking:false,points,status:"ready"};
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

// Memory board: all contents are presented before hiding them. The recall
// round ends at the first mistake or when all stars are revealed.
export const MEMORY_PREVIEW_MS=100;
export type MemoryField={
  level:Level;seed:number;size:number;hazards:number[];selected:number[];
  status:"ready"|"preview"|"playing"|"finished";
};
export function newMemoryField(level:Level,seed:number):MemoryField{
  seed=validSeed(seed);
  const d=difficulty(level),size=[5,6,7][d],count=[5,8,11][d];
  const hazards=shuffled(Array.from({length:size*size},(_,i)=>i),generator(seed)).slice(0,count).sort((a,b)=>a-b);
  return {level,seed,size,hazards,selected:[],status:"ready"};
}
export function memoryTarget(s:MemoryField){return s.size*s.size-s.hazards.length;}
export function beginMemoryField(s:MemoryField):MemoryField{
  return s.status==="ready"?{...s,status:"preview"}:s;
}
export function hideMemoryField(s:MemoryField):MemoryField{
  return s.status==="preview"?{...s,status:"playing"}:s;
}
export function selectMemoryTile(s:MemoryField,index:number):MemoryField{
  if(s.status!=="playing"||!Number.isSafeInteger(index)||index<0||index>=s.size*s.size||s.selected.includes(index))return s;
  const selected=[...s.selected,index];
  return {...s,selected,status:s.hazards.includes(index)||selected.length>=memoryTarget(s)?"finished":"playing"};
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

// COUNTER: a go/no-go reaction exercise. The whole cue (including its sign
// and value) is visible before pressing. Every run has the same 40 cues,
// shuffled in order; responses, never a hidden random draw, determine score.
export type CounterCue=-100|-1|0|1|100;
export type CounterResult={cue:CounterCue;delta:number;response:"hit"|"mistake"|"miss"|"avoid"|"neutral"};
export type CounterState={
  level:Level;seed:number;cues:CounterCue[];gaps:number[];index:number;remainingMs:number;
  phase:"ready"|"gap"|"cue"|"finished";answered:boolean;results:CounterResult[];score:number;
};
export const COUNTER_CUE_COUNT=40;
export const counterWindow=(_level:Level)=>300;
const COUNTER_DECK:CounterCue[]=[...Array.from({length:17},()=>1 as const),...Array.from({length:17},()=>-1 as const),0,0,0,0,100,-100];
export function newCounter(level:Level,seed:number):CounterState{
  seed=validSeed(seed);
  const random=generator(seed);
  return {level,seed,cues:shuffled(COUNTER_DECK,random),gaps:Array.from({length:COUNTER_CUE_COUNT},()=>[420,280,200][difficulty(level)]+Math.floor(random()*[630,570,460][difficulty(level)])),
    index:0,remainingMs:0,phase:"ready",answered:false,results:[],score:0};
}
export function startCounter(s:CounterState):CounterState{
  return s.phase==="ready"?{...s,phase:"gap",remainingMs:s.gaps[0]}:s;
}
export function activeCounterCue(s:CounterState):CounterCue|null{
  return s.phase==="cue"&&!s.answered?s.cues[s.index]:null;
}
function recordCounter(s:CounterState,result:CounterResult):CounterState{
  return {...s,answered:true,score:s.score+result.delta,results:[...s.results,result]};
}
export function pressCounter(s:CounterState):CounterState{
  if(s.phase!=="cue"||s.answered||s.remainingMs<=0)return s;
  const cue=s.cues[s.index];
  return recordCounter(s,{cue,delta:cue,response:cue>0?"hit":cue<0?"mistake":"neutral"});
}
export function stepCounter(s:CounterState,seconds:number):CounterState{
  if((s.phase!=="gap"&&s.phase!=="cue")||!Number.isFinite(seconds)||seconds<=0)return s;
  // Each cue stays visible for the announced window. Answering early doesn't
  // speed up the sequence or generate a different set of opportunities.
  let left=Math.min(seconds,.1)*1000,next=s;
  while(left>1e-7&&(next.phase==="gap"||next.phase==="cue")){
    const consumed=Math.min(left,next.remainingMs);left-=consumed;
    next={...next,remainingMs:Math.max(0,next.remainingMs-consumed)};
    if(next.remainingMs>1e-7)break;
    if(next.phase==="gap"){
      next={...next,phase:"cue",answered:false,remainingMs:counterWindow(next.level)};
    }else{
      if(!next.answered){
        const cue=next.cues[next.index];
        next=recordCounter(next,{cue,delta:cue>0?-1:0,response:cue>0?"miss":cue<0?"avoid":"neutral"});
      }
      const index=next.index+1;
      next=index>=COUNTER_CUE_COUNT?{...next,phase:"finished",index,remainingMs:0,answered:false}:
        {...next,index,phase:"gap",remainingMs:next.gaps[index],answered:false};
    }
  }
  return next;
}
export function counterStats(s:CounterState){
  return {hit:s.results.filter(x=>x.response==="hit").length,avoided:s.results.filter(x=>x.response==="avoid").length,
    errors:s.results.filter(x=>x.response==="miss"||x.response==="mistake").length};
}
export type CounterRecord={id:string;score:number;hits:number;errors:number};
export function validCounterRecord(r:unknown):r is CounterRecord{
  if(!r||typeof r!=="object")return false;
  const x=r as CounterRecord;
  // The theoretical maximum is 117, and minimum -135 per fixed set.
  return typeof x.id==="string"&&!!x.id&&Number.isSafeInteger(x.score)&&x.score>=-135&&x.score<=117
    &&Number.isSafeInteger(x.hits)&&x.hits>=0&&x.hits<=18
    &&Number.isSafeInteger(x.errors)&&x.errors>=0&&x.errors<=36;
}
export function rankCounterRecords(records:unknown,record?:CounterRecord):CounterRecord[]{
  const list=Array.isArray(records)?records.filter(validCounterRecord):[];
  if(record&&validCounterRecord(record)){
    const without=list.filter(x=>x.id!==record.id);without.push(record);
    return without.sort((a,b)=>b.score-a.score||a.errors-b.errors||b.hits-a.hits).slice(0,5);
  }
  return [...list].sort((a,b)=>b.score-a.score||a.errors-b.errors||b.hits-a.hits).slice(0,5);
}
