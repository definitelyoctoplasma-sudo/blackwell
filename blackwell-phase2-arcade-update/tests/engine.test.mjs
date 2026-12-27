import assert from "node:assert/strict";
import { test } from "node:test";
import { applyAction, companies, loadGame, memberLevel, newGame, priceOf, totals, currentStatement, portfolioBreakdown, negotiationFor } from "../game/engine.ts";
const act = (g, a) => applyAction(g, a);
const steps = (g, n) => { for (let i = 0; i < n; i++) g = act(g, { type: "tick" }); return g; };
test("opening balance sheet and default difficulty", () => {
  const g = newGame();
  assert.equal(g.difficulty, "Easy");
  assert.equal(g.cashCents, 2500000);
  assert.equal(g.debtCents, 15000000);
  assert.equal(g.ownershipBps, 10000);
  assert.equal(totals(g).netWorthCents, -2500000);
  assert.equal(g.transactions.length, 1);
});
test("buy/sell use one cash balance, with exact integer cents", () => {
  let g = newGame();
  const opening = g.cashCents;
  const price = priceOf(g, "NSAI");
  const worth = totals(g).netWorthCents;
  g = act(g, { type: "trade", ticker: "NSAI", buy: true, quantity: 3 });
  assert.equal(g.cashCents, opening - price * 3);
  assert.equal(g.positions.NSAI, 3);
  assert.equal(totals(g).netWorthCents, worth);
  g = act(g, { type: "trade", ticker: "NSAI", buy: false, quantity: 3 });
  assert.equal(g.cashCents, opening);
  assert.equal(g.positions.NSAI, 0);
  assert.equal(totals(g).netWorthCents, worth);
});
test("rejects insufficient funds, invalid shares and selling unowned shares", () => {
  const g = newGame();
  for (const a of [
    { type: "trade", ticker: "NSAI", buy: true, quantity: 100000 },
    { type: "trade", ticker: "NSAI", buy: true, quantity: 1.5 },
    { type: "trade", ticker: "NSAI", buy: true, quantity: -2 },
    { type: "trade", ticker: "NSAI", buy: false, quantity: 1 },
    { type: "trade", ticker: "UNKNOWN", buy: true, quantity: 1 },
  ]) {
    const result = act(g, a);
    assert.equal(result.cashCents, g.cashCents);
    assert.equal(result.transactions.length, g.transactions.length);
  }
});
test("accepted offer transfers cash and ownership once", () => {
  const g = newGame(); const o = g.offers[0];
  const a = { type: "offer", id: o.id, accept: true };
  const sold = act(g, a);
  assert.equal(sold.cashCents, g.cashCents + o.amountCents);
  assert.equal(sold.ownershipBps, g.ownershipBps - o.share * 100);
  assert.equal(sold.offers[0].status, "Accepted");
  const repeated = act(sold, a);
  assert.equal(repeated.cashCents, sold.cashCents);
  assert.equal(repeated.ownershipBps, sold.ownershipBps);
  assert.equal(repeated.transactions.length, sold.transactions.length);
});
test("declining and expiration leave cash and ownership unchanged", () => {
  let g = newGame();
  const id = g.offers[0].id;
  const declined = act(g, { type: "offer", id, accept: false });
  assert.equal(declined.offers[0].status, "Declined");
  assert.equal(declined.cashCents, g.cashCents);
  g = steps(g, 72 * 5);
  assert.equal(g.offers[0].status, "Expired");
  assert.ok(g.offers.length > 3);
  const rejected = act(g, { type: "offer", id, accept: true });
  assert.equal(rejected.cashCents, g.cashCents);
  assert.equal(rejected.ownershipBps, g.ownershipBps);
});
test("debt repayment reduces cash and debt equally without changing net worth", () => {
  const g = newGame();
  const paid = act(g, { type: "repay", cents: 100001 });
  assert.equal(paid.cashCents, g.cashCents - 100001);
  assert.equal(paid.debtCents, g.debtCents - 100001);
  assert.equal(totals(paid).netWorthCents, totals(g).netWorthCents);
  const invalid = act(g, { type: "repay", cents: g.cashCents + 1 });
  assert.equal(invalid.cashCents, g.cashCents);
  assert.equal(invalid.debtCents, g.debtCents);
});
test("only explicit active ticks progress time and prices; no offline catch-up", () => {
  const initial = newGame();
  const g = steps(initial, 4);
  assert.equal(g.hour, 0);
  assert.equal(g.cashCents, initial.cashCents);
  assert.ok(companies.some(c => priceOf(g, c.ticker) !== priceOf(initial,c.ticker)));
  const next = steps(g, 1);
  assert.equal(next.hour, 1);
  assert.ok(next.cashCents > g.cashCents);
  assert.ok(next.debtCents > g.debtCents);
  assert.equal(next.ownershipBps, g.ownershipBps);
  const restored = loadGame(JSON.stringify(next));
  assert.deepEqual(restored, next);
  assert.equal(restored.hour, 1);
});
test("difficulty changes preserve history and alter future outcomes", () => {
  const g = newGame();
  const hard = act(g, { type: "difficulty", value: "Hard" });
  assert.equal(hard.cashCents, g.cashCents);
  assert.deepEqual(hard.transactions, g.transactions);
  const e = steps(g, 120);
  const h = steps(hard, 120);
  assert.ok(e.cashCents > h.cashCents);
  assert.ok(e.debtCents < h.debtCents);
});
test("long-running balances remain nonnegative and ledger reconciles", () => {
  let g = steps(newGame("Hard"), 2400);
  const cash = g.transactions.reduce((s,t) => s+t.cashDelta, 0);
  const debt = g.transactions.reduce((s,t) => s+t.debtDelta, 0);
  assert.equal(cash,g.cashCents); assert.equal(debt,g.debtCents);
  assert.ok(g.cashCents >= 0 && g.debtCents >= 0);
  assert.ok(companies.every(c => priceOf(g,c.ticker) > 0));
  assert.equal(new Set(g.transactions.map(t=>t.id)).size,g.transactions.length);
  assert.equal(g.ownershipBps,10000);
  assert.deepEqual(loadGame(JSON.stringify(g)),g);
});
test("invalid local state is rejected and saved membership derives from finances", () => {
  const g = newGame();
  assert.equal(loadGame("not JSON"), null);
  assert.equal(loadGame(JSON.stringify({...g,cashCents:-1})), null);
  assert.equal(loadGame(JSON.stringify({...g,ownershipBps:10001})), null);
  assert.equal(memberLevel(g),"MEMBER");
  assert.equal(memberLevel({...g,cashCents:20_000_000_000,debtCents:0}),"PRINCIPAL");
});

