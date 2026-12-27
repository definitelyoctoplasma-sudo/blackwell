import assert from "node:assert/strict";
import test from "node:test";
import {applyAction as act,newGame,loadGame,simulationOf,campaignProgress,challengeProgress,totals,networkOf,loanCapacity,investorHoldings,priceOf,portfolioBreakdown,restartCompany,stepMs,exposureRating} from "../game/engine.ts";
const ticks=(g,n)=>{for(let i=0;i<n;i++)g=act(g,{type:"tick"});return g;};
const set=(g,field,value)=>act(g,{type:"custom-setting",field,value});
const mode=(g,value)=>act(g,{type:"simulation-mode",value});
const ledger=g=>{assert.equal(g.cashCents,g.transactions.reduce((n,t)=>n+t.cashDelta,0));assert.equal(g.debtCents,g.transactions.reduce((n,t)=>n+t.debtDelta,0));};
test("Existing easy opening remains intact; legacy saves acquire settings without changing finances",()=>{
  const g=newGame();const old={...g};delete old.simulation;delete old.openingOwnershipBps;
  const restored=loadGame(JSON.stringify(old));assert.ok(restored);
  assert.equal(restored.cashCents,2_500_000);assert.equal(restored.debtCents,15_000_000);
  assert.equal(simulationOf(restored).mode,"Showcase");assert.equal(simulationOf(restored).allowBorrowing,true);
  assert.deepEqual(restored.transactions,old.transactions);assert.deepEqual(restored.world,old.world);
});
test("Switching modes preserves cash, debt, ownership, trades, offers, reports and clock",()=>{
  let g=ticks(act(newGame(),{type:"trade",ticker:"NSAI",buy:true,quantity:2}),30);
  const before=g;
  for(const m of ["Survival","Custom","Showcase"]){
    g=mode(g,m);
    for(const k of ["cashCents","debtCents","valuationCents","ownershipBps","positions","transactions","offers","records","hour","step","priceHistory"])assert.deepEqual(g[k],before[k],k);
    assert.equal(simulationOf(g).mode,m);assert.ok(loadGame(JSON.stringify(g)));
  }
  assert.equal(loanCapacity(g),0);assert.equal(act(g,{type:"borrow",cents:10000}).cashCents,g.cashCents);
  ledger(g);
});
test("Survival difficulty presets change next-company terms and opportunity frequency",()=>{
  let g=mode(newGame(),"Survival");
  g=act(g,{type:"difficulty",value:"Extreme"});
  assert.equal(g.difficulty,"Extreme");assert.equal(networkOf(g).frequency.opportunities,"Low");
  assert.equal(g.cashCents,2_500_000);assert.equal(g.debtCents,15_000_000);
  const next=restartCompany(g);
  assert.equal(next.debtCents,25_000_000);assert.ok(next.cashCents<500_000);
  assert.ok(next.positions.MFD>0);assert.ok(portfolioBreakdown(next).valid);
  assert.equal(next.hour,0);ledger(next);assert.ok(loadGame(JSON.stringify(next)));
});
test("Extreme has material operating and market differences, not just a label",()=>{
  const g=newGame(),hard=act(mode(g,"Survival"),{type:"difficulty",value:"Extreme"});
  const easyAfter=ticks(g,120),hardAfter=ticks(hard,120);
  assert.ok(easyAfter.cashCents>hardAfter.cashCents);
  assert.ok(easyAfter.debtCents<hardAfter.debtCents);
  assert.ok(easyAfter.valuationCents>hardAfter.valuationCents);
  ledger(easyAfter);ledger(hardAfter);
});
test("Custom market and growth controls affect future calculations using identical initial state",()=>{
  let base=mode(newGame(),"Custom");
  const high=ticks(set(set(set(base,"marketFavorability",100),"marketVolatility",0),"businessGrowth",100),120);
  const low=ticks(set(set(set(base,"marketFavorability",0),"marketVolatility",0),"businessGrowth",0),120);
  assert.ok(priceOf(high,"NSAI")>priceOf(low,"NSAI"));
  assert.ok(high.revenueCents>low.revenueCents);assert.ok(high.valuationCents>low.valuationCents);
  assert.equal(high.difficulty,low.difficulty);ledger(high);ledger(low);
});
test("Custom negative developments and rival strength affect corresponding systems",()=>{
  const base=mode(newGame(),"Custom");
  const good=ticks(set(set(base,"negativeEvents",0),"competitorDifficulty",0),120);
  const bad=ticks(set(set(base,"negativeEvents",100),"competitorDifficulty",100),120);
  assert.ok(good.world.rivals.reduce((n,r)=>n+r.valuationCents,0)<bad.world.rivals.reduce((n,r)=>n+r.valuationCents,0));
  assert.notDeepEqual(good.world.messages,bad.world.messages);
});
test("Custom opening terms are staged and founding ownership plus player ownership equals 100%",()=>{
  let g=mode(newGame(),"Custom");
  const opening={cashCents:3_000_000,debtCents:2_000_000,valuationCents:9_000_000,ownershipPercent:65};
  g=act(g,{type:"opening-terms",value:opening});
  assert.equal(g.cashCents,2_500_000);assert.equal(g.ownershipBps,10000);
  g=restartCompany(g);
  assert.equal(g.cashCents,opening.cashCents);assert.equal(g.debtCents,opening.debtCents);assert.equal(g.ownershipBps,6500);
  assert.deepEqual(investorHoldings(g),[{name:"Founding co-investors",bps:3500}]);
  g=act(g,{type:"buyback",name:"Founding co-investors",share:1});
  assert.equal(g.ownershipBps,6600);assert.equal(investorHoldings(g)[0].bps,3400);
  ledger(g);assert.ok(loadGame(JSON.stringify(g)));
});
test("Manual pause stops simulation, including expiry and price updates, and survives refresh",()=>{
  let g=act(newGame(),{type:"simulation-option",field:"paused",value:true});
  assert.equal(ticks(g,500),g);
  const saved=loadGame(JSON.stringify(g));assert.ok(saved);assert.ok(simulationOf(saved).paused);
  g=act(saved,{type:"simulation-option",field:"paused",value:false});
  assert.equal(ticks(g,5).hour,1);
});
test("Clock speed and presentation preferences persist with no financial side effects",()=>{
  let g=newGame();const before=g.transactions;
  g=act(g,{type:"simulation-speed",value:"Fast"});
  g=act(g,{type:"simulation-option",field:"reduceMotion",value:true});
  g=act(g,{type:"simulation-option",field:"showObjectives",value:false});
  const saved=loadGame(JSON.stringify(g)),s=simulationOf(saved);
  assert.equal(stepMs[s.speed],1000);assert.ok(s.reduceMotion);assert.equal(s.showObjectives,false);
  assert.deepEqual(saved.transactions,before);
});
test("Custom borrowing can be disabled without deleting liabilities; repayment still works",()=>{
  let g=mode(newGame(),"Custom");g=act(g,{type:"simulation-option",field:"allowBorrowing",value:false});
  assert.equal(loanCapacity(g),0);assert.equal(act(g,{type:"borrow",cents:10000}).debtCents,g.debtCents);
  const repaid=act(g,{type:"repay",cents:10000});
  assert.equal(repaid.debtCents,g.debtCents-10000);ledger(repaid);
});
test("Campaign requires all conditions and completion is permanent and unique per target",()=>{
  let g=mode(newGame(),"Custom");
  g=act(g,{type:"opening-terms",value:{cashCents:2_000_000,debtCents:500_000,valuationCents:5_000_000,ownershipPercent:100}});
  g=act(g,{type:"campaign-target",cents:1_000_000});g=restartCompany(g);
  assert.equal(campaignProgress(g).eligible,false);assert.equal(simulationOf(g).completions.length,0);
  g=act(g,{type:"repay",cents:500_000});
  assert.ok(campaignProgress(g).eligible);assert.equal(simulationOf(g).completions.length,1);
  const record=simulationOf(g).completions[0];
  g=ticks(g,10);assert.deepEqual(simulationOf(g).completions,[record]);
  g=act(g,{type:"campaign-target",cents:10_000_000_000});assert.equal(campaignProgress(g).eligible,false);
  assert.deepEqual(simulationOf(g).completions,[record]);
  g=act(g,{type:"campaign-target",cents:1_000_000});assert.deepEqual(simulationOf(g).completions,[record]);
  assert.ok(loadGame(JSON.stringify(g)));ledger(g);
});
test("Zero player equity cannot complete a campaign even with high liquid wealth",()=>{
  const g={...newGame(),debtCents:0,ownershipBps:0,cashCents:20_000_000_000};
  assert.equal(campaignProgress(g).positiveEquity,false);assert.equal(campaignProgress(g).eligible,false);
});
test("Optional objectives derive from actual positions and are recorded only once",()=>{
  let g=newGame();
  for(const ticker of ["NSAI","VNT","CRWN","ORBT","MRG"])g=act(g,{type:"trade",ticker,buy:true,quantity:1});
  const c=challengeProgress(g).find(x=>x.id==="diversified");
  assert.equal(c.current,5);assert.ok(c.achieved);
  assert.equal(g.records.milestones.filter(m=>m.id==="diversified").length,1);
  g=act(g,{type:"trade",ticker:"NSAI",buy:false,quantity:1});
  assert.ok(challengeProgress(g).find(x=>x.id==="diversified").achieved);
  assert.equal(g.records.milestones.filter(m=>m.id==="diversified").length,1);
  assert.ok(loadGame(JSON.stringify(g)));ledger(g);
});
test("Invalid settings cannot alter saved state and corrupt saved configurations are rejected",()=>{
  let g=mode(newGame(),"Custom");
  for(const a of [{type:"custom-setting",field:"marketVolatility",value:101},{type:"custom-setting",field:"businessGrowth",value:-1},{type:"custom-setting",field:"not-a-setting",value:1},{type:"campaign-target",cents:NaN},{type:"opening-terms",value:{cashCents:-100,debtCents:0,valuationCents:100_000,ownershipPercent:101}},{type:"simulation-speed",value:"invalid"}])assert.deepEqual(act(g,a),g);
  assert.equal(loadGame(JSON.stringify({...g,simulation:{...g.simulation,marketVolatility:101}})),null);
  assert.equal(loadGame(JSON.stringify({...g,simulation:{...g.simulation,targetCents:0}})),null);
});
test("Custom controls override market and business growth presets when base difficulty changes",()=>{
  const a=mode(newGame(),"Custom"),b=act(a,{type:"difficulty",value:"Extreme"});
  const x=ticks(a,5),y=ticks(b,5);
  assert.deepEqual(x.priceHistory,y.priceHistory);
  assert.equal(x.valuationCents,y.valuationCents);assert.equal(x.revenueCents,y.revenueCents);
  assert.ok(x.expenseCents<y.expenseCents);assert.ok(x.debtCents<y.debtCents);
});
