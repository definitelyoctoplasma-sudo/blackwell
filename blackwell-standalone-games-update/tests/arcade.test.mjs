import assert from "node:assert/strict";
import test from "node:test";
import { createSession, advanceArcade, patternFor, previewDuration, mirrorFor, reflected,
  targetFor, targetDuration, targetSize, timingZone, timingPosition, roundLimit, successes,
  accuracy, meanElapsed, meanDistance, readPracticeRecords, recordSession, recordKey } from "../game/arcade.ts";
import {newGame} from "../game/engine.ts";
const act=advanceArcade;
const start=(room,level="Standard",edition=0)=>act(createSession(room,level,edition),{type:"start"});
const answer=(s,choice,elapsedMs=300)=>act(s,{type:"answer",round:s.round,choice,elapsedMs});
const next=s=>act(s,{type:"next",round:s.round});
const hide=s=>act(s,{type:"hide",round:s.round,elapsedMs:previewDuration(s)});
test("Pattern accepts input only after preview and checks the full sequence",()=>{
 let s=start(0);
 assert.equal(s.phase,"preview");
 assert.equal(answer(s,0),s);
 assert.equal(act(s,{type:"hide",round:0,elapsedMs:previewDuration(s)-1}),s);
 const p=patternFor(s); s=hide(s);
 for(const v of p)s=answer(s,v);
 assert.equal(s.phase,"review");
 assert.equal(successes(s),1);
 assert.equal(answer(s,0),s);
});
test("Pattern incorrect input completes a single unsuccessful question",()=>{
 let s=hide(start(0));
 s=answer(s,(patternFor(s)[0]+1)%4);
 assert.equal(s.phase,"review");
 assert.equal(s.results.length,1);
 assert.equal(s.results[0].correct,false);
 assert.equal(next(s).round,1);
 assert.equal(next(s).phase,"preview");
});
test("Pattern difficulty changes sequence length and preview pace",()=>{
 const p=start(0,"Practice"),a=start(0,"Advanced");
 assert.ok(patternFor(a).length>patternFor(p).length);
 assert.ok(previewDuration(a)/(patternFor(a).length)<previewDuration(p)/patternFor(p).length);
});
test("Reflection transforms both axes correctly",()=>{
 assert.deepEqual(Array.from({length:8},(_,i)=>reflected(i,"vertical")),[0,7,6,5,4,3,2,1]);
 assert.deepEqual(Array.from({length:8},(_,i)=>reflected(i,"horizontal")),[4,3,2,1,0,7,6,5]);
});
test("Reflection presents varied axes, references and answer positions",()=>{
 let s=start(1,"Standard"),axes=new Set(),dirs=new Set(),positions=new Set();
 for(let i=0;i<roundLimit(1);i++){
   const m=mirrorFor(s); axes.add(m.axis);dirs.add(m.direction);positions.add(m.options.indexOf(m.answer));
   assert.equal(new Set(m.options).size,4);
   s=next(answer(s,m.options.indexOf(m.answer)));
 }
 assert.equal(s.phase,"finished");
 assert.equal(successes(s),8);
 assert.equal(axes.size,2);
 assert.equal(dirs.size,8);
 assert.ok(positions.size>=3);
});
test("Reflection advanced options differ from standard",()=>{
 const n=mirrorFor(start(1,"Standard")),a=mirrorFor(start(1,"Advanced"));
 assert.notDeepEqual(a.options,n.options);
 assert.ok(a.options.includes(a.answer));
});
test("Target checks the highlighted tile and advances once per selection",()=>{
 let s=start(2);
 const tile=targetFor(s);
 s=answer(s,tile,350);
 assert.equal(s.results[0].correct,true);
 assert.equal(s.results[0].elapsedMs,350);
 assert.equal(answer(s,tile,351),s);
 assert.notEqual(targetFor(next(s)),tile);
});
test("Target timeout has no score and a late correct click cannot become a hit",()=>{
 const s=start(2);
 const deadline=targetDuration(s);
 assert.equal(act(s,{type:"expire",round:0,elapsedMs:deadline-1}),s);
 assert.equal(act(s,{type:"expire",round:0,elapsedMs:deadline}).results[0].correct,false);
 assert.equal(answer(s,targetFor(s),deadline).results[0].correct,false);
});
test("Target practice is untimed and advanced has a larger grid",()=>{
 const p=start(2,"Practice"),a=start(2,"Advanced");
 assert.equal(targetDuration(p),Infinity);
 assert.equal(targetSize(p),3);
 assert.equal(targetSize(a),4);
 assert.equal(answer(p,targetFor(p),40_000).results[0].correct,true);
});
test("Timing uses the actual marker position and locks after one stop",()=>{
 let s=start(3);
 // Standard sweep reaches 50% after 750 ms.
 assert.equal(timingPosition(s,750),50);
 assert.equal(timingZone(s).center,50);
 s=act(s,{type:"stop",round:0,elapsedMs:750});
 assert.equal(s.results[0].correct,true);
 assert.equal(s.stoppedAt,50);
 assert.equal(s.results[0].distance,0);
 assert.equal(act(s,{type:"stop",round:0,elapsedMs:1500}),s);
});
test("Timing off-target stop reports a measurable error",()=>{
 const s=act(start(3),{type:"stop",round:0,elapsedMs:0});
 assert.equal(s.results[0].correct,false);
 assert.equal(meanDistance(s),50);
});
test("Outdated actions and malformed inputs cannot answer a later question",()=>{
 let s=start(2);s=next(answer(s,targetFor(s)));
 assert.equal(act(s,{type:"answer",round:0,choice:targetFor(s),elapsedMs:1}),s);
 assert.equal(answer(s,-1),s);
 assert.equal(answer(s,100),s);
 assert.equal(answer(s,targetFor(s),NaN),s);
 assert.equal(answer(s,targetFor(s),-1),s);
 assert.equal(next(s),s);
});
test("A complete practice session is finite and records only accuracy",()=>{
 let s=start(2,"Practice");
 for(let i=0;i<roundLimit(2);i++) s=next(answer(s,targetFor(s),100+i));
 assert.equal(s.phase,"finished");
 assert.equal(s.results.length,roundLimit(2));
 assert.equal(accuracy(s),100);
 assert.equal(meanElapsed(s),106);
 assert.equal(next(s),s);
 assert.equal(answer(s,targetFor(s)),s);
 const records=recordSession({},s);
 assert.deepEqual(records[recordKey(2,"Practice")],{room:2,level:"Practice",correct:12,total:12,meanMs:106,meanDistance:0});
 assert.deepEqual(readPracticeRecords(JSON.stringify(records)),records);
});
test("Incomplete and malformed practice records do not get stored",()=>{
 const s=start(0);
 assert.deepEqual(recordSession({},s),{});
 assert.deepEqual(readPracticeRecords("bad-json"),{});
 assert.deepEqual(readPracticeRecords('{"0:Standard":{"room":0,"level":"Standard","correct":30,"total":5,"meanMs":5,"meanDistance":0}}'),{});
});
test("Restarting clears only independent exercise state; financial state stays separate",()=>{
 const bank=newGame(),original=JSON.stringify(bank);
 let s=start(3);s=act(s,{type:"stop",round:0,elapsedMs:750});
 s=act(s,{type:"new",level:"Advanced",edition:1});
 assert.equal(s.phase,"ready");
 assert.equal(s.results.length,0);
 assert.equal(s.level,"Advanced");
 assert.equal(JSON.stringify(bank),original);
});