test("phase two save migrates without changing prior financial values or records", () => {
  let previous = act(newGame(), {type:"trade", ticker:"NSAI", quantity:2, buy:true});
  previous = act(previous, {type:"offer",id:previous.offers[0].id,accept:true});
  const {world, ...old} = previous;
  const migrated = loadGame(JSON.stringify({...old,schema:1}));
  assert.ok(migrated);
  assert.equal(migrated.schema,3);
  assert.equal(migrated.cashCents,previous.cashCents);
  assert.equal(migrated.debtCents,previous.debtCents);
  assert.equal(migrated.ownershipBps,previous.ownershipBps);
  assert.deepEqual(migrated.positions,previous.positions);
  assert.deepEqual(migrated.transactions,previous.transactions);
  assert.deepEqual(migrated.offers,previous.offers);
  assert.equal(migrated.world.proposals.length,1);
  assert.equal(migrated.world.startedHour,previous.hour);
});
test("corporate funding charges shared capital exactly once, then resolves after active time", () => {
  const g = newGame();
  const p = g.world.proposals[0];
  let funded = act(g,{type:"proposal",id:p.id,accept:true});
  assert.equal(funded.cashCents,g.cashCents-p.costCents);
  assert.equal(funded.expenseCents,g.expenseCents+p.costCents);
  assert.equal(funded.world.proposals[0].status,"Approved");
  assert.equal(funded.world.proposals[0].resolutionHour,p.durationHours);
  const duplicate = act(funded,{type:"proposal",id:p.id,accept:true});
  assert.equal(duplicate.cashCents,funded.cashCents);
  assert.equal(duplicate.transactions.length,funded.transactions.length);
  funded = steps(funded,p.durationHours*5-1);
  assert.equal(funded.world.proposals[0].status,"Approved");
  funded = steps(funded,1);
  assert.equal(funded.world.proposals[0].status,"Completed");
  assert.ok(funded.world.proposals[0].outcome.includes("Valuation impact"));
  assert.ok(funded.world.messages.some(m=>m.subject.includes("Results")));
  assert.equal(funded.transactions.filter(t=>t.kind==="Project funding").length,1);
  assert.equal(funded.transactions.filter(t=>t.kind==="Project completed").length,1);
});
test("management actions reject insufficient capital and preserve money when declined", () => {
  const g = newGame();
  const p = g.world.proposals[0];
  const broke = {...g,cashCents:0};
  const rejected = act(broke,{type:"proposal",id:p.id,accept:true});
  assert.equal(rejected.cashCents,0);
  assert.equal(rejected.world.proposals[0].status,"Pending");
  const declined = act(g,{type:"proposal",id:p.id,accept:false});
  assert.equal(declined.cashCents,g.cashCents);
  assert.equal(declined.world.proposals[0].status,"Declined");
});
test("competitors evolve without trades and new messages are generated", () => {
  const g = newGame();
  const next = steps(g,12*5);
  assert.notDeepEqual(next.world.rivals,g.world.rivals);
  assert.ok(next.world.messages.length > g.world.messages.length);
  assert.equal(next.world.rivals.length,5);
  assert.ok(next.world.rivals.every(r=>r.valuationCents>0 && r.netWorthCents>0 && r.reputation>=0 && r.reputation<=100));
  assert.equal(next.ownershipBps,g.ownershipBps);
});
test("routine fictional review can be completed without a charge; read state persists", () => {
  let g = steps(newGame(),12*5);
  const p = g.world.proposals.find(p=>p.kind==="Review");
  const m = g.world.messages.find(m=>m.proposalId===p.id);
  assert.equal(p.status,"Pending");
  const previousCash = g.cashCents;
  const prevRep = g.world.reputation;
  g = act(g,{type:"read-message",id:m.id});
  g = act(g,{type:"proposal",id:p.id,accept:true});
  assert.equal(g.cashCents,previousCash);
  assert.equal(g.world.reputation,Math.min(100,prevRep+3));
  assert.equal(g.world.proposals.find(x=>x.id===p.id).status,"Completed");
  const restored = loadGame(JSON.stringify(g));
  assert.ok(restored);
  assert.equal(restored.world.messages.find(x=>x.id===m.id).read,true);
  const later = steps(g,48*5);
  assert.ok(!later.transactions.some(t=>t.kind==="Review penalty"));
});
test("overdue review charges once and cash/debt ledger stays reconciled", () => {
  const g = steps(newGame(),60*5);
  const review = g.world.proposals.find(p=>p.kind==="Review");
  assert.equal(review.status,"Expired");
  const fees = g.transactions.filter(t=>t.kind==="Review penalty");
  assert.equal(fees.length,1);
  assert.ok(fees[0].cashDelta<0 || fees[0].debtDelta>0);
  assert.equal(g.cashCents,g.transactions.reduce((n,t)=>n+t.cashDelta,0));
  const repeated = act(g,{type:"proposal",id:review.id,accept:true});
  assert.equal(repeated.cashCents,g.cashCents);
  assert.equal(repeated.transactions.length,g.transactions.length);
});
test("membership change produces a persistent dispatch", () => {
  const g = {...newGame(),cashCents:200_000_000,debtCents:0};
  const next = act(g,{type:"difficulty",value:"Easy"});
  assert.equal(memberLevel(next),"EXECUTIVE");
  assert.equal(next.world.highestLevel,"EXECUTIVE");
  assert.ok(next.world.messages.some(m=>m.subject==="Membership classification updated"));
  const again = act(next,{type:"difficulty",value:"Normal"});
  assert.equal(again.world.messages.length,next.world.messages.length);
});
test("rival equity purchases are tracked and do not duplicate", () => {
  const original = newGame();
  const offer = {...original.offers[0], name:"Meridian Capital", id:"rival-offer"};
  const g = {...original,offers:[offer,...original.offers.slice(1)]};
  const next = act(g,{type:"offer",id:offer.id,accept:true});
  assert.equal(next.world.rivals.find(r=>r.name===offer.name).acquiredBps,offer.share*100);
  assert.equal(next.ownershipBps,10000-offer.share*100);
  assert.equal(next.cashCents,original.cashCents+offer.amountCents);
  const repeated = act(next,{type:"offer",id:offer.id,accept:true});
  assert.deepEqual(repeated.world.rivals,next.world.rivals);
});
test("world state round-trips and invalid world data is rejected", () => {
  const g = steps(newGame(),96*5);
  assert.deepEqual(loadGame(JSON.stringify(g)),g);
  assert.equal(loadGame(JSON.stringify({...g,world:{...g.world,reputation:101}})),null);
  assert.equal(loadGame(JSON.stringify({...g,world:{...g.world,messages:[...g.world.messages,g.world.messages[0]]}})),null);
});

