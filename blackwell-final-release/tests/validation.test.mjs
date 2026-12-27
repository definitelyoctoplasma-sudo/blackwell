import {test} from "node:test";
import assert from "node:assert/strict";
import {validAction,validLedger,validRequestId} from "../lib/validation.ts";
import {newGame,applyAction} from "../game/engine.ts";
test("Server accepts typed commands but rejects malformed and unknown financial mutations",()=>{
  assert.ok(validAction({type:"trade",ticker:"MFD",quantity:2,buy:true}));
  assert.ok(validAction({type:"tick"}));
  for(const x of [null,[],{type:"set-balance",amount:10000},{type:"trade",ticker:"MFD",quantity:-5,buy:true},{type:"trade",ticker:"MFD",quantity:1.5,buy:true},{type:"trade",ticker:"MFD",quantity:1,buy:"false"},{type:"borrow",cents:Infinity},{type:"counter",id:"A",share:26,cents:1},{type:"simulation-option",field:"paused",value:"yes"}])assert.equal(validAction(x),false);
});
test("Ledger validation checks cash/debt, sequential IDs, and running balances",()=>{
  let g=newGame();
  for(let i=0;i<80;i++)g=applyAction(g,{type:"tick"});
  assert.ok(validLedger(g));
  assert.ok(validLedger(applyAction(g,{type:"trade",ticker:"MFD",quantity:2,buy:true})));
  assert.equal(validLedger({...g,cashCents:g.cashCents+1}),false);
  assert.equal(validLedger({...g,debtCents:g.debtCents+1}),false);
  const transactions=g.transactions.map(t=>({...t}));
  transactions[0].balance+=1;assert.equal(validLedger({...g,transactions}),false);
  assert.equal(validRequestId("not-a-uuid"),false);
  assert.ok(validRequestId("abababab-1234-4321-aaaa-abcdefabcdef"));
});
