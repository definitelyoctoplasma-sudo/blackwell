import type { Action, GameState } from "../game/engine";

const object=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==="object"&&!Array.isArray(x);
const one=(v:unknown,values:readonly string[])=>typeof v==="string"&&values.includes(v);
const int=(v:unknown,min:number,max:number)=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const str=(v:unknown)=>typeof v==="string"&&v.length>0&&v.length<=160;
const bool=(v:unknown)=>typeof v==="boolean";
const MAX=100_000_000_000_000;

// Only allow explicit commands. The server never accepts a client-computed balance.
export function validAction(x:unknown):x is Action{
  if(!object(x))return false;
  switch(x.type){
    case "tick":case "debt-restructure":case "debt-recovery":return true;
    case "simulation-mode":return one(x.value,["Showcase","Survival","Custom"]);
    case "simulation-speed":return one(x.value,["Slow","Normal","Fast"]);
    case "difficulty":return one(x.value,["Easy","Normal","Hard","Extreme"]);
    case "market-profile":return one(x.value,["Steady","Standard","Dynamic"]);
    case "custom-setting":return one(x.field,["marketFavorability","marketVolatility","businessGrowth","negativeEvents","competitorDifficulty","exposureSensitivity"])&&int(x.value,x.field==="exposureSensitivity"?25:0,x.field==="exposureSensitivity"?200:100);
    case "opening-terms":{
      const o=x.value;
      return object(o)&&int(o.cashCents,0,100_000_000_000)&&int(o.debtCents,0,100_000_000_000)&&int(o.valuationCents,100_000,100_000_000_000)&&int(o.ownershipPercent,1,100);
    }
    case "campaign-target":return int(x.cents,100_000,MAX);
    case "simulation-option":return one(x.field,["allowBorrowing","paused","reduceMotion","showObjectives"])&&bool(x.value);
    case "opportunity":case "offer":case "proposal":return str(x.id)&&bool(x.accept);
    case "network-frequency":return one(x.channel,["opportunities","events"])&&one(x.value,["Low","Normal","High"]);
    case "notification-category":return one(x.category,["Corporate","Market","Members","Compliance","System","Investors","Opportunities"])&&bool(x.enabled);
    case "convert":return one(x.code,["XCR","ECR","GLD"])&&int(x.units,1,MAX)&&bool(x.buy);
    case "subsidiary-buy":case "subsidiary-sell":case "subsidiary-toggle":case "read-message":return str(x.id);
    case "watch":return str(x.ticker);
    case "trade":return str(x.ticker)&&int(x.quantity,1,100_000)&&bool(x.buy);
    case "borrow":case "repay":return int(x.cents,1,MAX);
    case "buyback":return str(x.name)&&int(x.share,1,100);
    case "counter":return str(x.id)&&int(x.share,1,25)&&int(x.cents,1,MAX);
    default:return false;
  }
}

export function validLedger(g:GameState):boolean{
  if(!Array.isArray(g.transactions)||!g.transactions.length)return false;
  let cash=0,debt=0,hour=0;
  for(let i=0;i<g.transactions.length;i++){
    const t=g.transactions[i];cash+=t.cashDelta;debt+=t.debtDelta;
    if(t.id!==i+1||t.hour<hour||t.hour>g.hour||!int(cash,0,MAX)||!int(debt,0,MAX)||t.balance!==cash)return false;
    hour=t.hour;
  }
  return cash===g.cashCents&&debt===g.debtCents&&g.nextId===g.transactions.length+1;
}
export function validRequestId(x:unknown):x is string{
  return typeof x==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
}
