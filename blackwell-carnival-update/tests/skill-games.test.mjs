import assert from "node:assert/strict";
import test from "node:test";
import {makeTrace,startTrace,setTracking,stepTrace,traceSpeed,traceValue,makePrecision,startPrecision,stepPrecision,markPrecision,nextPrecision,precisionTarget,precisionScore,PRECISION_TRIALS,addAccuracyRecord,safeTileBest} from "../game/skill-games.ts";
import {newGame,applyAction,loadGame,GOAL_CENTS,campaignProgress,simulationOf,memberLevel} from "../game/engine.ts";
const levels=["Practice","Standard","Advanced"];
test("Every visible chart is deterministic, bounded and solvable by tracking rising segments",()=>{
  for(const level of levels)for(let edition=0;edition<9;edition++){
    let s=startTrace(makeTrace(level,edition));
    assert.deepEqual(s.points,makeTrace(level,edition).points);
    for(let i=0;i<5000&&s.status==="playing";i++){
      const idx=Math.floor(s.position);
      s=setTracking(s,s.deltas[idx]>0);
      s=stepTrace(s,Math.min(.1,(idx+1-s.position)/traceSpeed(level)));
      assert.ok(s.progress>=0&&s.progress<=100);assert.ok(Number.isFinite(traceValue(s)));
    }
    assert.equal(s.status,"solved");assert.equal(s.progress,100);assert.equal(stepTrace(s,.1),s);
  }
});
test("Resting retains progress, tracking a falling segment reduces it, no hidden random outcomes",()=>{
  let s=startTrace(makeTrace("Standard"));
  s=setTracking(s,true);s=stepTrace(s,.1);assert.ok(s.progress>0);
  const amount=s.progress;
  s=stepTrace(setTracking(s,false),.1);assert.equal(s.progress,amount);
  const down={...s,position:2,tracking:true,progress:20};assert.ok(stepTrace(down,.1).progress<20);
  assert.equal(stepTrace(s,NaN),s);assert.equal(stepTrace(s,-1),s);
});
test("Always tracking cannot solve the trace; rest cannot generate progress",()=>{
  let s=setTracking(startTrace(makeTrace("Practice")),true);
  for(let i=0;i<5000&&s.status==="playing";i++)s=stepTrace(s,.1);
  assert.equal(s.status,"ended");assert.ok(s.progress<100);
  let idle=startTrace(makeTrace("Advanced"));
  for(let i=0;i<5000&&idle.status==="playing";i++)idle=stepTrace(idle,.1);
  assert.equal(idle.progress,0);assert.equal(idle.status,"ended");
});
test("Precision target is visible, deterministic, and scored only by alignment",()=>{
  for(const level of levels){
    let s=startPrecision(makePrecision(level,3));
    const target=precisionTarget(s);
    const exact=markPrecision({...s,angle:target});
    assert.equal(exact.results[0].accuracy,100);
    assert.equal(precisionTarget(exact),target);
    assert.equal(markPrecision(exact),exact);
    const far=markPrecision({...s,angle:(target+180)%360});
    assert.equal(far.results[0].accuracy,0);
    assert.equal(precisionScore(far),0);
    assert.notEqual(precisionTarget(nextPrecision(exact)),target);
    assert.ok(stepPrecision(s,.1).angle>s.angle);
  }
});
test("Precision requires ten unique trials to complete; no scores are generated without a mark",()=>{
  let s=startPrecision(makePrecision("Standard",8));
  for(let i=0;i<PRECISION_TRIALS;i++){
    s=stepPrecision(s,.1);assert.equal(s.results.length,i);
    s=markPrecision({...s,angle:precisionTarget(s)});assert.equal(s.results.length,i+1);
    if(i<PRECISION_TRIALS-1){assert.equal(s.status,"review");s=nextPrecision(s);}
  }
  assert.equal(s.status,"solved");assert.equal(precisionScore(s),100);
  assert.equal(markPrecision(s),s);assert.equal(nextPrecision(s),s);
});
test("Personal precision records are bounded, sorted, and unique; mine best never decreases",()=>{
  let records=[];
  for(let i=0;i<8;i++)records=addAccuracyRecord(records,{score:i*10,edition:i,id:String(i)});
  assert.equal(records.length,5);assert.deepEqual(records.map(r=>r.score),[70,60,50,40,30]);
  records=addAccuracyRecord(records,{score:100,edition:7,id:"7"});
  assert.equal(records[0].score,100);assert.equal(records.filter(r=>r.id==="7").length,1);
  assert.strictEqual(addAccuracyRecord(records,{score:101,edition:1,id:"bad"}),records);
  assert.equal(safeTileBest(22,10,30),22);assert.equal(safeTileBest(10,22,30),22);
  assert.equal(safeTileBest(200,12,30),12);
});
test("The new campaign starts at $100 billion while membership tiers retain their prior thresholds",()=>{
  assert.equal(GOAL_CENTS,100_000_000_000*100);
  let g=newGame();assert.equal(simulationOf(g).targetCents,GOAL_CENTS);
  g={...g,cashCents:20_000_000_000,debtCents:0};
  assert.equal(memberLevel(g),"PRINCIPAL");assert.equal(campaignProgress(g).eligible,false);
  g={...g,cashCents:GOAL_CENTS};
  assert.equal(campaignProgress(g).eligible,true);
});
test("Legacy default target migrates exactly once while custom targets, campaign completions and finances persist",()=>{
  let g=newGame(),legacy={...g,simulation:{...g.simulation,targetCents:10_000_000_000,completions:[{targetCents:10_000_000_000,netWorthCents:12_000_000_000,hour:0,mode:"Showcase",difficulty:"Easy"}]}};
  delete legacy.simulation.targetRevision;
  const migrated=loadGame(JSON.stringify(legacy));assert.ok(migrated);
  assert.equal(simulationOf(migrated).targetCents,GOAL_CENTS);
  assert.deepEqual(simulationOf(migrated).completions,legacy.simulation.completions);
  for(const k of ["cashCents","debtCents","ownershipBps","positions","transactions","offers","records"])assert.deepEqual(migrated[k],legacy[k]);
  const custom=loadGame(JSON.stringify({...legacy,simulation:{...legacy.simulation,targetCents:500_000_000}}));assert.equal(simulationOf(custom).targetCents,500_000_000);
  const explicit=applyAction(migrated,{type:"campaign-target",cents:10_000_000_000});
  assert.equal(simulationOf(loadGame(JSON.stringify(explicit))).targetCents,10_000_000_000);
});
test("Standalone timing exercises cannot affect the financial account",()=>{
  const g=newGame(),raw=JSON.stringify(g);
  let trace=setTracking(startTrace(makeTrace("Standard")),true);
  for(let i=0;i<50;i++)trace=stepTrace(trace,.1);
  let precision=startPrecision(makePrecision("Standard"));
  for(let i=0;i<10;i++){precision=markPrecision(precision);precision=nextPrecision(precision);}
  assert.equal(JSON.stringify(g),raw);
});
