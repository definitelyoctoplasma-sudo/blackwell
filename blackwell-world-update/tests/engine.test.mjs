import assert from "node:assert/strict";
import { test } from "node:test";
import { applyAction, companies, loadGame, memberLevel, newGame, priceOf, totals } from "../game/engine.ts";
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
  assert.equal(migrated.schema,2);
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