test("schema 2 migration retains world and financial history and starts reporting at the current hour",()=>{
  let previous=steps(newGame(),27*5);
  previous=act(previous,{type:"trade",ticker:"NSAI",quantity:3,buy:true});
  const {records,...old}=previous;
  const next=loadGame(JSON.stringify({...old,schema:2}));
  assert.ok(next);
  assert.equal(next.schema,3);
  assert.deepEqual(next.world,previous.world);
  assert.deepEqual(next.transactions,previous.transactions);
  assert.deepEqual(next.positions,previous.positions);
  assert.equal(next.cashCents,previous.cashCents);
  assert.equal(next.records.startedHour,27);
  assert.equal(next.records.snapshots.length,1);
  assert.equal(next.records.statements.length,0);
  assert.equal(currentStatement(next,"Daily").opening.netWorthCents,totals(next).netWorthCents);
});
test("counteroffer changes no financial balances until the revised terms are accepted",()=>{
  const g=newGame(),o=g.offers[0];
  const share=o.share,cents=Math.round(o.amountCents*1.05);
  let next=act(g,{type:"counter",id:o.id,share,cents});
  assert.equal(next.cashCents,g.cashCents);
  assert.equal(next.ownershipBps,g.ownershipBps);
  assert.equal(negotiationFor(next,o.id).rounds[0].status,"Awaiting");
  const blocked=act(next,{type:"offer",id:o.id,accept:true});
  assert.equal(blocked.cashCents,next.cashCents);
  assert.equal(blocked.ownershipBps,next.ownershipBps);
  const duplicate=act(next,{type:"counter",id:o.id,share,cents});
  assert.equal(negotiationFor(duplicate,o.id).rounds.length,1);
  assert.ok(loadGame(JSON.stringify(next)));
  next=steps(next,9);
  assert.equal(negotiationFor(next,o.id).rounds[0].status,"Awaiting");
  next=steps(next,1);
  assert.equal(negotiationFor(next,o.id).rounds[0].status,"Accepted terms");
  assert.equal(next.offers[0].amountCents,cents);
  assert.equal(next.ownershipBps,g.ownershipBps);
  const before=next.cashCents;
  next=act(next,{type:"offer",id:o.id,accept:true});
  assert.equal(next.cashCents,before+cents);
  assert.equal(next.ownershipBps,g.ownershipBps-share*100);
  assert.equal(next.offers[0].status,"Accepted");
  assert.ok(next.world.messages.some(m=>m.offerId===o.id));
  assert.ok(loadGame(JSON.stringify(next)));
});
test("excessive counteroffer is rejected and previous terms remain open",()=>{
  let g=newGame(),o=g.offers[0];
  const invalid=act(g,{type:"counter",id:o.id,share:101,cents:100});
  assert.equal(invalid.records.negotiations.length,0);
  g=act(g,{type:"counter",id:o.id,share:o.share,cents:o.amountCents*4});
  g=steps(g,10);
  assert.equal(negotiationFor(g,o.id).rounds[0].status,"Rejected");
  assert.equal(g.offers[0].amountCents,o.amountCents);
  assert.equal(g.offers[0].status,"Pending");
  assert.equal(g.ownershipBps,10000);
});
test("reasonable but high requested price can return revised terms; three-round limit enforced",()=>{
  let g=newGame(),o=g.offers[0];
  for(let i=0;i<3;i++){
    g=act(g,{type:"counter",id:o.id,share:o.share,cents:Math.round(o.amountCents*1.4)});
    g=steps(g,10);
  }
  const n=negotiationFor(g,o.id);
  assert.equal(n.rounds.length,3);
  assert.equal(n.rounds[0].status,"Revised terms");
  assert.equal(g.offers[0].amountCents,n.rounds[2].responseCents);
  assert.ok(n.rounds[0].responseCents<n.rounds[0].requestedCents);
  const blocked=act(g,{type:"counter",id:o.id,share:o.share,cents:o.amountCents});
  assert.equal(negotiationFor(blocked,o.id).rounds.length,3);
});
test("portfolio weighted cost basis and realized gains reconcile after partial sale",()=>{
  let g=newGame();
  const ticker="NSAI";
  const mark=(g,cents)=>({...g,priceHistory:{...g.priceHistory,[ticker]:[cents,cents]}});
  g=mark(g,10001);g=act(g,{type:"trade",ticker,quantity:2,buy:true});
  g=mark(g,20002);g=act(g,{type:"trade",ticker,quantity:1,buy:true});
  g=mark(g,25000);g=act(g,{type:"trade",ticker,quantity:1,buy:false});
  const s=portfolioBreakdown(g),p=s.positions[ticker];
  assert.ok(s.valid);
  assert.equal(p.quantity,2);
  assert.equal(p.costCents,26669);
  assert.equal(p.realizedCents,11665);
  assert.equal(p.unrealizedCents,23331);
  g=act(g,{type:"trade",ticker,quantity:2,buy:false});
  const final=portfolioBreakdown(g);
  assert.equal(final.positions[ticker].costCents,0);
  assert.equal(final.realizedCents,34996);
  assert.equal(final.unrealizedCents,0);
});
test("current statement excludes investment transfers from performance and balances reconcile",()=>{
  let g=newGame();
  const originalPrice=priceOf(g,"NSAI");
  g=act(g,{type:"trade",ticker:"NSAI",quantity:5,buy:true});
  assert.equal(currentStatement(g,"Daily").investmentChangeCents,0);
  g={...g,priceHistory:{...g.priceHistory,NSAI:[originalPrice,originalPrice+100]}};
  assert.equal(currentStatement(g,"Daily").investmentChangeCents,500);
  g=act(g,{type:"trade",ticker:"NSAI",quantity:2,buy:false});
  const s=currentStatement(g,"Daily");
  assert.equal(s.investmentChangeCents,500);
  assert.equal(s.closing.cashCents-s.opening.cashCents,s.cashInCents-s.cashOutCents);
});
test("daily, weekly and monthly statements archive once with actual closing values",()=>{
  let g=steps(newGame(),24*5);
  const daily=g.records.statements.find(s=>s.kind==="Daily");
  assert.equal(daily.closing.netWorthCents,totals(g).netWorthCents);
  assert.equal(daily.closing.cashCents,g.cashCents);
  assert.equal(daily.cashInCents-daily.cashOutCents,daily.closing.cashCents-daily.opening.cashCents);
  const saved=JSON.stringify(daily);
  g=steps(g, (720-24)*5);
  assert.equal(g.records.statements.filter(s=>s.kind==="Daily").length,30);
  assert.equal(g.records.statements.filter(s=>s.kind==="Weekly").length,4);
  assert.equal(g.records.statements.filter(s=>s.kind==="Monthly").length,1);
  assert.equal(JSON.stringify(g.records.statements[0]),saved);
  assert.ok(g.world.messages.some(m=>m.reportId));
  assert.ok(loadGame(JSON.stringify(g)));
});
test("milestones are achieved once and persist after a save",()=>{
  let g=newGame();
  g=act(g,{type:"offer",id:g.offers[0].id,accept:true});
  assert.equal(g.records.milestones.filter(m=>m.id==="first-deal").length,1);
  const count=g.world.messages.filter(m=>m.subject==="First agreement").length;
  g=act(g,{type:"offer",id:g.offers[1].id,accept:true});
  assert.equal(g.records.milestones.filter(m=>m.id==="first-deal").length,1);
  assert.equal(g.world.messages.filter(m=>m.subject==="First agreement").length,count);
  assert.equal(loadGame(JSON.stringify(g)).records.milestones.filter(m=>m.id==="first-deal").length,1);
});
test("invalid reporting state is rejected rather than silently overwritten",()=>{
  const g=newGame();
  assert.equal(loadGame(JSON.stringify({...g,records:{...g.records,snapshots:[]}})),null);
  const invalid={...g,records:{...g.records,snapshots:[{...g.records.snapshots[0],netWorthCents:999}]}};
  assert.equal(loadGame(JSON.stringify(invalid)),null);
});

