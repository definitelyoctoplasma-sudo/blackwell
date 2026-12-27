import assert from "node:assert/strict";
import test from "node:test";
import {newGame,applyAction,loadGame,priceOf,totals,networkOf,pendingOpportunities,opportunityIssue,portfolioBreakdown,memberPerformance,visibleUnread,exposureRating,financeOf} from "../game/engine.ts";
const act=applyAction;
const tick=(g,hours)=>{for(let i=0;i<hours*5;i++)g=act(g,{type:"tick"});return g;};
const opp=(g,kind)=>pendingOpportunities(g).find(o=>o.kind===kind);
const ledger=(g)=>{assert.equal(g.cashCents,g.transactions.reduce((n,t)=>n+t.cashDelta,0));assert.equal(g.debtCents,g.transactions.reduce((n,t)=>n+t.debtDelta,0));};
test("New network: every fictional rival has real simulated holdings and an owner profile",()=>{
 const g=newGame(),n=networkOf(g);
 assert.equal(n.accounts.length,5);assert.equal(pendingOpportunities(g).length,2);
 for(const r of g.world.rivals){
   const a=n.accounts.find(x=>x.rivalId===r.id);assert.ok(a.owner);assert.ok(a.cashCents>=0);
   assert.equal(r.portfolioCents,Object.entries(a.positions).reduce((sum,[t,q])=>sum+priceOf(g,t)*q,0));
 }
 assert.equal(g.transactions.length,1);
 assert.ok(g.world.messages.some(m=>m.category==="Investors"&&m.offerId===g.offers[0].id));
 assert.deepEqual(loadGame(JSON.stringify(g)),g);
});
test("Contract uses the central account, progresses only on ticks and settles exactly once",()=>{
 let g=newGame(),o=opp(g,"Contract"),cash=g.cashCents;
 g=act(g,{type:"opportunity",id:o.id,accept:true});
 assert.equal(g.cashCents,cash-o.requiredCents);
 assert.equal(networkOf(g).opportunities.find(x=>x.id===o.id).status,"In progress");
 assert.equal(g.expenseCents,o.requiredCents);
 const repeat=act(g,{type:"opportunity",id:o.id,accept:true});
 assert.equal(repeat.transactions.length,g.transactions.length);
 const saved=loadGame(JSON.stringify(g));assert.ok(saved);
 g=tick(saved,o.durationHours-1);
 assert.equal(networkOf(g).opportunities.find(x=>x.id===o.id).status,"In progress");
 g=tick(g,1);
 assert.equal(networkOf(g).opportunities.find(x=>x.id===o.id).status,"Completed");
 const settlements=g.transactions.filter(t=>t.kind==="Contract settlement"&&t.description===o.title);
 assert.equal(settlements.length,1);assert.equal(settlements[0].cashDelta,o.invoiceCents);
 g=tick(g,10);assert.equal(g.transactions.filter(t=>t.kind==="Contract settlement"&&t.description===o.title).length,1);
 ledger(g);assert.ok(loadGame(JSON.stringify(g)));
});
test("Contract settlement respects company ownership at delivery",()=>{
 let g=newGame(),o=opp(g,"Contract");
 g=act(g,{type:"opportunity",id:o.id,accept:true});
 g=act(g,{type:"offer",id:g.offers[0].id,accept:true});
 g=tick(g,o.durationHours);
 assert.equal(g.transactions.find(t=>t.kind==="Contract settlement").cashDelta,Math.round(o.invoiceCents*g.ownershipBps/10000));
 ledger(g);
});
test("Private allocation purchases actual shares with correct cost basis",()=>{
 let g=newGame(),o=opp(g,"Allocation"),cash=g.cashCents;
 g=act(g,{type:"opportunity",id:o.id,accept:true});
 assert.equal(g.cashCents,cash-o.requiredCents);
 assert.equal(g.positions[o.ticker],o.quantity);
 assert.equal(portfolioBreakdown(g).positions[o.ticker].costCents,o.requiredCents);
 assert.equal(networkOf(g).opportunities.find(x=>x.id===o.id).status,"Completed");
 assert.equal(act(g,{type:"opportunity",id:o.id,accept:true}).transactions.length,g.transactions.length);
 ledger(g);
});
test("Invalid opportunity funding is rejected, decline preserves cash and expiration locks the listing",()=>{
 let g=newGame(),o=opp(g,"Contract");
 const broke={...g,cashCents:0};
 assert.ok(opportunityIssue(broke,o));assert.equal(act(broke,{type:"opportunity",id:o.id,accept:true}).transactions.length,broke.transactions.length);
 const declined=act(g,{type:"opportunity",id:o.id,accept:false});
 assert.equal(declined.cashCents,g.cashCents);
 assert.equal(networkOf(declined).opportunities.find(x=>x.id===o.id).status,"Declined");
 const allocation=opp(g,"Allocation");
 g=tick(g,allocation.expiresHour);
 assert.equal(networkOf(g).opportunities.find(x=>x.id===allocation.id).status,"Expired");
 assert.equal(act(g,{type:"opportunity",id:allocation.id,accept:true}).cashCents,g.cashCents);
});
test("Partnership increases actual operating efficiency after implementation",()=>{
 let g=tick(newGame(),12),o=opp(g,"Partnership");assert.ok(o);
 const before=g.world.efficiencyBps;
 g=act(g,{type:"opportunity",id:o.id,accept:true});
 g=tick(g,o.durationHours);
 assert.equal(networkOf(g).opportunities.find(x=>x.id===o.id).status,"Completed");
 assert.equal(g.world.efficiencyBps,before+o.efficiencyBps);
 ledger(g);
});
test("An accepted acquisition adds a subsidiary and consolidated company value",()=>{
 let g=tick(newGame(),24),o=opp(g,"Acquisition");assert.ok(o);
 const cash=g.cashCents,val=g.valuationCents;
 g=act(g,{type:"opportunity",id:o.id,accept:true});
 assert.equal(g.cashCents,cash-o.requiredCents);
 assert.equal(g.valuationCents,val+o.requiredCents);
 assert.ok(financeOf(g).subsidiaries.some(s=>s.id==="opportunity-"+o.id&&s.valueCents===o.requiredCents));
 assert.equal(networkOf(g).opportunities.find(x=>x.id===o.id).status,"Completed");
 assert.ok(loadGame(JSON.stringify(g)));ledger(g);
});
test("An unaccepted acquisition can be taken by a competing fictional member",()=>{
 let g=tick(newGame(),24),o=opp(g,"Acquisition");assert.ok(o);
 g=tick(g,12);
 const taken=networkOf(g).opportunities.find(x=>x.id===o.id);
 assert.equal(taken.status,"Taken");assert.ok(taken.claimedBy);
 const r=g.world.rivals.find(x=>x.name===taken.claimedBy),a=networkOf(g).accounts.find(x=>x.rivalId===r.id);
 assert.ok(a.acquisitions.includes(o.title));
 assert.ok(networkOf(g).activities.some(e=>e.rivalId===r.id&&e.kind==="Acquisition"));
 assert.ok(g.world.messages.some(m=>m.opportunityId===o.id&&m.rivalId===r.id));
 assert.equal(act(g,{type:"opportunity",id:o.id,accept:true}).cashCents,g.cashCents);
 ledger(g);
});
test("Competitor trading updates real holdings and prices without using the user's account",()=>{
 const initial=newGame(),g=tick(initial,6),n=networkOf(g);
 assert.notDeepEqual(n.accounts.map(a=>a.positions),networkOf(initial).accounts.map(a=>a.positions));
 assert.ok(n.activities.some(a=>a.kind==="Stock purchase"||a.kind==="Stock sale"));
 for(const r of g.world.rivals){
   const a=n.accounts.find(x=>x.rivalId===r.id);
   assert.ok(a.cashCents>=0);assert.ok(Object.values(a.positions).every(q=>q>=0));
   assert.equal(r.portfolioCents,Object.entries(a.positions).reduce((sum,[t,q])=>sum+priceOf(g,t)*q,0));
   assert.ok(Number.isFinite(memberPerformance(g,r.id).growthBps));
 }
 assert.deepEqual(g.positions,initial.positions);ledger(g);
});
test("Rival equity purchase and repurchase debit and credit that member's account",()=>{
 let g=newGame();const o={...g.offers[0],name:"Meridian Capital"};
 g={...g,offers:[o,...g.offers.slice(1)]};
 const cash=networkOf(g).accounts.find(a=>a.rivalId==="meridian").cashCents;
 g=act(g,{type:"offer",id:o.id,accept:true});
 assert.equal(networkOf(g).accounts.find(a=>a.rivalId==="meridian").cashCents,cash-o.amountCents);
 const before=g.cashCents;
 g=act(g,{type:"buyback",name:"Meridian Capital",share:1});
 assert.equal(networkOf(g).accounts.find(a=>a.rivalId==="meridian").cashCents,cash-o.amountCents+before-g.cashCents);
 ledger(g);
});
test("Sector-wide developments are structured, linked to existing tickers and saved",()=>{
 const g=tick(newGame(),24),events=networkOf(g).events;
 assert.ok(events.some(e=>e.category==="Market"&&e.tickers.length>=2));
 const e=events.find(e=>e.category==="Market"&&e.tickers.length>=2);
 assert.ok(e.tickers.every(t=>priceOf(g,t)>0));
 assert.ok(g.world.messages.some(m=>m.subject===e.title&&m.ticker===e.tickers[0]));
 assert.ok(loadGame(JSON.stringify(g)));
});
test("Opportunity frequency is configurable without resetting records",()=>{
 const initial=newGame(),low=act(initial,{type:"network-frequency",channel:"opportunities",value:"Low"});
 assert.equal(low.cashCents,initial.cashCents);assert.deepEqual(low.transactions,initial.transactions);
 assert.equal(networkOf(low).frequency.opportunities,"Low");
 assert.ok(networkOf(tick(initial,12)).opportunities.length>networkOf(tick(low,12)).opportunities.length);
 assert.ok(loadGame(JSON.stringify(low)));
});
test("Notification preference hides unread count but retains messages and actions",()=>{
 let g=newGame(),before=visibleUnread(g),n=g.world.messages.length;
 g=act(g,{type:"notification-category",category:"Opportunities",enabled:false});
 assert.ok(visibleUnread(g)<before);assert.equal(g.world.messages.length,n);
 assert.equal(pendingOpportunities(g).length,2);
 g=act(g,{type:"notification-category",category:"Opportunities",enabled:true});
 assert.equal(visibleUnread(g),before);
 const restored=loadGame(JSON.stringify(g));assert.ok(restored);assert.equal(visibleUnread(restored),before);
});
test("Fictional review exposure derives from ledger activity, not real network identity",()=>{
 let g=newGame();assert.equal(exposureRating(g),"LOW");
 const q=Math.floor(g.cashCents/priceOf(g,"NSAI"));
 g=act(g,{type:"trade",ticker:"NSAI",quantity:q,buy:true});
 assert.equal(exposureRating(g),"ELEVATED");
 g=act(g,{type:"trade",ticker:"NSAI",quantity:q,buy:false});
 assert.ok(["HIGH","CRITICAL"].includes(exposureRating(g)));ledger(g);
});
test("Legacy world migrates without altering user account, original offers or financial history",()=>{
 const g=newGame();const {network,...oldWorld}=g.world;
 const messages=oldWorld.messages.filter(m=>!m.opportunityId).map((m,i)=>({...m,id:"MSG-"+(i+1)}));
 const old={...g,world:{...oldWorld,messages,nextMessageId:messages.length+1}};
 const loaded=loadGame(JSON.stringify(old));assert.ok(loaded);
 assert.equal(loaded.cashCents,g.cashCents);assert.equal(loaded.debtCents,g.debtCents);assert.deepEqual(loaded.transactions,g.transactions);
 assert.deepEqual(loaded.offers,g.offers);assert.equal(networkOf(loaded).accounts.length,5);
 assert.equal(pendingOpportunities(loaded).length,2);assert.ok(loadGame(JSON.stringify(loaded)));
});
test("Malformed network state and broken opportunity links are rejected",()=>{
 const g=newGame(),n=networkOf(g);
 const bad={...g,world:{...g.world,network:{...n,accounts:[{...n.accounts[0],cashCents:-1},...n.accounts.slice(1)]}}};
 assert.equal(loadGame(JSON.stringify(bad)),null);
 const corrupted={...g,world:{...g.world,network:{...n,opportunities:[{...n.opportunities[0],requiredCents:-1},...n.opportunities.slice(1)]}}};
 assert.equal(loadGame(JSON.stringify(corrupted)),null);
});
test("Long active simulation reconciles cash and debt, keeps unique event IDs and round-trips",()=>{
 const g=tick(newGame("Normal"),240),n=networkOf(g);
 ledger(g);
 assert.equal(new Set(n.events.map(e=>e.id)).size,n.events.length);
 assert.equal(new Set(n.activities.map(e=>e.id)).size,n.activities.length);
 assert.equal(new Set(n.opportunities.map(e=>e.id)).size,n.opportunities.length);
 assert.ok(n.opportunities.every(o=>o.status!=="Open"||o.expiresHour>g.hour));
 assert.deepEqual(loadGame(JSON.stringify(g)),{...g,feedback:""});
 assert.ok(Number.isFinite(memberPerformance(g,"you").performanceBps));
});
test("Rivals expand independently even if the member accepts every available acquisition",()=>{
 const g=tick(newGame(),48);
 assert.ok(networkOf(g).activities.some(a=>a.kind==="Business expansion"));
 assert.ok(networkOf(g).events.some(e=>e.category==="Members"&&e.title.includes("expands operations")));
 assert.ok(loadGame(JSON.stringify(g)));ledger(g);
});
test("Rival portfolio values follow each market tick, not hardcoded estimates",()=>{
 const initial=newGame(),g=act(initial,{type:"tick"});
 for(const r of g.world.rivals){
   const a=networkOf(g).accounts.find(x=>x.rivalId===r.id);
   assert.equal(r.portfolioCents,Object.entries(a.positions).reduce((sum,[t,q])=>sum+priceOf(g,t)*q,0));
 }
});
