import assert from "node:assert/strict";
import test from "node:test";
import {newCounter,startCounter,activeCounterCue,pressCounter,stepCounter,counterStats,counterWindow,COUNTER_CUE_COUNT,rankCounterRecords,
  MEMORY_PREVIEW_MS,newMemoryField,beginMemoryField,hideMemoryField,selectMemoryTile,traceVisualSpeed,TRACE_VISUAL_MULTIPLIER,newReactiveTrace} from "../game/carnival.ts";
import {newGame} from "../game/engine.ts";
const levels=["Practice","Standard","Advanced"];
const untilCue=s=>{for(let i=0;i<1000&&s.phase==="gap";i++)s=stepCounter(s,.025);return s;};
test("Counter has 40 visible cues with identical distribution and shuffled order in every run",()=>{
  for(const l of levels){
    const a=newCounter(l,19),b=newCounter(l,20);
    assert.equal(a.cues.length,40);assert.notDeepEqual(a.cues,b.cues);
    assert.deepEqual(a,newCounter(l,19));assert.deepEqual([...a.cues].sort((a,b)=>a-b),[...b.cues].sort((a,b)=>a-b));
    for(const [v,count] of [[1,17],[-1,17],[100,1],[-100,1],[0,4]])assert.equal(a.cues.filter(c=>c===v).length,count);
    assert.equal(counterWindow(l),300);
    assert.equal(activeCounterCue(a),null);assert.equal(pressCounter(a),a);
  }
});
test("The revealed positive cue determines the score, with only one accepted press",()=>{
  let s=startCounter(newCounter("Standard",5));
  s=untilCue({...s,cues:[100,...s.cues.slice(1)]});
  assert.equal(activeCounterCue(s),100);
  const pressed=pressCounter(s);assert.equal(pressed.score,100);assert.equal(pressed.results.length,1);
  assert.equal(pressed.index,s.index);assert.equal(pressed.remainingMs,s.remainingMs);
  assert.equal(pressCounter(pressed),pressed);assert.equal(activeCounterCue(pressed),null);
});
test("Negative cues are visible and a correct wait avoids their penalty",()=>{
  const start=startCounter(newCounter("Standard",5)),s=untilCue({...start,cues:[-100,...start.cues.slice(1)]});
  assert.equal(activeCounterCue(s),-100);assert.equal(pressCounter(s).score,-100);
  let waited=s;for(let i=0;i<1000&&waited.index===0;i++)waited=stepCounter(waited,.025);
  assert.equal(waited.score,0);assert.equal(waited.results[0].response,"avoid");assert.equal(waited.index,1);
});
test("Missing a positive cue costs exactly one point and zero is neutral",()=>{
  for(const cue of [1,100,0]){
    let s=startCounter(newCounter("Standard",7));s=untilCue({...s,cues:[cue,...s.cues.slice(1)]});
    assert.equal(activeCounterCue(s),cue);
    for(let i=0;i<1000&&s.index===0;i++)s=stepCounter(s,.025);
    assert.equal(s.score,cue>0?-1:0);
    assert.equal(s.results[0].response,cue>0?"miss":"neutral");
  }
});
test("Perfect reaction to all 40 cues earns exactly 117 points on any shuffled sequence",()=>{
  for(const l of levels)for(const seed of [0,1,19,999]){
    let s=startCounter(newCounter(l,seed));
    for(let i=0;i<10000&&s.phase!=="finished";i++){
      const cue=activeCounterCue(s);
      if(cue!==null&&cue>0)s=pressCounter(s);
      s=stepCounter(s,.05);
    }
    assert.equal(s.phase,"finished");assert.equal(s.results.length,COUNTER_CUE_COUNT);
    assert.equal(s.score,117);assert.deepEqual(counterStats(s),{hit:18,avoided:18,errors:0});
    assert.equal(pressCounter(s),s);assert.equal(stepCounter(s,.1),s);
  }
});
test("Always pressing and never pressing cannot win a perfect score",()=>{
  for(const strategy of ["always","never"]){
    let s=startCounter(newCounter("Standard",40));
    for(let i=0;i<10000&&s.phase!=="finished";i++){
      if(strategy==="always"&&activeCounterCue(s)!==null)s=pressCounter(s);
      s=stepCounter(s,.05);
    }
    assert.equal(s.phase,"finished");assert.equal(s.results.length,40);
    assert.equal(s.score,strategy==="always"?0:-18);
    assert.ok(counterStats(s).errors>0);
  }
});
test("Counter leaderboard saves valid completed scores, sorts and limits personal records",()=>{
  let records=[];
  for(let i=0;i<8;i++)records=rankCounterRecords(records,{id:String(i),score:i,hits:1,errors:2});
  assert.deepEqual(records.map(x=>x.score),[7,6,5,4,3]);
  records=rankCounterRecords(records,{id:"7",score:117,hits:18,errors:0});
  assert.equal(records[0].score,117);assert.equal(records.filter(x=>x.id==="7").length,1);
  assert.equal(rankCounterRecords(records,{id:"bad",score:118,hits:18,errors:0}).length,5);
});
test("Minefield starts hidden, reveals only after start, then hides for recall",()=>{
  assert.equal(MEMORY_PREVIEW_MS,100);
  const ready=newMemoryField("Standard",7);
  assert.equal(ready.status,"ready");assert.equal(selectMemoryTile(ready,0),ready);
  const preview=beginMemoryField(ready);
  assert.equal(preview.status,"preview");assert.equal(selectMemoryTile(preview,0),preview);assert.equal(beginMemoryField(preview),preview);
  const playing=hideMemoryField(preview);assert.equal(playing.status,"playing");
  assert.equal(hideMemoryField(playing),playing);
});
test("Crash scroll speed is twenty times the old rate, while reaction segments are shortened",()=>{
  assert.equal(TRACE_VISUAL_MULTIPLIER,20);
  assert.equal(traceVisualSpeed("Standard"),20*484/(24*1.05));
  for(const l of levels){const s=newReactiveTrace(l,14);assert.ok(s.segments.every(x=>x.duration<1&&x.duration>.20));}
});
test("Counter scoring is isolated from all company and account state",()=>{
  const g=newGame(),before=JSON.stringify(g);
  let s=startCounter(newCounter("Standard",0));
  s=untilCue(s);s=pressCounter(s);
  assert.equal(JSON.stringify(g),before);
});
