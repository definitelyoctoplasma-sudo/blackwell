import assert from "node:assert/strict";
import test from "node:test";
import {newReactiveTrace,beginReactiveTrace,reactTrack,stepReactiveTrace,reactiveDirection,reactiveProgress,reactiveRemaining,reactiveValue,
  newMemoryField,beginMemoryField,hideMemoryField,selectMemoryTile,memoryTarget,memoryScore,memoryErrors,newTiming,startTiming,stepTiming,markTiming,nextTiming,timingTarget,timingScore,TIMING_TRIALS} from "../game/carnival.ts";
import {newGame} from "../game/engine.ts";
const levels=["Practice","Standard","Advanced"];
test("Each new chart seed changes the route; same seed is reproducible",()=>{
  for(const level of levels){
    const x=newReactiveTrace(level,1),y=newReactiveTrace(level,2);
    assert.notDeepEqual(x.segments,y.segments);
    assert.deepEqual(x,newReactiveTrace(level,1));
    assert.equal(x.segments.filter(s=>s.delta>0).length,12);
    assert.equal(x.segments.filter(s=>s.delta<0).length,12);
  }
});
test("Reactive charts are solvable through correct responses at every difficulty",()=>{
  for(const level of levels)for(const seed of [0,1,2,39,4500,0xffffffff]){
    let s=beginReactiveTrace(newReactiveTrace(level,seed));
    for(let i=0;i<10000&&s.status==="playing";i++){
      s=reactTrack(s,reactiveDirection(s)==="rising");
      const seg=s.segments[s.index];
      const dt=Math.min(.1,seg.duration*(1-(s.position-s.index)));
      s=stepReactiveTrace(s,dt);
      assert.ok(Number.isFinite(reactiveValue(s)));
      assert.ok(reactiveProgress(s)>=0&&reactiveProgress(s)<=100);
      assert.ok(reactiveRemaining(s)>=0);
    }
    assert.equal(s.status,"solved",level+" seed "+seed);assert.equal(reactiveProgress(s),100);
  }
});
test("Incorrect reactions do not earn or remove progress; no input cannot complete the chart",()=>{
  for(const tracking of [true,false]){
    let s=reactTrack(beginReactiveTrace(newReactiveTrace("Standard",654)),tracking);
    for(let i=0;i<10000&&s.status==="playing";i++){
      const progress=reactiveProgress(s);
      s=stepReactiveTrace(s,.07);
      assert.ok(reactiveProgress(s)>=progress);
    }
    assert.equal(s.status,"ended");
    assert.ok(reactiveProgress(s)<100);
  }
  let s=beginReactiveTrace(newReactiveTrace("Practice",900));
  s=reactTrack(s,reactiveDirection(s)!=="rising");
  assert.equal(stepReactiveTrace(s,.1).correctSeconds,0);
  assert.equal(stepReactiveTrace(s,Infinity),s);
});
test("Memory field has unique randomized hazards and every location is shown in preview",()=>{
  for(const level of levels){
    const a=newMemoryField(level,55),b=newMemoryField(level,56);
    assert.deepEqual(a,newMemoryField(level,55));
    assert.notDeepEqual(a.hazards,b.hazards);
    assert.equal(a.status,"ready");assert.equal(beginMemoryField(a).status,"preview");assert.equal(new Set(a.hazards).size,a.hazards.length);
    assert.ok(a.hazards.every(i=>i>=0&&i<a.size*a.size));
    assert.equal(selectMemoryTile(a,0),a);
  }
});
test("Memory round completes after a fixed number of choices; wrong choice does not erase earned stars",()=>{
  for(const level of levels){
    let s=hideMemoryField(beginMemoryField(newMemoryField(level,66)));
    const star=Array.from({length:s.size*s.size},(_,i)=>i).find(i=>!s.hazards.includes(i));
    s=selectMemoryTile(s,star);assert.equal(memoryScore(s),1);
    assert.equal(selectMemoryTile(s,star),s);
    s=selectMemoryTile(s,s.hazards[0]);assert.equal(memoryScore(s),1);assert.equal(memoryErrors(s),1);assert.equal(s.status,"playing");
    for(let i=0;i<s.size*s.size&&s.status==="playing";i++)s=selectMemoryTile(s,i);
    assert.equal(s.status,"finished");assert.equal(s.selected.length,memoryTarget(s));
    assert.equal(memoryScore(s)+memoryErrors(s),memoryTarget(s));assert.equal(selectMemoryTile(s,0),s);
  }
});
test("A player who remembers the board can reveal every star",()=>{
  for(const level of levels){
    let s=hideMemoryField(beginMemoryField(newMemoryField(level,17)));
    for(let i=0;i<s.size*s.size;i++)if(!s.hazards.includes(i))s=selectMemoryTile(s,i);
    assert.equal(s.status,"finished");assert.equal(memoryScore(s),memoryTarget(s));assert.equal(memoryErrors(s),0);
  }
});
test("Timing target and speed vary by seed, are known before selection, and do not change at mark",()=>{
  for(const level of levels){
    const a=newTiming(level,500),b=newTiming(level,501);
    assert.deepEqual(a,newTiming(level,500));assert.notDeepEqual(a.targets,b.targets);assert.notDeepEqual(a.speeds,b.speeds);
    let s=startTiming(a);const target=timingTarget(s);
    const mark=markTiming({...s,angle:target});assert.equal(mark.results[0].accuracy,100);assert.equal(timingTarget(mark),target);
    assert.equal(markTiming(mark),mark);
    const far=markTiming({...s,angle:(target+180)%360});assert.equal(far.results[0].accuracy,0);
    assert.notEqual(timingTarget(nextTiming(mark)),target);
    assert.notEqual(stepTiming(s,.1).angle,s.angle);
  }
});
test("Timing records a finite ten-trial accuracy score; no random prize is awarded",()=>{
  let s=startTiming(newTiming("Standard",700));
  for(let i=0;i<TIMING_TRIALS;i++){
    s=stepTiming(s,.1);assert.equal(s.results.length,i);
    s=markTiming({...s,angle:timingTarget(s)});
    assert.equal(s.results.length,i+1);
    if(i<TIMING_TRIALS-1)s=nextTiming(s);
  }
  assert.equal(s.status,"finished");assert.equal(timingScore(s),100);assert.equal(markTiming(s),s);
});
test("Carnival operations leave the entire financial account untouched",()=>{
  const g=newGame(),before=JSON.stringify(g);
  let t=beginReactiveTrace(newReactiveTrace("Standard",13));t=stepReactiveTrace(t,.1);
  let m=hideMemoryField(beginMemoryField(newMemoryField("Standard",13)));m=selectMemoryTile(m,1);
  let p=startTiming(newTiming("Standard",13));p=markTiming(p);
  assert.equal(JSON.stringify(g),before);
});