test('watchlist and market profile persist',()=>{
 let g=act(newGame(),{type:'watch',ticker:'NSAI'});g=act(g,{type:'market-profile',value:'Steady'});
 assert.deepEqual(loadGame(JSON.stringify(g)),{...g,feedback:""});assert.deepEqual(act(g,{type:'watch',ticker:'NSAI'}).watchlist,[]);
});
test('credit draws preserve net worth and reconcile',()=>{
 const g=newGame(),n=act(g,{type:'borrow',cents:100000});assert.equal(n.cashCents,g.cashCents+100000);assert.equal(n.debtCents,g.debtCents+100000);assert.equal(totals(n).netWorthCents,totals(g).netWorthCents);assert.deepEqual(loadGame(JSON.stringify(n)),{...n,feedback:""});assert.equal(act(g,{type:'borrow',cents:999999999}).cashCents,g.cashCents);
});
test('equity repurchase restores ownership and persists',()=>{
 let g=newGame();const o=g.offers[0];g=act(g,{type:'offer',id:o.id,accept:true});const n=act(g,{type:'buyback',name:o.name,share:1});assert.equal(n.ownershipBps,g.ownershipBps+100);assert.equal(n.cashCents,g.cashCents-Math.round(g.valuationCents*.011));assert.deepEqual(loadGame(JSON.stringify(n)),{...n,feedback:""});assert.equal(act(n,{type:'buyback',name:o.name,share:100}).cashCents,n.cashCents);
});

test("fixed-rate accounting currency conversions debit and credit the single cash account",async()=>{
  const {currencyQuote,financeOf}=await import("../game/engine.ts");
  const original=newGame();
  const cost=currencyQuote("XCR",100,true), credit=currencyQuote("XCR",100,false);
  let g=act(original,{type:"convert",code:"XCR",units:100,buy:true});
  assert.equal(g.cashCents,original.cashCents-cost.net);
  assert.equal(financeOf(g).balances.XCR,100);
  assert.equal(totals(g).currencyCents,cost.gross);
  assert.equal(totals(g).netWorthCents,totals(original).netWorthCents-cost.fee);
  assert.equal(currentStatement(g,"Daily").currencyChangeCents,-cost.fee);
  assert.deepEqual(loadGame(JSON.stringify(g)),{...g,feedback:""});
  g=act(g,{type:"convert",code:"XCR",units:100,buy:false});
  assert.equal(financeOf(g).balances.XCR,0);
  assert.equal(g.cashCents,original.cashCents-cost.fee-credit.fee);
  assert.equal(currentStatement(g,"Daily").currencyChangeCents,-cost.fee-credit.fee);
});
test("invalid conversions cannot move funds or add records",()=>{
  const g=newGame();
  for(const a of [
    {type:"convert",code:"BTC",units:100,buy:true},
    {type:"convert",code:"GLD",units:100000,buy:true},
    {type:"convert",code:"XCR",units:-1,buy:true},
    {type:"convert",code:"ECR",units:1.5,buy:true},
    {type:"convert",code:"XCR",units:1,buy:false},
  ]){
    const n=act(g,a);
    assert.equal(n.cashCents,g.cashCents);
    assert.equal(n.transactions.length,g.transactions.length);
  }
});
test("subsidiaries consolidate into company value without double counting, and dispose correctly",async()=>{
  const {financeOf,subsidiaryTotals,subsidiaryCatalog}=await import("../game/engine.ts");
  const g=newGame(),c=subsidiaryCatalog[0];
  let n=act(g,{type:"subsidiary-buy",id:c.id});
  assert.equal(n.cashCents,g.cashCents-c.costCents);
  assert.equal(n.valuationCents,g.valuationCents+c.costCents);
  assert.equal(totals(n).netWorthCents,totals(g).netWorthCents);
  assert.equal(subsidiaryTotals(n).valueCents,c.costCents);
  const dup=act(n,{type:"subsidiary-buy",id:c.id});
  assert.equal(dup.cashCents,n.cashCents);
  assert.equal(dup.transactions.length,n.transactions.length);
  assert.deepEqual(loadGame(JSON.stringify(n)),{...n,feedback:""});
  const paused=act(n,{type:"subsidiary-toggle",id:c.id});
  assert.equal(financeOf(paused).subsidiaries[0].active,false);
  assert.equal(subsidiaryTotals(paused).revenueCents,0);
  assert.equal(subsidiaryTotals(paused).expenseCents,Math.ceil(c.expenseCents*.2));
  assert.ok(steps(n,5).cashCents>steps(paused,5).cashCents);
  n=act(n,{type:"subsidiary-sell",id:c.id});
  assert.equal(n.cashCents,g.cashCents);
  assert.equal(n.valuationCents,g.valuationCents);
  assert.equal(financeOf(n).subsidiaries.length,0);
  assert.equal(act(n,{type:"subsidiary-sell",id:c.id}).cashCents,n.cashCents);
});
test("subsidiary operations accrue according to company ownership",async()=>{
  const {subsidiaryCatalog}=await import("../game/engine.ts");
  let g=newGame();g=act(g,{type:"offer",id:g.offers[0].id,accept:true});
  const c=subsidiaryCatalog[0];
  const n=act(g,{type:"subsidiary-buy",id:c.id});
  assert.equal(totals(n).netWorthCents,totals(g).netWorthCents-c.costCents+Math.round(c.costCents*g.ownershipBps/10000));
  const disposed=act(n,{type:"subsidiary-sell",id:c.id});
  assert.equal(disposed.cashCents,n.cashCents+Math.round(c.costCents*g.ownershipBps/10000));
  assert.ok(loadGame(JSON.stringify(disposed)));
});
test("distressed company can restructure once while preserving ledger",async()=>{
  const {debtOptions}=await import("../game/engine.ts");
  let g=newGame();
  assert.equal(debtOptions(g).restructureAllowed,false);
  g=act(g,{type:"trade",ticker:"NSAI",quantity:100,buy:true});
  const d=debtOptions(g);assert.equal(d.restructureAllowed,true);
  const n=act(g,{type:"debt-restructure"});
  assert.equal(n.cashCents,g.cashCents-d.restructureFee);
  assert.equal(n.debtCents,g.debtCents-d.restructureRelief);
  assert.equal(n.finance.restructuredHour,g.hour);
  assert.equal(n.transactions.length,g.transactions.length+1);
  assert.deepEqual(loadGame(JSON.stringify(n)),{...n,feedback:""});
  assert.equal(act(n,{type:"debt-restructure"}).debtCents,n.debtCents);
});
test("insolvency recovery creates one coherent ledger adjustment and preserves all assets",async()=>{
  const {debtOptions}=await import("../game/engine.ts");
  let g=newGame();g=act(g,{type:"trade",ticker:"NSAI",quantity:135,buy:true});
  assert.ok(g.cashCents<=50_000);
  const d=debtOptions(g);assert.equal(d.recoveryAllowed,true);
  const n=act(g,{type:"debt-recovery"});
  assert.equal(n.cashCents,g.cashCents+d.recoveryCash);
  assert.equal(n.debtCents,d.recoveryDebt);
  assert.deepEqual(n.positions,g.positions);
  assert.equal(n.ownershipBps,g.ownershipBps);
  assert.equal(n.transactions.reduce((a,t)=>a+t.cashDelta,0),n.cashCents);
  assert.equal(n.transactions.reduce((a,t)=>a+t.debtDelta,0),n.debtCents);
  assert.equal(act(n,{type:"debt-recovery"}).cashCents,n.cashCents);
  assert.ok(loadGame(JSON.stringify(n)));
});
test("existing schema 3 with no extension migrates without resetting prior history",()=>{
  const {finance,...g}=newGame();
  delete g.records.snapshots[0].currencyCents;
  const n=loadGame(JSON.stringify(g));
  assert.ok(n);
  assert.deepEqual(n.transactions,g.transactions);
  assert.deepEqual(n.records,g.records);
  assert.equal(n.cashCents,g.cashCents);
  assert.equal(totals(n).currencyCents,0);
  assert.equal(n.finance.subsidiaries.length,0);
});
test("new accounts remain valid throughout long active play and report archival",()=>{
  let g=newGame();
  g=act(g,{type:"subsidiary-buy",id:"dispatch"});
  g=act(g,{type:"convert",code:"GLD",units:10,buy:true});
  g=steps(g,168*5);
  const a=g.records.statements.find(x=>x.kind==="Weekly");
  assert.equal(a.closing.currencyCents,50_000);
  assert.equal(a.currencyChangeCents,-250);
  assert.ok(loadGame(JSON.stringify(g)));
  assert.equal(g.transactions.reduce((n,t)=>n+t.cashDelta,0),g.cashCents);
  assert.equal(g.transactions.reduce((n,t)=>n+t.debtDelta,0),g.debtCents);
});
test("malformed extension state is rejected",()=>{
  const g=newGame();
  g.finance.balances.XCR=-1;
  assert.equal(loadGame(JSON.stringify(g)),null);
});
test("all listed companies have informative profiles and positive capitalization inputs",()=>{
  for(const c of companies) {
    assert.ok(c.industry&&c.description&&c.outstandingShares>0&&c.drift>0);
  }
  assert.ok(new Set(companies.map(c=>c.industry)).size>=8);
});
test("successful management acquisition creates a consolidated subsidiary",()=>{
  let g=newGame();
  const p={...g.world.proposals[0],kind:"Acquisition",title:"Regional services acquisition",status:"Approved",resolutionHour:1,minImpactBps:-400,maxImpactBps:1600};
  // Pick a deterministic seed that results in project success.
  let found=false;
  for(let seed=1;seed<=100;seed++){
    const start={...g,rng:seed,world:{...g.world,proposals:[p]}};
    const next=steps(start,5);
    if(next.finance.subsidiaries.length){
      found=true;
      assert.equal(next.finance.subsidiaries[0].id,"project-"+p.id);
      assert.equal(next.world.proposals.find(x=>x.id===p.id).status,"Completed");
      assert.ok(loadGame(JSON.stringify(next)));
      break;
    }
  }
  assert.ok(found);
});
