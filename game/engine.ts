// All money uses integer cents. Ownership uses basis points (10000 = 100%).
export const companies = [
  { ticker: "NSAI", name: "Northstar AI", priceCents: 18420, volatility: 1.3, industry: "Artificial intelligence", description: "Growth-oriented cloud and research software", drift: 1.3, outstandingShares: 20000000 },
  { ticker: "VNT", name: "Vanta Energy", priceCents: 9264, volatility: 0.8, industry: "Energy", description: "Energy distribution with cyclical demand", drift: 0.75, outstandingShares: 16000000 },
  { ticker: "CRWN", name: "Crown Media", priceCents: 6108, volatility: 0.9, industry: "Media", description: "Subscription and content licensing", drift: 0.9, outstandingShares: 9000000 },
  { ticker: "ORBT", name: "Orbital Systems", priceCents: 23790, volatility: 1.6, industry: "Aerospace", description: "Speculative satellite and aerospace systems", drift: 1.45, outstandingShares: 11000000 },
  { ticker: "MRG", name: "Mirage Luxury", priceCents: 4532, volatility: 0.7, industry: "Consumer goods", description: "Luxury retail and consumer brands", drift: 0.85, outstandingShares: 8000000 },
  { ticker: "BWH", name: "Blackwell Holdings", priceCents: 51000, volatility: 0.5, industry: "Diversified", description: "Established diversified commercial holding", drift: 0.65, outstandingShares: 27000000 },
  { ticker: "MRW", name: "Morrow Logistics", priceCents: 12465, volatility: 0.5, industry: "Logistics", description: "Stable transport and warehousing contracts", drift: 0.7, outstandingShares: 12000000 },
  { ticker: "HLX", name: "Helix Biosystems", priceCents: 7842, volatility: 1.5, industry: "Biotechnology", description: "Research-led biotechnology with uneven development cycles", drift: 1.15, outstandingShares: 10000000 },
  { ticker: "RDL", name: "Redline Studios", priceCents: 3681, volatility: 1.2, industry: "Entertainment", description: "Independent entertainment production", drift: 0.95, outstandingShares: 5000000 },
  { ticker: "OBS", name: "Obsidian Technologies", priceCents: 31270, volatility: 1.1, industry: "Technology", description: "Enterprise hardware and software", drift: 1.15, outstandingShares: 24000000 },
  { ticker: "IVR", name: "Ivory Industries", priceCents: 14620, volatility: 0.6, industry: "Industrial", description: "Manufacturing and infrastructure", drift: 0.65, outstandingShares: 14000000 },
  { ticker: "PHM", name: "Phantom Communications", priceCents: 8491, volatility: 0.8, industry: "Telecommunications", description: "Communications infrastructure", drift: 0.8, outstandingShares: 17000000 },
  { ticker: "APX", name: "Apex Dynamics", priceCents: 16330, volatility: 1.2, industry: "Technology", description: "Growth-focused industrial automation", drift: 1.35, outstandingShares: 19000000 },
  { ticker: "VGE", name: "Vantage Aerospace", priceCents: 28245, volatility: 0.65, industry: "Aerospace", description: "Established aviation supplier", drift: 0.75, outstandingShares: 15000000 },
  { ticker: "NVA", name: "Nova Systems", priceCents: 11990, volatility: 1.55, industry: "Artificial intelligence", description: "Early-stage enterprise AI products", drift: 1.4, outstandingShares: 21000000 },
  { ticker: "MFD", name: "Meridian Financial", priceCents: 20755, volatility: 0.5, industry: "Finance", description: "Established business lending and accounting", drift: 0.6, outstandingShares: 23000000 },
];
export const SAVE_KEY = "blackwell-business-save";
export const GOAL_CENTS = 10_000_000_000_000;
const PRIOR_GOAL_CENTS=10_000_000_000;
const PRINCIPAL_CENTS=10_000_000_000;
const MAX_MONEY = 100_000_000_000_000;
const MAX_PRICE = 100_000_000;
const MAX_SHARES = 100_000;
const HISTORY = 60;
const STEPS_PER_HOUR = 5;
export type Difficulty = "Easy" | "Normal" | "Hard" | "Extreme";
export const difficulties: Difficulty[] = ["Easy", "Normal", "Hard", "Extreme"];
const config = {
  Easy: { drift: .00085, volatility: .004, growth: .002, revenue: .004, expenses: .001, rate: .04, premium: 1.25 },
  Normal: { drift: .00018, volatility: .007, growth: .0005, revenue: .0025, expenses: .0014, rate: .08, premium: 1.05 },
  Hard: { drift: -.00008, volatility: .011, growth: .00012, revenue: .0018, expenses: .0016, rate: .14, premium: .93 },
  Extreme: { drift: -.00030, volatility: .016, growth: -.00020, revenue: .0015, expenses: .0018, rate: .20, premium: .83 },
};
export const simulationModes = ["Showcase","Survival","Custom"] as const;
export type SimulationMode = typeof simulationModes[number];
export const simulationSpeeds = ["Slow","Normal","Fast"] as const;
export type SimulationSpeed = typeof simulationSpeeds[number];
export const stepMs:Record<SimulationSpeed,number>={Slow:4000,Normal:2000,Fast:1000};
export type OpeningTerms={cashCents:number;debtCents:number;valuationCents:number;ownershipPercent:number};
export type CampaignCompletion={targetCents:number;netWorthCents:number;hour:number;mode:SimulationMode;difficulty:Difficulty};
export type SimulationSettings={
  mode:SimulationMode;marketFavorability:number;marketVolatility:number;businessGrowth:number;
  negativeEvents:number;competitorDifficulty:number;exposureSensitivity:number;
  allowBorrowing:boolean;speed:SimulationSpeed;paused:boolean;reduceMotion:boolean;showObjectives:boolean;
  opening:OpeningTerms;targetCents:number;targetRevision?:1;completions:CampaignCompletion[];
};
const openingDefaults:Record<Difficulty,OpeningTerms>={
  Easy:{cashCents:2_500_000,debtCents:15_000_000,valuationCents:10_000_000,ownershipPercent:100},
  Normal:{cashCents:1_750_000,debtCents:17_500_000,valuationCents:10_000_000,ownershipPercent:100},
  Hard:{cashCents:1_000_000,debtCents:20_000_000,valuationCents:10_000_000,ownershipPercent:100},
  Extreme:{cashCents:500_000,debtCents:25_000_000,valuationCents:10_000_000,ownershipPercent:100},
};
const presetNumbers:Record<Difficulty,Pick<SimulationSettings,"marketFavorability"|"marketVolatility"|"businessGrowth"|"negativeEvents"|"competitorDifficulty">>={
  Easy:{marketFavorability:75,marketVolatility:40,businessGrowth:80,negativeEvents:24,competitorDifficulty:20},
  Normal:{marketFavorability:55,marketVolatility:60,businessGrowth:50,negativeEvents:45,competitorDifficulty:50},
  Hard:{marketFavorability:40,marketVolatility:80,businessGrowth:30,negativeEvents:62,competitorDifficulty:80},
  Extreme:{marketFavorability:30,marketVolatility:100,businessGrowth:15,negativeEvents:75,competitorDifficulty:100},
};
function presetSettings(mode:SimulationMode,difficulty:Difficulty):SimulationSettings{
  const d=mode==="Showcase"?"Easy":difficulty;
  return {mode,...presetNumbers[d],exposureSensitivity:100,allowBorrowing:mode!=="Showcase",
    speed:"Normal",paused:false,reduceMotion:false,showObjectives:true,opening:{...openingDefaults[d]},targetCents:GOAL_CENTS,targetRevision:1,completions:[]};
}
export function simulationOf(g:GameState):SimulationSettings{
  // Preserve the preexisting credit access and opening terms for legacy accounts.
  return g.simulation??{...presetSettings(g.difficulty==="Easy"?"Showcase":"Survival",g.difficulty),allowBorrowing:true};
}
export const customFields=["marketFavorability","marketVolatility","businessGrowth","negativeEvents","competitorDifficulty","exposureSensitivity"] as const;
export type CustomField=typeof customFields[number];
function validOpening(o:OpeningTerms):boolean{
  const int=(n:unknown,min:number,max:number)=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=min&&n<=max;
  return !!o&&int(o.cashCents,0,100_000_000_000)&&int(o.debtCents,0,100_000_000_000)
    &&int(o.valuationCents,100_000,100_000_000_000)&&int(o.ownershipPercent,1,100);
}
function validTarget(n:unknown):n is number{
  return typeof n==="number"&&Number.isSafeInteger(n)&&n>=100_000&&n<=MAX_MONEY;
}
function validSettings(v:SimulationSettings,hour:number):boolean{
  return !!v&&simulationModes.includes(v.mode)&&simulationSpeeds.includes(v.speed)
    &&customFields.every(k=>Number.isSafeInteger(v[k])&&v[k]>=(k==="exposureSensitivity"?25:0)&&v[k]<=(k==="exposureSensitivity"?200:100))
    &&["allowBorrowing","paused","reduceMotion","showObjectives"].every(k=>typeof v[k as keyof SimulationSettings]==="boolean")
    &&validOpening(v.opening)&&validTarget(v.targetCents)&&(v.targetRevision===undefined||v.targetRevision===1)&&Array.isArray(v.completions)&&v.completions.every(c=>!!c&&validTarget(c.targetCents)
      &&Number.isSafeInteger(c.netWorthCents)&&c.netWorthCents>=c.targetCents&&Number.isSafeInteger(c.hour)&&c.hour>=0&&c.hour<=hour
      &&simulationModes.includes(c.mode)&&difficulties.includes(c.difficulty))
    &&new Set(v.completions.map(c=>c.targetCents)).size===v.completions.length;
}
function interpolate(n:number,points:readonly (readonly [number,number])[]){
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i],[prevX,prevY]=points[i-1];
    if(n<=x)return prevY+(y-prevY)*clamp((n-prevX)/(x-prevX),0,1);
  }
  return points[points.length-1][1];
}
function effectiveConfig(g:GameState){
  const c=config[g.difficulty],s=simulationOf(g);
  if(s.mode!=="Custom")return c;
  // Each custom control overrides its matching preset parameter absolutely.
  // Base difficulty still determines interest, operating expense and deal terms.
  return {...c,
    drift:interpolate(s.marketFavorability,[[0,-.0013],[30,-.00030],[40,-.00008],[55,.00018],[75,.00085],[100,.0017]]),
    volatility:interpolate(s.marketVolatility,[[0,.0003],[40,.004],[60,.007],[80,.011],[100,.016]]),
    growth:interpolate(s.businessGrowth,[[0,-.0006],[15,-.00020],[30,.00012],[50,.0005],[80,.002],[100,.0035]]),
    revenue:interpolate(s.businessGrowth,[[0,.001],[15,.0015],[30,.0018],[50,.0025],[80,.004],[100,.006]])};
}
function worldFavor(g:GameState){return 1-simulationOf(g).negativeEvents/100;}
function rivalGrowth(g:GameState){
  const n=simulationOf(g).competitorDifficulty;
  return n<=20?.0005*n/20:n<=50?.0005+(n-20)*.0015/30:n<=80?.002+(n-50)*.002/30:.004+(n-80)*.002/20;
}
export type Offer = {
  id: string; name: string; initials: string; share: number; amountCents: number;
  success: number; createdHour: number; expiresHour: number; message: string;
  status: "Pending" | "Accepted" | "Declined" | "Expired";
};
export type Transaction = {
  id: number; hour: number; kind: string; description: string;
  cashDelta: number; debtDelta: number; balance: number;
};
// Fixed-rate, invented accounting units; never real currencies or crypto assets.
export const currencyCatalog = [
  { code: "XCR", name: "Network accounting unit", rateCents: 125 },
  { code: "ECR", name: "Regional accounting unit", rateCents: 250 },
  { code: "GLD", name: "Reserve accounting unit", rateCents: 5000 },
] as const;
export type CurrencyCode = typeof currencyCatalog[number]["code"];
export const subsidiaryCatalog = [
  { id:"dispatch", name:"Dispatch Logistics", industry:"Logistics", costCents:500_000, revenueCents:4600, expenseCents:1800 },
  { id:"vector", name:"Vector Systems", industry:"Technology", costCents:1_200_000, revenueCents:9900, expenseCents:3800 },
  { id:"harbor", name:"Harbor Services", industry:"Business services", costCents:1_800_000, revenueCents:14500, expenseCents:5300 },
] as const;
export type Subsidiary = { id:string; name:string; industry:string; valueCents:number; revenueCents:number; expenseCents:number; active:boolean; acquiredHour:number };
export type FinanceExtension = { balances:Record<CurrencyCode,number>; subsidiaries:Subsidiary[]; restructuredHour:number|null; recoveryHour:number|null };
function defaultFinance():FinanceExtension {
  return {balances:{XCR:0,ECR:0,GLD:0},subsidiaries:[],restructuredHour:null,recoveryHour:null};
}
export function financeOf(g:GameState):FinanceExtension { return g.finance??defaultFinance(); }
export type GameState = {
  finance?:FinanceExtension;
  simulation?:SimulationSettings; openingOwnershipBps?:number;
  watchlist?: string[]; marketProfile?: "Steady" | "Standard" | "Dynamic"; schema: 3; world: WorldState; records: RecordsState; cashCents: number; debtCents: number; valuationCents: number;
  ownershipBps: number; positions: Record<string, number>;
  priceHistory: Record<string, number[]>; cashHistory: number[];
  difficulty: Difficulty; hour: number; step: number; rng: number;
  offers: Offer[]; transactions: Transaction[]; nextId: number;
  revenueCents: number; expenseCents: number; feedback: string; feedbackId: number;
};
export type Action =
  | { type: "tick" }
  | { type:"simulation-mode"; value:SimulationMode }
  | { type:"custom-setting"; field:CustomField; value:number }
  | { type:"opening-terms"; value:OpeningTerms }
  | { type:"campaign-target"; cents:number }
  | { type:"simulation-speed"; value:SimulationSpeed }
  | { type:"simulation-option"; field:"allowBorrowing"|"paused"|"reduceMotion"|"showObjectives"; value:boolean }
  | { type:"opportunity"; id:string; accept:boolean }
  | { type:"network-frequency"; channel:"opportunities"|"events"; value:Frequency }
  | { type:"notification-category"; category:MessageCategory; enabled:boolean }
  | { type:"convert"; code:CurrencyCode; units:number; buy:boolean }
  | { type:"subsidiary-buy"; id:string }
  | { type:"subsidiary-sell"; id:string }
  | { type:"subsidiary-toggle"; id:string }
  | { type:"debt-restructure" }
  | { type:"debt-recovery" }
  | { type: "watch"; ticker: string }
  | { type: "market-profile"; value: "Steady" | "Standard" | "Dynamic" }
  | { type: "borrow"; cents: number }
  | { type: "buyback"; name: string; share: number }
  | { type: "trade"; ticker: string; quantity: number; buy: boolean }
  | { type: "offer"; id: string; accept: boolean }
  | { type: "repay"; cents: number }
  | { type: "difficulty"; value: Difficulty }
  | { type: "proposal"; id: string; accept: boolean }
  | { type: "read-message"; id: string }
  | { type: "counter"; id: string; share: number; cents: number };

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}
function append(values: number[], value: number) {
  return [...values.slice(-(HISTORY - 1)), value];
}
function feedback(g: GameState, message: string): GameState {
  return { ...g, feedback: message, feedbackId: g.feedbackId + 1 };
}
function record(g: GameState, kind: string, description: string,
  cashDelta = 0, debtDelta = 0): GameState {
  return {
    ...g, cashCents: g.cashCents + cashDelta, debtCents: g.debtCents + debtDelta,
    cashHistory: append(g.cashHistory, g.cashCents + cashDelta),
    nextId: g.nextId + 1,
    transactions: [...g.transactions, {
      id: g.nextId, hour: g.hour, kind, description, cashDelta, debtDelta,
      balance: g.cashCents + cashDelta,
    }],
  };
}
const counterparties = [
  { name: "Morrow Logistics", initials: "ML", success: 78, share: 4 },
  { name: "Helix Biosystems", initials: "HB", success: 64, share: 7 },
  { name: "Redline Studios", initials: "RS", success: 91, share: 2 },
  { name: "Meridian Capital", initials: "MC", success: 82, share: 5 },
  { name: "Northstar Partners", initials: "NP", success: 70, share: 3 },
  { name: "Vortex Holdings", initials: "VH", success: 68, share: 6 },
  { name: "Sterling Group", initials: "SG", success: 88, share: 3 },
  { name: "Apex Ventures", initials: "AV", success: 74, share: 4 },
];
function makeOffer(g: GameState, index: number, factor: number): Offer {
  const c = counterparties[index % counterparties.length];
  return { ...c, id: "OF-" + g.hour + "-" + index,
    amountCents: Math.max(1, Math.round(g.valuationCents / 100 * c.share * factor * (.85 + g.world.reputation * .003))),
    createdHour: g.hour, expiresHour: g.hour + 72,
    status: "Pending",
    message: "Our investment committee has authorized a minority equity purchase. The proposed terms are attached below.",
  };
}
export function newGame(difficulty: Difficulty = "Easy", terms?:SimulationSettings): GameState {
  const sim=terms?{...terms,opening:{...terms.opening},paused:false,completions:[]}:{...presetSettings(difficulty==="Easy"?"Showcase":"Survival",difficulty),allowBorrowing:true};
  const o=sim.opening;
  const g: GameState = {
    schema:3,simulation:sim,openingOwnershipBps:o.ownershipPercent*100,finance:defaultFinance(),world:createWorld(0,o.valuationCents,"MEMBER"),records:blankRecords(0),
    cashCents:o.cashCents,debtCents:o.debtCents,valuationCents:o.valuationCents,ownershipBps:o.ownershipPercent*100,
    positions: {}, priceHistory: Object.fromEntries(companies.map(c => [c.ticker, [c.priceCents, c.priceCents]])),
    cashHistory:[o.cashCents,o.cashCents], difficulty, hour:0, step:0, rng:345891234,
    offers: [], transactions: [{
      id: 1, hour: 0, kind: "Opening", description: "Opening capital and outstanding startup loan",
      cashDelta:o.cashCents,debtDelta:o.debtCents,balance:o.cashCents,
    }], nextId: 2, revenueCents: 0, expenseCents: 0, feedback: "", feedbackId: 0,
  };
  // A small Survival opening position is purchased out of opening cash, never gifted.
  const price=priceOf(g,"MFD"),quantity=sim.mode==="Survival"?Math.min(5,Math.floor(o.cashCents/price/10)):0;
  const seeded=quantity?record({...g,positions:{MFD:quantity}},"Buy",quantity+" shares of MFD",-quantity*price):g;
  return initializeNetwork({...seeded,records:createRecords(seeded),offers:[0,1,2].map(i=>makeOffer(seeded,i,config[difficulty].premium*(.9+i*.12)))});
}
export function restartCompany(g:GameState):GameState{
  const fresh=newGame(g.difficulty,simulationOf(g));
  const old=networkOf(g),n=networkOf(fresh);
  return withNetwork({...fresh,marketProfile:g.marketProfile??"Standard"},{...n,frequency:{...old.frequency},notifications:{...old.notifications}});
}
export function loanCapacity(g:GameState) { return !simulationOf(g).allowBorrowing?0:Math.max(0,Math.min(MAX_MONEY-g.cashCents,MAX_MONEY-g.debtCents,Math.round(g.valuationCents*2)-g.debtCents)); }
export function buybackCost(g:GameState,share:number) { return Math.max(1,Math.round(g.valuationCents*share/100*1.1)); }
export function investorHoldings(g:GameState) {
  const held=new Map<string,number>();
  if(g.openingOwnershipBps!==undefined&&g.openingOwnershipBps<10000)held.set("Founding co-investors",10000-g.openingOwnershipBps);
  for(const o of g.offers) if(o.status==="Accepted") held.set(o.name,(held.get(o.name)??0)+o.share*100);
  for(const t of g.transactions) if(t.kind==="Equity buyback") {try {const x=JSON.parse(t.description);held.set(x.name,(held.get(x.name)??0)-x.share*100);}catch{}}
  return [...held].filter(([,bps])=>bps>0).map(([name,bps])=>({name,bps}));
}
export function priceOf(g: GameState, ticker: string) {
  const h = g.priceHistory[ticker];
  return h ? h[h.length - 1] : 0;
}
export function totals(g: GameState) {
  const portfolioCents = companies.reduce((sum, c) => sum + priceOf(g, c.ticker) * (g.positions[c.ticker] || 0), 0);
  const equityCents = Math.round(g.valuationCents / 10_000 * g.ownershipBps);
  const currencyCents=currencyCatalog.reduce((sum,c)=>sum+financeOf(g).balances[c.code]*c.rateCents,0);
  const assetsCents = g.cashCents + portfolioCents + equityCents + currencyCents;
  return { portfolioCents, equityCents, currencyCents, assetsCents, netWorthCents: assetsCents - g.debtCents };
}
export function memberLevel(g: GameState) {
  const net = totals(g).netWorthCents;
  if (net >= PRINCIPAL_CENTS && g.debtCents === 0 && g.ownershipBps > 0) return "PRINCIPAL";
  if (net >= 1_000_000_000) return "DIRECTOR";
  if (net >= 100_000_000) return "EXECUTIVE";
  if (net >= 0 && g.debtCents === 0) return "ESTABLISHED";
  return "MEMBER";
}
export function gameTime(hour: number) {
  return "Day " + (Math.floor(hour / 24) + 1) + " · " + String(hour % 24).padStart(2, "0") + ":00";
}
function advance(g: GameState): GameState {
  const c = effectiveConfig(g);
  let rng = g.rng;
  const random = () => {
    rng = (Math.imul(1664525, rng) + 1013904223) >>> 0;
    return rng / 4294967296;
  };
  const volatility = c.volatility * (g.marketProfile === "Steady" ? .5 : g.marketProfile === "Dynamic" ? 1.6 : 1);
  const shared = (random() - .5) * volatility;
  const priceHistory = Object.fromEntries(companies.map(company => {
    const sectorPhase = Math.sin((g.hour * 5 + g.step) / 47 + company.industry.length);
    const movement = c.drift * company.drift + shared * .35 + sectorPhase * volatility * .12 + (random() + random() - 1) * volatility * company.volatility;
    const price = clamp(Math.round(priceOf(g, company.ticker) * (1 + movement)), 1, MAX_PRICE);
    return [company.ticker, append(g.priceHistory[company.ticker], price)];
  }));
  let next: GameState = { ...g, priceHistory, rng, step: (g.step + 1) % STEPS_PER_HOUR };
  if (next.step !== 0) return markRivals(next);
  next.hour += 1;
  // Operating results accrue once per simulated hour, as the owner's share.
  const sub = subsidiaryTotals(g);
  const coreValue = Math.max(0,g.valuationCents-sub.valueCents);
  const revenue = Math.round((coreValue * c.revenue * (.7 + random() * .6) + sub.revenueCents) * g.ownershipBps / 10000);
  const expense = Math.round((coreValue * c.expenses * (1 - g.world.efficiencyBps / 10000) * (.8 + random() * .4) + sub.expenseCents) * g.ownershipBps / 10000);
  const interest = Math.round(g.debtCents * c.rate / 8760);
  const profit = revenue - expense;
  const cashDelta = clamp(profit, -g.cashCents, MAX_MONEY - g.cashCents);
  const shortfall = Math.max(0, -profit - g.cashCents);
  const debtDelta = Math.min(MAX_MONEY - g.debtCents, interest + shortfall);
  const valuationCents = clamp(Math.round(coreValue * (1 + c.growth + (random() - .5) * c.volatility))+sub.valueCents, 100_000+sub.valueCents, MAX_MONEY);
  next = record({
    ...next, rng, valuationCents,
    revenueCents: Math.min(MAX_MONEY, g.revenueCents + revenue),
    expenseCents: Math.min(MAX_MONEY, g.expenseCents + expense),
    offers: g.offers.map(o => o.status === "Pending" && o.expiresHour <= next.hour
      ? { ...o, status: "Expired" as const } : o),
  }, "Operations", "Hourly revenue, expenses and loan interest", cashDelta, debtDelta);
  if (next.hour % 24 === 0 && next.ownershipBps >= 200) {
    const index = Math.floor(random() * counterparties.length);
    const offer=makeOffer(next,index,c.premium*(.8+random()*.4));
    const rival=next.world.rivals.find(r=>r.name===offer.name);
    const available=rival?networkOf(next).accounts.find(a=>a.rivalId===rival.id)?.cashCents:undefined;
    if(available===undefined||available>=offer.amountCents){
      next={...next,rng,offers:[...next.offers,offer]};
      next=tell(next,{category:"Investors",sender:offer.name,subject:"New equity acquisition terms",body:"An equity offer for "+offer.share+"% at "+fmt(offer.amountCents)+" is available until "+gameTime(offer.expiresHour)+".",offerId:offer.id});
    }
    next.rng = rng;
  }
  next = advanceWorld(next, random);
  next = advanceNegotiations(next);
  next = advanceNetwork(next,g);
  return { ...next, rng };
}
function mutate(g: GameState, a: Action): GameState {
  switch (a.type) {
    case "tick": return simulationOf(g).paused?g:advance(g);
    case "simulation-mode": {
      if(!simulationModes.includes(a.value))return g;
      const old=simulationOf(g);if(old.mode===a.value)return g;
      const difficulty=a.value==="Showcase"?"Easy":a.value==="Survival"&&g.difficulty==="Easy"?"Normal":g.difficulty;
      if(a.value==="Custom")return feedback({...g,simulation:{...old,mode:"Custom"}},"Custom settings enabled. Existing terms retained.");
      const next=presetSettings(a.value,difficulty),n=networkOf(g);
      return feedback(withNetwork({...g,difficulty,marketProfile:"Standard",simulation:{...next,speed:old.speed,paused:old.paused,
        reduceMotion:old.reduceMotion,showObjectives:old.showObjectives,targetCents:old.targetCents,targetRevision:1,completions:old.completions}},
        {...n,frequency:{opportunities:difficulty==="Easy"?"High":difficulty==="Extreme"?"Low":"Normal",events:"Normal"}}),
        "Mode updated. Existing finances and records retained.");
    }
    case "custom-setting": {
      const old=simulationOf(g);
      if(old.mode!=="Custom"||!customFields.includes(a.field)||!Number.isSafeInteger(a.value)||
         a.value<(a.field==="exposureSensitivity"?25:0)||a.value>(a.field==="exposureSensitivity"?200:100))return g;
      return {...g,simulation:{...old,[a.field]:a.value}};
    }
    case "opening-terms": return simulationOf(g).mode==="Custom"&&validOpening(a.value)?
      feedback({...g,simulation:{...simulationOf(g),opening:{...a.value}}},"Opening terms saved for the next new company only."):g;
    case "campaign-target":return validTarget(a.cents)?feedback({...g,simulation:{...simulationOf(g),targetCents:a.cents,targetRevision:1}},"Campaign target updated."):g;
    case "simulation-speed":return simulationSpeeds.includes(a.value)?{...g,simulation:{...simulationOf(g),speed:a.value}}:g;
    case "simulation-option": {
      const old=simulationOf(g);
      if(!["allowBorrowing","paused","reduceMotion","showObjectives"].includes(a.field)||typeof a.value!=="boolean")return g;
      if(a.field==="allowBorrowing"&&old.mode!=="Custom")return g;
      return {...g,simulation:{...old,[a.field]:a.value}};
    }
    case "opportunity": return resolveOpportunity(g,a.id,a.accept);
    case "network-frequency": {
      if(!["opportunities","events"].includes(a.channel)||!frequencies.includes(a.value))return g;
      const n=networkOf(g);return feedback(withNetwork(g,{...n,frequency:{...n.frequency,[a.channel]:a.value}}),"Event frequency updated.");
    }
    case "notification-category": {
      if(!messageCategories.includes(a.category)||typeof a.enabled!=="boolean")return g;
      const n=networkOf(g);return withNetwork(g,{...n,notifications:{...n.notifications,[a.category]:a.enabled}});
    }
    case "convert": case "subsidiary-buy": case "subsidiary-sell": case "subsidiary-toggle":
    case "debt-restructure": case "debt-recovery": return financialExtensionAction(g,a);
    case "watch": {
      if (!companies.some(c=>c.ticker===a.ticker)) return g;
      const list=g.watchlist??[];
      return {...g,watchlist:list.includes(a.ticker)?list.filter(t=>t!==a.ticker):[...list,a.ticker]};
    }
    case "market-profile": return ["Steady","Standard","Dynamic"].includes(a.value)?feedback({...g,marketProfile:a.value},"Market profile updated."):g;
    case "borrow": {
      if (!Number.isSafeInteger(a.cents)||a.cents<100||a.cents>loanCapacity(g)) return feedback(g,"Amount exceeds available business credit.");
      return feedback(record(g,"Loan draw","Additional business credit",a.cents,a.cents),"Credit settled.");
    }
    case "buyback": {
      const held=investorHoldings(g).find(i=>i.name===a.name)?.bps??0;
      if (!Number.isSafeInteger(a.share)||a.share<1||a.share*100>held||g.ownershipBps+a.share*100>10000) return feedback(g,"Invalid ownership amount.");
      const cost=buybackCost(g,a.share);
      if(cost>g.cashCents) return feedback(g,"Insufficient capital.");
      const recipient=g.world.rivals.find(r=>r.name===a.name);
      if(recipient&&(networkOf(g).accounts.find(x=>x.rivalId===recipient.id)?.cashCents??0)+cost>MAX_MONEY)return feedback(g,"The counterparty account limit would be exceeded.");
      const next=record({...g,ownershipBps:g.ownershipBps+a.share*100},"Equity buyback",JSON.stringify({name:a.name,share:a.share}),-cost);
      const updated={...next,world:{...next.world,rivals:next.world.rivals.map(r=>r.name===a.name?{...r,acquiredBps:Math.max(0,r.acquiredBps-a.share*100)}:r)}};
      return feedback(settleRivalEquity(updated,a.name,cost,"Equity repurchase"),"Equity repurchased.");
    }
    case "counter": return submitCounter(g,a.id,a.share,a.cents);
    case "proposal": return resolveProposal(g, a.id, a.accept);
    case "read-message": return { ...g, world:{ ...g.world, messages:g.world.messages.map(m => m.id === a.id ? { ...m, read:true } : m) } };
    case "difficulty": {
      if(!difficulties.includes(a.value))return g;
      const old=simulationOf(g),mode=old.mode==="Custom"?"Custom":a.value==="Easy"&&old.mode==="Showcase"?"Showcase":"Survival";
     const settings:SimulationSettings=old.mode==="Custom"?old:{...old,...presetNumbers[a.value],mode,opening:{...openingDefaults[a.value]},allowBorrowing:mode==="Survival"||old.allowBorrowing};
      const next={...g,difficulty:a.value,simulation:settings};
      if(a.value===g.difficulty||mode==="Custom")return feedback(next,"Difficulty updated.");
      const n=networkOf(g);
      return feedback(withNetwork(next,{...n,frequency:{...n.frequency,opportunities:a.value==="Easy"?"High":a.value==="Normal"?"Normal":"Low"}}),"Difficulty updated.");
    }
    case "trade": {
      const price = priceOf(g, a.ticker);
      const qty = a.quantity;
      const owned = g.positions[a.ticker] || 0;
      if (!price || !Number.isSafeInteger(qty) || qty < 1 || qty > MAX_SHARES)
        return feedback(g, "Enter a valid whole share quantity.");
      const total = price * qty;
      if (a.buy && (total > g.cashCents || owned + qty > MAX_SHARES)) return feedback(g, "Insufficient capital or position limit reached.");
      if (!a.buy && (qty > owned || g.cashCents + total > MAX_MONEY)) return feedback(g, "Insufficient shares or account limit reached.");
      const updated = { ...g, positions: { ...g.positions, [a.ticker]: owned + (a.buy ? qty : -qty) } };
      return feedback(record(updated, a.buy ? "Buy" : "Sell", qty + " shares of " + a.ticker, a.buy ? -total : total), "Transaction settled.");
    }
    case "offer": {
      const o = g.offers.find(x => x.id === a.id);
      if (!o || o.status !== "Pending" || o.expiresHour <= g.hour) return feedback(g, "This offer is no longer open.");
      const n=negotiationFor(g,o.id);
      if (n?.rounds[n.rounds.length-1]?.status==="Awaiting") return feedback(g,"Wait for the counteroffer response before deciding.");
      if (a.accept && (g.ownershipBps < o.share * 100 || g.cashCents + o.amountCents > MAX_MONEY)) return feedback(g, "Offer exceeds available equity or account limit.");
      const buyer=g.world.rivals.find(r=>r.name===o.name);
      if(a.accept&&buyer&&(networkOf(g).accounts.find(x=>x.rivalId===buyer.id)?.cashCents??0)<o.amountCents)return feedback(g,"The counterparty no longer has sufficient funds for these terms.");
      const updated: GameState = { ...g, offers: g.offers.map(x => x.id === o.id ? { ...x, status: a.accept ? "Accepted" : "Declined" } : x) };
      if (!a.accept) return feedback(record(updated, "Offer declined", o.name), "Offer declined.");
      updated.ownershipBps -= o.share * 100;
      const next = reputation(record(updated, "Equity sale", o.name + " · " + o.share + "% ownership", o.amountCents),1);
      const rival = next.world.rivals.find(r => r.name === o.name);
      if (rival) next.world = { ...next.world, rivals:next.world.rivals.map(r => r.id === rival.id
        ? { ...r, acquiredBps:r.acquiredBps + o.share * 100,
          netWorthCents:clamp(r.netWorthCents + Math.round(g.valuationCents / 100 * o.share) - o.amountCents,100_000,MAX_MONEY) } : r) };
      return feedback(settleRivalEquity(next,o.name,-o.amountCents,"Blackwell equity acquisition"), "Agreement accepted.");
    }
    case "repay": {
      if (!Number.isSafeInteger(a.cents) || a.cents < 1 || a.cents > g.cashCents || a.cents > g.debtCents)
        return feedback(g, "Enter an amount within your balance and outstanding debt.");
      return feedback(record(g, "Loan repayment", "Startup loan principal repayment", -a.cents, -a.cents), "Repayment settled.");
    }
  }
}

// The fictional corporate network: persistent messages, decisions and rival profiles.
export type Rival = {
  id: string; name: string; industry: string; style: string;
  valuationCents: number; netWorthCents: number; portfolioCents: number;
  reputation: number; acquiredBps: number;
};
export type Proposal = {
  id: string; kind: "Expansion" | "Efficiency" | "Acquisition" | "Review";
  title: string; createdHour: number; expiresHour: number; costCents: number;
  minImpactBps: number; maxImpactBps: number; durationHours: number;
  status: "Pending" | "Approved" | "Declined" | "Expired" | "Completed";
  resolutionHour: number | null; outcome: string;
};
export const messageCategories=["Corporate","Market","Members","Compliance","System","Investors","Opportunities"] as const;
export type MessageCategory=typeof messageCategories[number];
export type WorldMessage = {
  id: string; hour: number; category: MessageCategory;
  sender: string; subject: string; body: string; read: boolean;
  proposalId?: string; ticker?: string; offerId?: string; reportId?: string; opportunityId?:string; rivalId?:string;
};
export type WorldState = {
  network?:NetworkState;
  startedHour: number; reputation: number; efficiencyBps: number;
  rivals: Rival[]; proposals: Proposal[]; messages: WorldMessage[];
  nextMessageId: number; highestLevel: string;
};
const rivalTemplates = [
  { id: "meridian", name: "Meridian Capital", industry: "Finance", style: "Conservative", val: 4_500_000, worth: 3_600_000, portfolio: 900_000 },
  { id: "vortex", name: "Vortex Holdings", industry: "Acquisitions", style: "Aggressive", val: 2_700_000, worth: 2_100_000, portfolio: 420_000 },
  { id: "sterling", name: "Sterling Group", industry: "Financial services", style: "Established", val: 8_000_000, worth: 6_200_000, portfolio: 1_800_000 },
  { id: "apex", name: "Apex Ventures", industry: "Technology", style: "Growth", val: 850_000, worth: 620_000, portfolio: 150_000 },
  { id: "northstar", name: "Northstar Partners", industry: "Diversified", style: "Balanced", val: 1_600_000, worth: 1_300_000, portfolio: 370_000 },
];
function addMessage(w: WorldState, hour: number, data: Omit<WorldMessage, "hour" | "read" | "id">): WorldState {
  return { ...w, nextMessageId: w.nextMessageId + 1, messages: [...w.messages,
    { ...data, id: "MSG-" + w.nextMessageId, hour, read: false }] };
}
function tell(g: GameState, data: Omit<WorldMessage, "hour" | "read" | "id">): GameState {
  return { ...g, world: addMessage(g.world, g.hour, data) };
}
function newProposal(hour: number, value: number, kind: Proposal["kind"]): Proposal {
  const details = {
    Expansion: { title: "Regional expansion", cost: .055, min: -250, max: 1100, duration: 12 },
    Efficiency: { title: "Operations modernization", cost: .025, min: -50, max: 480, duration: 8 },
    Acquisition: { title: "Subsidiary acquisition", cost: .08, min: -400, max: 1600, duration: 16 },
    Review: { title: "Routine account review", cost: 0, min: 0, max: 0, duration: 0 },
  }[kind];
  return { id: "PR-" + hour + "-" + kind, kind, title: details.title,
    createdHour: hour, expiresHour: hour + (kind === "Review" ? 48 : 72),
    costCents: Math.round(value * details.cost), minImpactBps: details.min,
    maxImpactBps: details.max, durationHours: details.duration, status: "Pending",
    resolutionHour: null, outcome: "" };
}
function proposalMessage(w: WorldState, p: Proposal, hour: number) {
  return addMessage({ ...w, proposals: [...w.proposals, p] }, hour, {
    category: p.kind === "Review" ? "Compliance" : "Corporate",
    sender: p.kind === "Review" ? "Register Compliance Office" : "Executive Management",
    subject: p.title,
    body: p.kind === "Review"
      ? "A routine account review is due. Confirm that the company records are ready for review before the deadline. There is no charge for confirming. A missed deadline can incur an administrative penalty."
      : "The management team has submitted a proposal for your approval. The projected valuation range is uncertain; actual results will be reported after the project completes.",
    proposalId: p.id,
  });
}
function createWorld(hour: number, valuationCents: number, level: string): WorldState {
  let w: WorldState = {
    startedHour: hour, reputation: 50, efficiencyBps: 0,
    rivals: rivalTemplates.map((r,i) => ({
      id:r.id, name:r.name, industry:r.industry, style:r.style,
      valuationCents:r.val * 100, netWorthCents:r.worth * 100,
      portfolioCents:r.portfolio * 100, reputation: 65 + i * 4, acquiredBps: 0,
    })),
    proposals: [], messages: [], nextMessageId: 1, highestLevel: level,
  };
  w = addMessage(w, hour, { category:"System", sender:"Private Register", subject:"Operating brief",
    body:"Your corporate network is active. Member reports, management proposals and account reviews will arrive as active play progresses." });
  return proposalMessage(w, newProposal(hour, valuationCents, "Expansion"), hour);
}
function reputation(g: GameState, delta: number): GameState {
  return { ...g, world: { ...g.world, reputation: clamp(g.world.reputation + delta, 0, 100) } };
}
function updateProposal(g: GameState, proposal: Proposal): GameState {
  return { ...g, world: { ...g.world, proposals: g.world.proposals.map(p => p.id === proposal.id ? proposal : p) } };
}
function changeValuation(g: GameState, bps: number): GameState {
  const subValue=subsidiaryTotals(g).valueCents;
  return { ...g, valuationCents: clamp(Math.round((g.valuationCents-subValue) * (1 + bps / 10000))+subValue, 100_000+subValue, MAX_MONEY) };
}
function fmt(amountCents: number) {
  return (amountCents / 100).toLocaleString("en-US", { style:"currency", currency:"USD" });
}
// Charges always use the central cash account. If cash is insufficient,
// the unpaid portion is recorded as a simulated liability, never a negative cash balance.
function charge(g: GameState, kind: string, description: string, amount: number): GameState {
  const paid = Math.min(g.cashCents, amount);
  const unpaid = Math.min(MAX_MONEY - g.debtCents, amount - paid);
  return record({ ...g, expenseCents: Math.min(MAX_MONEY, g.expenseCents + paid + unpaid) },
    kind, description, -paid, unpaid);
}
function resolveProposal(g: GameState, id: string, accept: boolean): GameState {
  const p = g.world.proposals.find(item => item.id === id);
  if (!p || p.status !== "Pending" || p.expiresHour <= g.hour) return feedback(g, "This decision is no longer open.");
  if (p.kind === "Review") {
    if (!accept) return feedback(g, "The review remains open until completed or its deadline passes.");
    let next = updateProposal(g, { ...p, status:"Completed", outcome:"Company records confirmed. Review closed." });
    next = reputation(next, 3);
    next = record(next, "Account review", "Routine account review completed");
    return feedback(tell(next, { category:"Compliance", sender:"Register Compliance Office",
      subject:"Review completed", body:"The routine review has been recorded as complete." }), "Review completed.");
  }
  if (!accept) return feedback(record(updateProposal(g, { ...p, status:"Declined", outcome:"Management proposal declined." }),
    "Proposal declined", p.title), "Proposal declined.");
  if (g.ownershipBps === 0) return feedback(g, "You must retain company equity to fund a project.");
  if (p.costCents > g.cashCents) return feedback(g, "Insufficient operating capital for this project.");
  let next = charge(g, "Project funding", p.title, p.costCents);
  next = updateProposal(next, { ...p, status:"Approved", resolutionHour:g.hour + p.durationHours, outcome:"Project in progress." });
  return feedback(next, "Project approved. Results will arrive in " + p.durationHours + " in-game hours.");
}
function advanceWorld(g: GameState, random: () => number): GameState {
  let next = g;
  const age = g.hour - g.world.startedHour;
  const favor = worldFavor(g);
  // First settle existing deadlines and completed projects.
  for (const p of g.world.proposals) {
    if (p.status === "Pending" && p.expiresHour <= g.hour) {
      if (p.kind === "Review") {
        const fee = Math.round(next.valuationCents * (g.difficulty === "Easy" ? .003 : g.difficulty === "Normal" ? .006 : g.difficulty==="Hard"?.012:.018) * next.ownershipBps / 10000);
        next = charge(next, "Review penalty", "Missed account review deadline", fee);
        next = reputation(next, -5);
        next = updateProposal(next, { ...p, status:"Expired", outcome:"Missed deadline. Administrative charge: " + fmt(fee) + "." });
        next = tell(next, { category:"Compliance", sender:"Register Compliance Office", subject:"Review deadline missed",
          body:"An administrative charge of " + fmt(fee) + " has been recorded. Any unpaid amount is added to liabilities.", proposalId:p.id });
      } else next = updateProposal(next, { ...p, status:"Expired", outcome:"The proposal expired without approval." });
    } else if (p.status === "Approved" && p.resolutionHour !== null && p.resolutionHour <= g.hour) {
      const success = random() < favor;
      const impact = Math.round(success ? p.maxImpactBps * (.35 + random() * .65) : p.minImpactBps * (.3 + random() * .7));
      const priorValue=next.valuationCents;
      next = changeValuation(next, impact);
      const addedValue=next.valuationCents-priorValue;
      if(success && p.kind==="Acquisition" && addedValue>0) {
        const f=financeOf(next);
        const subsidiary:Subsidiary={id:"project-"+p.id,name:"Regional Services "+p.createdHour,industry:"Business services",
          valueCents:addedValue,revenueCents:Math.round(addedValue*.004),expenseCents:Math.round(addedValue*.0015),active:true,acquiredHour:g.hour};
        next={...next,finance:{...f,subsidiaries:[...f.subsidiaries,subsidiary]}};
      }
      const reducedCosts = success && p.kind === "Efficiency" && next.world.efficiencyBps < 2500;
      if (reducedCosts) next = { ...next, world:{ ...next.world, efficiencyBps: Math.min(2500, next.world.efficiencyBps + 400) } };
      next = reputation(next, success ? 4 : -3);
      const outcome = "Valuation impact: " + (impact >= 0 ? "+" : "") + (impact / 100).toFixed(2) + "%." +
        (reducedCosts ? " Future operating costs were reduced." : "") + (success && p.kind==="Acquisition" && addedValue>0 ? " The acquired unit is now in your subsidiary register." : "");
      next = record(next, "Project completed", p.title + " · " + outcome);
      next = updateProposal(next, { ...p, status:"Completed", outcome });
      next = tell(next, { category:"Corporate", sender:"Executive Management", subject:p.title + " · Results", body:outcome, proposalId:p.id });
    }
  }
  // Competitors evolve on their own, even if the user takes no financial actions.
  if (age > 0 && age % 6 === 0) {
    const rivals = next.world.rivals.map((r,i) => {
      const movement = rivalGrowth(g)
        + (random() - .5) * ([.012,.045,.018,.035,.022][i] ?? .02);
      random(); // retain the preexisting simulation random draw; portfolios are now marked to market.
      return { ...r,
        valuationCents:clamp(Math.round(r.valuationCents * (1 + movement)),100_000, MAX_MONEY),
        netWorthCents:clamp(Math.round(r.netWorthCents * (1 + movement * .8)),100_000,MAX_MONEY),
        portfolioCents:r.portfolioCents,
        reputation:clamp(r.reputation + (movement > .004 ? 1 : movement < -.004 ? -1 : 0),0,100),
      };
    });
    next = { ...next, world:{ ...next.world, rivals } };
  }
  // A linked development every twelve simulated hours: actual financial or market impact.
  const frequency=networkOf(g).frequency.events;
  if (age > 0 && age % (frequency==="High"?6:frequency==="Low"?24:12) === 0) {
    const positive = random() < favor;
    const category = Math.floor(random() * 3);
    if (category === 0) {
      const amount = Math.round(next.valuationCents * (.004 + random() * .008) * next.ownershipBps / 10000);
      const impact = positive ? 70 + Math.round(random() * 130) : -50 - Math.round(random() * 100);
      next = changeValuation(next, impact);
      if (positive) {
        const paid = Math.min(MAX_MONEY - next.cashCents, amount);
        next = record({ ...next, revenueCents:Math.min(MAX_MONEY, next.revenueCents + paid) }, "Client contract", "New client contract settled", paid);
      } else next = charge(next, "Operating setback", "Unexpected service cost", amount);
      next = reputation(next, positive ? 2 : -2);
      next = tell(next, { category:"Corporate", sender:"Executive Management", subject:positive ? "Client contract settled" : "Unexpected operating cost",
        body:(positive ? "Contract proceeds: " : "Additional cost: ") + fmt(amount) +
          ". Company valuation adjusted " + (impact / 100).toFixed(2) + "%." });
    } else if (category === 1) {
      const asset = companies[Math.floor(random() * companies.length)];
      const old = priceOf(next,asset.ticker);
      const movement = (positive ? 1 : -1) * (.012 + random() * .038);
      const price = clamp(Math.round(old * (1 + movement)),1,MAX_PRICE);
      next = { ...next, priceHistory:{ ...next.priceHistory, [asset.ticker]:append(next.priceHistory[asset.ticker],price) } };
      next = tell(next, { category:"Market", sender:"Research Desk", subject:asset.name + " bulletin",
        body:(positive ? "A strong earnings report " : "A weaker earnings outlook ") +
          "moved " + asset.ticker + " to " + fmt(price) + " from " + fmt(old) + ".", ticker:asset.ticker });
    } else {
      const r = next.world.rivals[Math.floor(random() * next.world.rivals.length)];
      const movement = (random() < .55 ? 1 : -1) * (.012 + random() * .04);
      const updated = { ...r, valuationCents:clamp(Math.round(r.valuationCents * (1 + movement)),100_000,MAX_MONEY),
        netWorthCents:clamp(Math.round(r.netWorthCents * (1 + movement * .75)),100_000,MAX_MONEY) };
      next = { ...next, world:{ ...next.world, rivals:next.world.rivals.map(x => x.id === r.id ? updated : x) } };
      next = tell(next, { category:"Members", sender:"Private Research Desk", subject:r.name + (movement > 0 ? " expansion" : " restructuring"),
        body:"The member's estimated company valuation changed by " + (movement*100).toFixed(2) + "%." });
    }
  }
  if (age > 0 && age % 24 === 0 && next.ownershipBps > 0) {
    const senior = ["ESTABLISHED","EXECUTIVE","DIRECTOR","PRINCIPAL"].includes(memberLevel(next));
    const kind = senior && random() < .4 ? "Acquisition" : random() < .5 ? "Efficiency" : "Expansion";
    next = { ...next, world:proposalMessage(next.world, newProposal(g.hour,next.valuationCents,kind), g.hour) };
  }
  if (age >= 12 && (age - 12) % 72 === 0) {
    next = { ...next, world:proposalMessage(next.world, newProposal(g.hour,next.valuationCents,"Review"),g.hour) };
  }
  return next;
}
function syncMemberLevel(g: GameState): GameState {
  const level = memberLevel(g);
  const levels = ["MEMBER","ESTABLISHED","EXECUTIVE","DIRECTOR","PRINCIPAL"];
  if (levels.indexOf(level) <= levels.indexOf(g.world.highestLevel)) return g;
  return tell({ ...g, world:{ ...g.world, highestLevel:level } }, {
    category:"System", sender:"Private Register", subject:"Membership classification updated",
    body:"Current classification: " + level + ". " +
      (level === "MEMBER" ? "Standard corporate services remain available." : "Acquisition proposals are now eligible while this classification is maintained."),
  });
}

// Financial statements and equity negotiations. All financial mutations still
// settle through the existing central ledger, never through a separate balance.
export type CounterRound = {
  requestedShare: number; requestedCents: number; submittedHour: number; dueHour: number;
  status: "Awaiting" | "Accepted terms" | "Revised terms" | "Rejected" | "Expired";
  responseShare: number | null; responseCents: number | null;
};
export type Negotiation = {
  offerId: string; originalShare: number; originalCents: number; rounds: CounterRound[];
};
export type StatementKind = "Daily" | "Weekly" | "Monthly";
export const statementHours: Record<StatementKind, number> = { Daily:24, Weekly:168, Monthly:720 };
export type Snapshot = {
  hour: number; txId: number; cashCents: number; debtCents: number;
  valuationCents: number; ownershipBps: number; portfolioCents: number;
  equityCents: number; currencyCents?:number; netWorthCents: number; revenueCents: number; expenseCents: number;
};
export type Statement = {
  id: string; kind: StatementKind; opening: Snapshot; closing: Snapshot;
  cashInCents: number; cashOutCents: number; tradeFlowCents: number;
  investmentChangeCents: number; currencyChangeCents?:number; equityProceedsCents: number; repaymentCents: number;
  revenueCents: number; expenseCents: number; transactionCount: number;
};
export type Milestone = { id: string; hour: number; title: string; description: string };
export type RecordsState = {
  startedHour: number; snapshots: Snapshot[]; statements: Statement[];
  negotiations: Negotiation[]; milestones: Milestone[];
};
const MAX_COUNTER_ROUNDS = 3;
export function negotiationFor(g: GameState, offerId: string) {
  return g.records.negotiations.find(n => n.offerId === offerId);
}
function submitCounter(g: GameState, id: string, share: number, cents: number): GameState {
  const o = g.offers.find(x=>x.id===id);
  const n = negotiationFor(g,id);
  const last = n?.rounds[n.rounds.length - 1];
  if (!o || o.status !== "Pending" || g.hour + 2 >= o.expiresHour)
    return feedback(g,"There is not enough time left to negotiate this offer.");
  if (last?.status === "Awaiting" || (n?.rounds.length || 0) >= MAX_COUNTER_ROUNDS)
    return feedback(g,"There is a pending response or the negotiation limit has been reached.");
  if (!Number.isSafeInteger(share) || share < 1 || share > 25 || share * 100 > g.ownershipBps
    || !Number.isSafeInteger(cents) || cents < 100 || cents > MAX_MONEY)
    return feedback(g,"Enter a valid whole equity percentage and amount within the account limits.");
  const round: CounterRound = {
    requestedShare:share, requestedCents:cents, submittedHour:g.hour, dueHour:g.hour+2,
    status:"Awaiting", responseShare:null, responseCents:null,
  };
  const updated: Negotiation = { offerId:id, originalShare:n?.originalShare ?? o.share,
    originalCents:n?.originalCents ?? o.amountCents, rounds:[...(n?.rounds ?? []),round] };
  const next = { ...g, records:{ ...g.records, negotiations:n
    ? g.records.negotiations.map(x=>x.offerId===id?updated:x) : [...g.records.negotiations,updated] } };
  return feedback(record(next,"Counteroffer submitted", o.name + " · " + share + "% for " + fmt(cents)),
    "Counteroffer sent. Response expected in two in-game hours.");
}
function advanceNegotiations(g: GameState): GameState {
  let next = g;
  for (const n of g.records.negotiations) {
    const round = n.rounds[n.rounds.length-1];
    if (round.status !== "Awaiting" || round.dueHour > g.hour) continue;
    const o = next.offers.find(x=>x.id===n.offerId);
    let response: CounterRound = { ...round, status:"Expired" };
    if (o && o.status==="Pending" && o.expiresHour>g.hour) {
      // Fictional investor's buying mandate. A reply is conditional on the
      // size, asking price, current reputation and simulation difficulty.
      const tolerance = (g.difficulty==="Easy"?1.14:g.difficulty==="Normal"?1.06:g.difficulty==="Hard"?1.0:.94)
        + (g.world.reputation-50)*.0015;
      const maxShare = Math.min(25,Math.floor(next.ownershipBps/100),Math.max(1,Math.floor(n.originalShare*1.75)));
      const minShare = Math.min(maxShare,Math.max(1,Math.ceil(n.originalShare*.5)));
      const maxPerPercent = n.originalCents / n.originalShare * tolerance;
      if (maxShare >= 1 && round.requestedShare>=minShare && round.requestedShare<=maxShare &&
          round.requestedCents <= Math.floor(maxPerPercent*round.requestedShare)) {
        response = { ...round, status:"Accepted terms", responseShare:round.requestedShare, responseCents:round.requestedCents };
      } else if (maxShare >= 1 && round.requestedCents / round.requestedShare <= maxPerPercent*1.65) {
        const share = clamp(round.requestedShare,minShare,maxShare);
        response = { ...round, status:"Revised terms", responseShare:share,
          responseCents: Math.max(1,Math.min(MAX_MONEY,Math.floor(Math.min(maxPerPercent,round.requestedCents/round.requestedShare)*share))) };
      } else response = { ...round,status:"Rejected" };
      if (response.responseShare !== null && response.responseCents !== null) {
        next = { ...next,offers:next.offers.map(x=>x.id===o.id?{ ...x,share:response.responseShare!,
          amountCents:response.responseCents!, message:"Our committee has returned revised terms. Review the agreement before deciding." }:x) };
      }
      next = tell(next,{ category:"Corporate",sender:o.name,subject:"Negotiation response",
        body:response.responseShare !== null && response.responseCents !== null
          ? response.status + ": " + response.responseShare + "% for " + fmt(response.responseCents) + ". No ownership has been transferred."
          : "The counteroffer was rejected. The previous offer remains open until its original deadline.",
        offerId:o.id });
    }
    next = { ...next, records:{ ...next.records, negotiations:next.records.negotiations.map(x=>x.offerId===n.offerId
      ? { ...x,rounds:[...x.rounds.slice(0,-1),response] } : x) } };
    next = record(next,"Negotiation response", (o?.name ?? n.offerId) + " · " + response.status);
  }
  return next;
}
function snapshot(g: GameState): Snapshot {
  const t=totals(g);
  return { hour:g.hour,txId:g.nextId-1,cashCents:g.cashCents,debtCents:g.debtCents,
    valuationCents:g.valuationCents,ownershipBps:g.ownershipBps,portfolioCents:t.portfolioCents,
    equityCents:t.equityCents,currencyCents:t.currencyCents,netWorthCents:t.netWorthCents,revenueCents:g.revenueCents,expenseCents:g.expenseCents };
}
function blankRecords(hour:number): RecordsState {
  return { startedHour:hour,snapshots:[],statements:[],negotiations:[],milestones:[] };
}
function createRecords(g:GameState): RecordsState {
  return { ...blankRecords(g.hour),snapshots:[snapshot(g)] };
}
function buildStatement(g:GameState,kind:StatementKind,opening:Snapshot,closing:Snapshot,id:string): Statement {
  const tx=g.transactions.filter(t=>t.id>opening.txId && t.id<=closing.txId);
  const cashInCents=tx.reduce((n,t)=>n+Math.max(0,t.cashDelta),0);
  const cashOutCents=tx.reduce((n,t)=>n+Math.max(0,-t.cashDelta),0);
  const tradeFlowCents=tx.filter(t=>t.kind==="Buy"||t.kind==="Sell").reduce((n,t)=>n+t.cashDelta,0);
  return { id,kind,opening,closing,cashInCents,cashOutCents,tradeFlowCents,
    investmentChangeCents:closing.portfolioCents-opening.portfolioCents+tradeFlowCents,
    currencyChangeCents:(closing.currencyCents??0)-(opening.currencyCents??0)+tx.filter(t=>t.kind==="Currency conversion").reduce((n,t)=>n+t.cashDelta,0),
    equityProceedsCents:tx.filter(t=>t.kind==="Equity sale").reduce((n,t)=>n+t.cashDelta,0),
    repaymentCents:tx.filter(t=>t.kind==="Loan repayment").reduce((n,t)=>n-t.cashDelta,0),
    revenueCents:closing.revenueCents-opening.revenueCents,
    expenseCents:closing.expenseCents-opening.expenseCents,transactionCount:tx.length };
}
export function currentStatement(g:GameState,kind:StatementKind): Statement {
  const fromHour=g.records.startedHour+Math.floor((g.hour-g.records.startedHour)/statementHours[kind])*statementHours[kind];
  const opening=g.records.snapshots.find(s=>s.hour===fromHour) ?? g.records.snapshots[0];
  return buildStatement(g,kind,opening,snapshot(g),"current");
}
function archiveStatements(g:GameState): GameState {
  const age=g.hour-g.records.startedHour;
  if (age<=0 || age%24!==0 || g.records.snapshots[g.records.snapshots.length-1]?.hour===g.hour) return g;
  const closing=snapshot(g);
  const snapshots=[...g.records.snapshots,closing];
  const statements:Statement[]=[];
  for (const kind of ["Daily","Weekly","Monthly"] as const) {
    if (age%statementHours[kind]!==0) continue;
    const opening=snapshots.find(s=>s.hour===g.hour-statementHours[kind]);
    if (opening) statements.push(buildStatement(g,kind,opening,closing,kind.toUpperCase()+"-"+g.hour));
  }
  let next={...g,records:{...g.records,snapshots,statements:[...g.records.statements,...statements]}};
  for (const statement of statements.filter(s=>s.kind!=="Daily")) {
    next=tell(next,{category:"System",sender:"Private Register",subject:statement.kind+" statement available",
      body:"The completed reporting period has been archived.",reportId:statement.id});
  }
  return next;
}
export type PortfolioPosition = { ticker:string; quantity:number; costCents:number; valueCents:number;
  realizedCents:number; unrealizedCents:number; averageCents:number };
export function portfolioBreakdown(g:GameState) {
  const positions:Record<string,PortfolioPosition>=Object.fromEntries(companies.map(c=>[c.ticker,
    {ticker:c.ticker,quantity:0,costCents:0,valueCents:0,realizedCents:0,unrealizedCents:0,averageCents:0}]));
  let valid=true;
  for(const tx of g.transactions) {
    if(tx.kind!=="Buy"&&tx.kind!=="Sell") continue;
    const m=/^(\d+) shares of ([A-Z]+)$/.exec(tx.description);
    if(!m || !positions[m[2]]) {valid=false;continue;}
    const p=positions[m[2]], q=Number(m[1]);
    if(!Number.isSafeInteger(q)||q<=0) {valid=false;continue;}
    if(tx.kind==="Buy"&&tx.cashDelta<0) {p.quantity+=q;p.costCents-=tx.cashDelta;}
    else if(tx.kind==="Sell"&&tx.cashDelta>0&&q<=p.quantity) {
      const cost=q===p.quantity?p.costCents:Math.round(p.costCents/p.quantity*q);
      p.quantity-=q;p.costCents-=cost;p.realizedCents+=tx.cashDelta-cost;
    } else valid=false;
  }
  for(const p of Object.values(positions)) {
    if(p.quantity!==(g.positions[p.ticker]||0))valid=false;
    p.valueCents=priceOf(g,p.ticker)*p.quantity;
    p.unrealizedCents=p.valueCents-p.costCents;
    p.averageCents=p.quantity?Math.round(p.costCents/p.quantity):0;
  }
  return {valid,positions,realizedCents:Object.values(positions).reduce((n,p)=>n+p.realizedCents,0),
    unrealizedCents:Object.values(positions).reduce((n,p)=>n+p.unrealizedCents,0)};
}
function syncMilestones(g:GameState,notify=true): GameState {
  const t=totals(g);
  const candidates=[
    { id:"first-deal",title:"First agreement",description:"Complete the first equity transaction.",done:g.offers.some(o=>o.status==="Accepted") },
    { id:"positive-worth",title:"Positive balance sheet",description:"Reach positive personal net worth.",done:t.netWorthCents>0 },
    { id:"first-project",title:"Operating company",description:"Complete a management project.",done:g.world.proposals.some(p=>p.kind!=="Review"&&p.status==="Completed") },
    { id:"debt-free",title:"Liabilities settled",description:"Repay all outstanding liabilities.",done:g.debtCents===0 },
    { id:"million",title:"First million",description:"Reach $1 million in personal net worth.",done:t.netWorthCents>=100_000_000 },
    { id:"leader",title:"Network leader",description:"Lead the member net-worth standings.",done:g.world.rivals.every(r=>t.netWorthCents>r.netWorthCents) },
    { id:"principal",title:"Principal ownership",description:"Reach principal classification (distinct from the campaign target): $100 million net worth, no liabilities and retained equity.",done:t.netWorthCents>=PRINCIPAL_CENTS&&g.debtCents===0&&g.ownershipBps>0 },
  ];
  let next=g;
  for(const {done,...m} of candidates) {
    if(!done||next.records.milestones.some(x=>x.id===m.id))continue;
    next={...next,records:{...next.records,milestones:[...next.records.milestones,{...m,hour:g.hour}]}};
    if(notify) next=tell(next,{category:"System",sender:"Private Register",subject:m.title,
      body:m.description+" Recorded in the permanent local company history."});
  }
  return next;
}

export const challenges=[
  {id:"deal-maker",title:"Deal maker",description:"Complete 3 equity agreements.",target:3},
  {id:"diversified",title:"Diversified holdings",description:"Hold shares in 5 companies at once.",target:5},
  {id:"project-manager",title:"Project manager",description:"Complete 3 management projects.",target:3},
  {id:"contract-operator",title:"Contract operator",description:"Deliver 2 business contracts.",target:2},
  {id:"business-network",title:"Business network",description:"Own 3 operating subsidiaries.",target:3},
  {id:"records-ready",title:"Records in order",description:"Complete 2 account reviews.",target:2},
  {id:"trusted-member",title:"Trusted member",description:"Reach 75 company reputation.",target:75},
] as const;
export function challengeProgress(g:GameState){
  const values=[g.offers.filter(o=>o.status==="Accepted").length,companies.filter(c=>(g.positions[c.ticker]??0)>0).length,
    g.world.proposals.filter(p=>p.kind!=="Review"&&p.status==="Completed").length,
    networkOf(g).opportunities.filter(o=>o.kind==="Contract"&&o.status==="Completed").length,
    financeOf(g).subsidiaries.filter(s=>s.active).length,g.world.proposals.filter(p=>p.kind==="Review"&&p.status==="Completed").length,g.world.reputation];
  return challenges.map((c,i)=>({...c,current:values[i],achieved:g.records.milestones.some(m=>m.id===c.id)||values[i]>=c.target}));
}
export function campaignProgress(g:GameState){
  const s=simulationOf(g),t=totals(g),eligible=t.netWorthCents>=s.targetCents&&g.debtCents===0&&t.equityCents>0;
  return {targetCents:s.targetCents,netWorthCents:t.netWorthCents,eligible,debtFree:g.debtCents===0,positiveEquity:t.equityCents>0,
    completion:s.completions.find(c=>c.targetCents===s.targetCents),percent:clamp(t.netWorthCents/s.targetCents*100,0,100)};
}
function syncCampaign(g:GameState):GameState{
  let next=g;
  for(const c of challengeProgress(g))if(c.achieved&&!next.records.milestones.some(m=>m.id===c.id)){
    next={...next,records:{...next.records,milestones:[...next.records.milestones,{id:c.id,hour:g.hour,title:c.title,description:c.description}]}};
  }
  const progress=campaignProgress(next),s=simulationOf(next);
  if(progress.eligible&&!progress.completion){
    const completion:CampaignCompletion={targetCents:s.targetCents,netWorthCents:progress.netWorthCents,hour:g.hour,mode:s.mode,difficulty:g.difficulty};
    next=tell({...next,simulation:{...s,completions:[...s.completions,completion]}},{category:"System",sender:"Private Register",
      subject:"Campaign objective recorded",body:"The target of "+fmt(s.targetCents)+" has been reached with no liabilities and positive company equity. You may continue managing the company."});
  }
  return next;
}
export function applyAction(g: GameState, a: Action): GameState {
  if(a.type==="tick"&&simulationOf(g).paused)return g;
  let next=syncCampaign(syncMilestones(syncMemberLevel(mutate(initializeNetwork(g),a))));
  if(next.hour!==g.hour) next=archiveStatements(next);
  return next;
}
// Local prototype save validation. A production server must independently validate writes.
export function loadGame(raw: string): GameState | null {
  try {
    const g = JSON.parse(raw) as Omit<GameState,"schema"|"world"|"records"> & { schema:1 | 2 | 3; world?: WorldState; records?:RecordsState };
    const natural = (v: unknown, max = MAX_MONEY) => typeof v === "number" && Number.isSafeInteger(v) && v >= 0 && v <= max;
    const signed = (v: unknown) => typeof v === "number" && Number.isSafeInteger(v) && Math.abs(v) <= MAX_MONEY;
    if (!g || (g.schema !== 1 && g.schema !== 2 && g.schema !== 3) || !difficulties.includes(g.difficulty)
      || !natural(g.cashCents) || !natural(g.debtCents) || !natural(g.valuationCents)
      || !natural(g.ownershipBps, 10000) || !natural(g.hour) || !natural(g.step, 4)
      || !natural(g.rng, 4294967295) || !natural(g.nextId) || !natural(g.feedbackId)
      || !natural(g.revenueCents) || !natural(g.expenseCents)
      || !g.positions || typeof g.positions !== "object" || !g.priceHistory
      || !Array.isArray(g.cashHistory) || g.cashHistory.length < 2 || g.cashHistory.length > HISTORY
      || !g.cashHistory.every(x => natural(x))
      || !Array.isArray(g.offers) || !g.offers.length || !Array.isArray(g.transactions) || !g.transactions.length)
      return null;
    if (Object.keys(g.positions).some(t => !companies.some(c => c.ticker === t) || !natural(g.positions[t], MAX_SHARES))) return null;
    for (const c of companies) {
      const h = g.priceHistory[c.ticker];
      if (!Array.isArray(h) || h.length < 2 || h.length > HISTORY || !h.every(x => natural(x, MAX_PRICE) && x > 0)) return null;
    }
    if (g.offers.some(o => !o || typeof o.id !== "string" || typeof o.name !== "string"
      || typeof o.initials !== "string" || typeof o.message !== "string" || !natural(o.share, 100) || o.share < 1
      || !natural(o.amountCents) || !natural(o.success, 100) || !natural(o.createdHour) || !natural(o.expiresHour)
      || !["Pending","Accepted","Declined","Expired"].includes(o.status))) return null;
    if (g.transactions.some(t => !t || !natural(t.id) || !natural(t.hour) || typeof t.kind !== "string"
      || typeof t.description !== "string" || !signed(t.cashDelta) || !signed(t.debtDelta) || !natural(t.balance))) return null;
    if (g.nextId !== g.transactions[g.transactions.length - 1].id + 1 || g.transactions[g.transactions.length - 1].balance !== g.cashCents) return null;
    if(g.watchlist!==undefined&&(!Array.isArray(g.watchlist)||new Set(g.watchlist).size!==g.watchlist.length||g.watchlist.some(t=>!companies.some(c=>c.ticker===t))))return null;
    if(g.marketProfile!==undefined&&!['Steady','Standard','Dynamic'].includes(g.marketProfile))return null;
    if(g.finance!==undefined&&!validFinance(g.finance,g.hour,g.valuationCents))return null;
    if(g.simulation!==undefined&&!validSettings(g.simulation,g.hour))return null;
    if(g.openingOwnershipBps!==undefined&&(!natural(g.openingOwnershipBps,10000)||g.openingOwnershipBps<100||g.openingOwnershipBps%100!==0))return null;
    const oldSettings=g.simulation;
    const migratedSettings=oldSettings?{...oldSettings,targetCents:oldSettings.targetRevision===undefined&&oldSettings.targetCents===PRIOR_GOAL_CENTS?GOAL_CENTS:oldSettings.targetCents,targetRevision:1 as const}:simulationOf(g as GameState);
    const base = { ...g, simulation:migratedSettings,finance:g.finance??defaultFinance(), schema:3 as const, world:createWorld(g.hour,g.valuationCents,"MEMBER"), records:blankRecords(g.hour), feedback:"" };
    if (g.schema === 1) {
      base.world.highestLevel = memberLevel(base);
      base.world.rivals = base.world.rivals.map(r => ({ ...r,
        acquiredBps: Math.min(10000, g.offers.filter(o => o.status === "Accepted" && o.name === r.name).reduce((sum,o) => sum + o.share * 100, 0)) }));
      return initializeNetwork(syncMilestones({...base,records:createRecords(base)},false));
    }
    const w = g.world;
    if (!w || !natural(w.startedHour,g.hour) || !natural(w.reputation,100) || !natural(w.efficiencyBps,2500)
      || !natural(w.nextMessageId) || !["MEMBER","ESTABLISHED","EXECUTIVE","DIRECTOR","PRINCIPAL"].includes(w.highestLevel)
      || !Array.isArray(w.rivals) || w.rivals.length !== 5 || !Array.isArray(w.proposals) || !Array.isArray(w.messages)) return null;
    if (w.rivals.some(r => !r || typeof r.id !== "string" || typeof r.name !== "string" || typeof r.industry !== "string"
      || typeof r.style !== "string" || !natural(r.valuationCents) || !natural(r.netWorthCents) || !natural(r.portfolioCents)
      || !natural(r.reputation,100) || !natural(r.acquiredBps,10000))) return null;
    if (w.proposals.some(p => !p || typeof p.id !== "string" || typeof p.title !== "string" || typeof p.outcome !== "string"
      || !["Expansion","Efficiency","Acquisition","Review"].includes(p.kind)
      || !["Pending","Approved","Declined","Expired","Completed"].includes(p.status)
      || !natural(p.createdHour,g.hour) || !natural(p.expiresHour) || !natural(p.costCents)
      || !signed(p.minImpactBps) || p.minImpactBps < -10000 || p.minImpactBps > 0
      || !natural(p.maxImpactBps,10000) || !natural(p.durationHours,72)
      || (p.resolutionHour !== null && !natural(p.resolutionHour)))) return null;
    if (w.messages.some(m => !m || typeof m.id !== "string" || !natural(m.hour,g.hour) || typeof m.read !== "boolean"
      || !messageCategories.includes(m.category)
      || typeof m.sender !== "string" || typeof m.subject !== "string" || typeof m.body !== "string"
      || (m.proposalId !== undefined && !w.proposals.some(p => p.id === m.proposalId))
      || (m.ticker !== undefined && !companies.some(c => c.ticker === m.ticker)))) return null;
    if (new Set(w.messages.map(m=>m.id)).size !== w.messages.length || new Set(w.proposals.map(p=>p.id)).size !== w.proposals.length
      || w.nextMessageId !== w.messages.length + 1) return null;
    if(w.network!==undefined&&!validNetwork(w.network,w,g.hour))return null;
    if(w.messages.some(m=>(m.opportunityId!==undefined&&!w.network?.opportunities.some(o=>o.id===m.opportunityId))||(m.rivalId!==undefined&&!w.rivals.some(r=>r.id===m.rivalId))))return null;
    const migrated = { ...base, world:w };
    if (g.schema===2) return initializeNetwork(syncMilestones({...migrated,records:createRecords(migrated)},false));
    const r=g.records;
    if(!r||!natural(r.startedHour,g.hour)||!Array.isArray(r.snapshots)||!r.snapshots.length||!Array.isArray(r.statements)
      ||!Array.isArray(r.negotiations)||!Array.isArray(r.milestones))return null;
    const validSnapshot=(s:Snapshot)=>!!s&&natural(s.hour,g.hour)&&natural(s.txId,g.nextId-1)
      &&natural(s.cashCents)&&natural(s.debtCents)&&natural(s.valuationCents)&&natural(s.ownershipBps,10000)
      &&natural(s.portfolioCents,MAX_MONEY*2)&&natural(s.equityCents)&&Number.isSafeInteger(s.netWorthCents)
      &&(s.currencyCents===undefined||natural(s.currencyCents))&&s.netWorthCents===s.cashCents+s.portfolioCents+s.equityCents+(s.currencyCents??0)-s.debtCents&&natural(s.revenueCents)&&natural(s.expenseCents);
    if(r.snapshots[0].hour!==r.startedHour||r.snapshots.some((s,i)=>!validSnapshot(s)||s.hour!==r.startedHour+i*24))return null;
    if(r.statements.some(s=>!s||typeof s.id!=="string"||!["Daily","Weekly","Monthly"].includes(s.kind)
      ||!validSnapshot(s.opening)||!validSnapshot(s.closing)||s.closing.hour-s.opening.hour!==statementHours[s.kind]
      ||!natural(s.cashInCents,Number.MAX_SAFE_INTEGER)||!natural(s.cashOutCents,Number.MAX_SAFE_INTEGER)
      ||!Number.isSafeInteger(s.tradeFlowCents)||!Number.isSafeInteger(s.investmentChangeCents)||(s.currencyChangeCents!==undefined&&!Number.isSafeInteger(s.currencyChangeCents))
      ||!natural(s.equityProceedsCents,Number.MAX_SAFE_INTEGER)||!natural(s.repaymentCents,Number.MAX_SAFE_INTEGER)
      ||!natural(s.revenueCents)||!natural(s.expenseCents)||!natural(s.transactionCount)))return null;
    if(r.negotiations.some(n=>!n||!g.offers.some(o=>o.id===n.offerId)||!natural(n.originalShare,100)||n.originalShare<1
      ||!natural(n.originalCents)||!Array.isArray(n.rounds)||n.rounds.length<1||n.rounds.length>MAX_COUNTER_ROUNDS
      ||n.rounds.some((x,i)=>!x||!natural(x.requestedShare,25)||x.requestedShare<1||!natural(x.requestedCents)||x.requestedCents<100
        ||!natural(x.submittedHour,g.hour)||x.dueHour!==x.submittedHour+2
        ||!["Awaiting","Accepted terms","Revised terms","Rejected","Expired"].includes(x.status)
        ||(x.status==="Awaiting"&&(i!==n.rounds.length-1||x.dueHour<=g.hour))
        ||(["Accepted terms","Revised terms"].includes(x.status)
          ? !natural(x.responseShare,25)||x.responseShare!<1||!natural(x.responseCents)||x.responseCents!<1
          :x.responseShare!==null||x.responseCents!==null))))return null;
    if(r.milestones.some(m=>!m||typeof m.id!=="string"||typeof m.title!=="string"||typeof m.description!=="string"||!natural(m.hour,g.hour)))return null;
    if(new Set(r.statements.map(s=>s.id)).size!==r.statements.length
      ||new Set(r.negotiations.map(n=>n.offerId)).size!==r.negotiations.length
      ||new Set(r.milestones.map(m=>m.id)).size!==r.milestones.length)return null;
    if(w.messages.some(m=>(m.offerId!==undefined&&!g.offers.some(o=>o.id===m.offerId))||
      (m.reportId!==undefined&&!r.statements.some(s=>s.id===m.reportId))))return null;
    return initializeNetwork({...migrated,records:r});
  } catch { return null; }
}

// Consolidated business assets, not additional personal equity.
export function subsidiaryTotals(g:GameState) {
  return financeOf(g).subsidiaries.reduce((sum,s)=>({
    valueCents:sum.valueCents+s.valueCents,
    revenueCents:sum.revenueCents+(s.active?s.revenueCents:0),
    expenseCents:sum.expenseCents+(s.active?s.expenseCents:Math.ceil(s.expenseCents*.2)),
  }),{valueCents:0,revenueCents:0,expenseCents:0});
}
const MAX_UNITS=1_000_000_000;
export function currencyQuote(code:CurrencyCode,units:number,buy:boolean) {
  const c=currencyCatalog.find(x=>x.code===code);
  if(!c||!Number.isSafeInteger(units)||units<1||units>MAX_UNITS)return null;
  const gross=units*c.rateCents;
  const fee=Math.ceil(gross/200);
  return { gross,fee,net:buy?gross+fee:gross-fee };
}
export function debtOptions(g:GameState) {
  const f=financeOf(g),t=totals(g);
  const restructureFee=Math.min(g.cashCents,Math.ceil(g.debtCents*.02));
  const restructureRelief=Math.floor(g.debtCents*.12);
  const restructureAllowed=f.restructuredHour===null&&g.debtCents>t.assetsCents&&g.cashCents<g.debtCents*.15&&restructureRelief>0;
  const recoveryCash=250_000;
  const recoveryDebt=Math.min(g.debtCents,Math.floor(t.assetsCents*.75)+recoveryCash);
  return {restructureFee,restructureRelief,restructureAllowed,recoveryCash,recoveryDebt,
    recoveryAllowed:f.recoveryHour===null&&g.cashCents<=50_000&&t.netWorthCents<0&&recoveryDebt<g.debtCents&&g.cashCents+recoveryCash<=MAX_MONEY};
}
type ExtensionAction=Extract<Action,{type:"convert"|"subsidiary-buy"|"subsidiary-sell"|"subsidiary-toggle"|"debt-restructure"|"debt-recovery"}>;
function financialExtensionAction(g:GameState,a:ExtensionAction):GameState {
  const f=financeOf(g);
  if(a.type==="convert") {
    const q=currencyQuote(a.code,a.units,a.buy);
    if(!q)return feedback(g,"Enter a valid number of whole accounting units.");
    const owned=f.balances[a.code];
    if(a.buy&&(q.net>g.cashCents||owned+a.units>MAX_UNITS))return feedback(g,"Insufficient cash or unit limit.");
    if(!a.buy&&(owned<a.units||g.cashCents+q.net>MAX_MONEY))return feedback(g,"Insufficient units or account limit.");
    return feedback(record({...g,finance:{...f,balances:{...f.balances,[a.code]:owned+(a.buy?a.units:-a.units)}}},
      "Currency conversion",(a.buy?"USD to ":"Convert to USD: ")+a.code+" · "+a.units+" units · fee "+fmt(q.fee),a.buy?-q.net:q.net),"Conversion settled.");
  }
  if(a.type==="subsidiary-buy") {
    const c=subsidiaryCatalog.find(x=>x.id===a.id);
    if(!c||f.subsidiaries.some(x=>x.id===c.id)||g.ownershipBps===0||c.costCents>g.cashCents||g.valuationCents+c.costCents>MAX_MONEY)
      return feedback(g,"Acquisition unavailable or insufficient capital.");
    const sub:Subsidiary={id:c.id,name:c.name,industry:c.industry,valueCents:c.costCents,revenueCents:c.revenueCents,
      expenseCents:c.expenseCents,active:true,acquiredHour:g.hour};
    return feedback(record({...g,valuationCents:g.valuationCents+c.costCents,finance:{...f,subsidiaries:[...f.subsidiaries,sub]}},
      "Subsidiary acquisition",sub.name,-c.costCents),"Subsidiary acquired.");
  }
  if(a.type==="subsidiary-sell"||a.type==="subsidiary-toggle"){
    const sub=f.subsidiaries.find(x=>x.id===a.id);
    if(!sub||g.ownershipBps===0)return feedback(g,"This subsidiary is unavailable.");
    if(a.type==="subsidiary-toggle") return feedback(record({...g,finance:{...f,subsidiaries:f.subsidiaries.map(x=>x.id===sub.id?{...x,active:!x.active}:x)}},
      "Subsidiary operations",sub.name+" · "+(sub.active?"Paused":"Operating")),"Operating status updated.");
    const proceeds=Math.round(sub.valueCents*g.ownershipBps/10000);
    if(g.cashCents+proceeds>MAX_MONEY)return feedback(g,"Account limit reached.");
    return feedback(record({...g,valuationCents:g.valuationCents-sub.valueCents,finance:{...f,subsidiaries:f.subsidiaries.filter(x=>x.id!==a.id)}},
      "Subsidiary disposal",sub.name+" · owner-share proceeds",proceeds),"Subsidiary sold.");
  }
  const o=debtOptions(g);
  if(a.type==="debt-restructure"){
    if(!o.restructureAllowed)return feedback(g,"A restructuring offer is not available.");
    const next=reputation(record({...g,finance:{...f,restructuredHour:g.hour}},"Debt restructuring",
      "Lender relief; administration fee "+fmt(o.restructureFee),-o.restructureFee,-o.restructureRelief),-5);
    return feedback(tell(next,{category:"Corporate",sender:"Internal Credit Office",subject:"Restructuring completed",
      body:"Loan principal reduced by "+fmt(o.restructureRelief)+". Existing records preserved."}),"Restructuring settled.");
  }
  if(!o.recoveryAllowed)return feedback(g,"The insolvency recovery option is not available.");
  const next=reputation(record({...g,finance:{...f,recoveryHour:g.hour}},"Insolvency recovery",
    "Recovery plan; original company and existing records retained",o.recoveryCash,o.recoveryDebt-g.debtCents),-15);
  return feedback(tell(next,{category:"Corporate",sender:"Internal Credit Office",subject:"Recovery plan activated",
    body:"Operating capital restored and liabilities adjusted to "+fmt(o.recoveryDebt)+"."}),"Recovery plan settled.");
}
function validFinance(f:FinanceExtension,hour:number,valuation:number):boolean {
  const natural=(v:unknown,max=MAX_MONEY)=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0&&v<=max;
  if(!f||!f.balances||Object.keys(f.balances).length!==currencyCatalog.length
    ||currencyCatalog.some(c=>!natural(f.balances[c.code],MAX_UNITS))
    ||!Array.isArray(f.subsidiaries)
    ||(f.restructuredHour!==null&&!natural(f.restructuredHour,hour))
    ||(f.recoveryHour!==null&&!natural(f.recoveryHour,hour)))return false;
  if(f.subsidiaries.some(x=>!x||typeof x.id!=="string"||typeof x.name!=="string"||typeof x.industry!=="string"
    ||!natural(x.valueCents)||x.valueCents<1||!natural(x.revenueCents)||!natural(x.expenseCents)
    ||!natural(x.acquiredHour,hour)||typeof x.active!=="boolean"))return false;
  return new Set(f.subsidiaries.map(s=>s.id)).size===f.subsidiaries.length
    &&f.subsidiaries.reduce((n,s)=>n+s.valueCents,0)<=Math.max(0,valuation-100_000);
}

// Phase 3: independent fictional counterparties, business opportunities and world events.
export const frequencies=["Low","Normal","High"] as const;
export type Frequency=typeof frequencies[number];
export type OpportunityKind="Allocation"|"Contract"|"Partnership"|"Acquisition";
export type OpportunityStatus="Open"|"In progress"|"Completed"|"Declined"|"Expired"|"Taken";
export type Opportunity={
  id:string;kind:OpportunityKind;title:string;description:string;counterparty:string;
  createdHour:number;expiresHour:number;requiredCents:number;risk:"Low"|"Moderate"|"High";
  status:OpportunityStatus;completionHour:number|null;outcome:string;
  ticker?:string;quantity?:number;unitCents?:number;invoiceCents?:number;durationHours?:number;
  efficiencyBps?:number;revenueCents?:number;expenseCents?:number;claimedBy?:string;
};
export type MemberActivity={id:string;hour:number;rivalId:string;kind:string;description:string;ticker?:string;amountCents?:number};
export type WorldEvent={id:string;hour:number;category:MessageCategory;title:string;description:string;tickers:string[];rivalId?:string;opportunityId?:string};
export type RivalAccount={
  rivalId:string;owner:string;cashCents:number;positions:Record<string,number>;
  baselineValuationCents:number;baselineNetWorthCents:number;operatingEquityCents:number;
  acquisitions:string[];
};
export type NetworkState={
  startedHour:number;seed:number;nextOpportunityId:number;nextActivityId:number;nextEventId:number;
  baselineValuationCents:number;baselineNetWorthCents:number;lastRank:number;
  accounts:RivalAccount[];opportunities:Opportunity[];activities:MemberActivity[];events:WorldEvent[];
  frequency:{opportunities:Frequency;events:Frequency};notifications:Record<MessageCategory,boolean>;
};
const opportunityKinds:OpportunityKind[]=["Allocation","Contract","Partnership","Acquisition"];
const memberTickers=[["MFD","VNT","MRW"],["ORBT","NVA","APX"],["MFD","BWH","IVR"],["NSAI","OBS","HLX"],["MRG","MRW","PHM"]];
const memberOwners=["Member M-021","Member V-308","Member S-012","Member A-144","Member N-067"];
const sectors=[
  {name:"Technology",tickers:["NSAI","NVA","APX","OBS","HLX"]},
  {name:"Infrastructure",tickers:["MRW","IVR","VNT","PHM"]},
  {name:"Consumer and media",tickers:["CRWN","MRG","RDL"]},
  {name:"Aerospace",tickers:["ORBT","VGE"]},
  {name:"Financial services",tickers:["MFD","BWH"]},
];
function portfolioValue(g:GameState,a:RivalAccount){return Object.entries(a.positions).reduce((sum,[t,q])=>sum+priceOf(g,t)*q,0);}
function withNetwork(g:GameState,network:NetworkState):GameState{return {...g,world:{...g.world,network}};}
export function networkOf(g:GameState):NetworkState {
  if(g.world.network)return g.world.network;
  const accounts=g.world.rivals.map((r,i)=>{
    const positions:Record<string,number>={};let remaining=r.portfolioCents;
    const ticks=memberTickers[i]??memberTickers[4];
    ticks.forEach((t,k)=>{
      const price=priceOf(g,t),target=Math.floor(remaining/(ticks.length-k));
      if(price>0){const qty=Math.min(MAX_SHARES,Math.floor(target/price));if(qty>0){positions[t]=qty;remaining-=qty*price;}}
    });
    const cashCents=Math.min(MAX_MONEY,Math.round(r.netWorthCents*.20)+remaining);
    const portfolio=r.portfolioCents-remaining;
    return {rivalId:r.id,owner:memberOwners[i]??"Private member",cashCents,positions,baselineValuationCents:r.valuationCents,
      baselineNetWorthCents:r.netWorthCents,operatingEquityCents:r.netWorthCents-cashCents-portfolio-Math.round(g.valuationCents*r.acquiredBps/10000),acquisitions:[]};
  });
  return {startedHour:g.hour,seed:(g.rng^0x7f4a7c15)>>>0,nextOpportunityId:1,nextActivityId:1,nextEventId:1,
    baselineValuationCents:g.valuationCents,baselineNetWorthCents:totals(g).netWorthCents,
    lastRank:1+g.world.rivals.filter(r=>r.netWorthCents>totals(g).netWorthCents).length,
    accounts,opportunities:[],activities:[],events:[],frequency:{opportunities:g.difficulty==="Easy"?"High":g.difficulty==="Normal"?"Normal":"Low",events:"Normal"},
    notifications:Object.fromEntries(messageCategories.map(c=>[c,true])) as Record<MessageCategory,boolean>};
}
function markRivals(g:GameState):GameState {
  const n=networkOf(g);
  return {...g,world:{...g.world,rivals:g.world.rivals.map(r=>{
    const a=n.accounts.find(x=>x.rivalId===r.id);if(!a)return r;
    const portfolioCents=portfolioValue(g,a);
    const estimatedEquity=a.operatingEquityCents+Math.round((r.valuationCents-a.baselineValuationCents)*.65);
    const netWorthCents=clamp(estimatedEquity+a.cashCents+portfolioCents+Math.round(g.valuationCents*r.acquiredBps/10000),100_000,MAX_MONEY);
    return {...r,portfolioCents,netWorthCents};
  })}};
}
function initializeNetwork(g:GameState):GameState {
  if(g.world.network)return g;
  let next=markRivals(withNetwork(g,networkOf(g)));
  next=addOpportunity(next,"Contract");
  next=addOpportunity(next,"Allocation");
  for(const offer of next.offers.filter(o=>o.status==="Pending"&&o.expiresHour>next.hour&&!next.world.messages.some(m=>m.offerId===o.id))){
    next=tell(next,{category:"Investors",sender:offer.name,subject:"Equity acquisition terms available",body:"Review the existing equity purchase terms before their deadline.",offerId:offer.id});
  }
  return next;
}
export function visibleUnread(g:GameState) {
  const prefs=networkOf(g).notifications;
  return g.world.messages.filter(m=>!m.read&&prefs[m.category]).length;
}
export function pendingOpportunities(g:GameState) {return networkOf(g).opportunities.filter(o=>o.status==="Open"&&o.expiresHour>g.hour);}
function networkEvent(g:GameState,category:MessageCategory,title:string,description:string,opts:{tickers?:string[];rivalId?:string;opportunityId?:string;notify?:boolean}={}):GameState {
  const n=networkOf(g);
  const e:WorldEvent={id:"EV-"+n.nextEventId,hour:g.hour,category,title,description,tickers:opts.tickers??[],
    ...(opts.rivalId?{rivalId:opts.rivalId}:{}),...(opts.opportunityId?{opportunityId:opts.opportunityId}:{})};
  let next=withNetwork(g,{...n,nextEventId:n.nextEventId+1,events:[...n.events,e]});
  if(opts.notify!==false)next=tell(next,{category,sender:category==="Market"?"Research Desk":category==="Members"?"Member Register":category==="Opportunities"?"Private Opportunities Desk":"Network Register",
    subject:title,body:description,...(e.tickers[0]?{ticker:e.tickers[0]}:{}),...(e.rivalId?{rivalId:e.rivalId}:{}),...(e.opportunityId?{opportunityId:e.opportunityId}:{})});
  return next;
}
function noteMember(g:GameState,rivalId:string,kind:string,description:string,options:{ticker?:string;amountCents?:number}={}):GameState {
  const n=networkOf(g);
  return withNetwork(g,{...n,nextActivityId:n.nextActivityId+1,
    activities:[...n.activities,{id:"MA-"+n.nextActivityId,hour:g.hour,rivalId,kind,description,...options}]});
}
function updateAccount(g:GameState,a:RivalAccount):GameState {
  const n=networkOf(g);return withNetwork(g,{...n,accounts:n.accounts.map(x=>x.rivalId===a.rivalId?a:x)});
}
function settleRivalEquity(g:GameState,name:string,cashDelta:number,kind:string):GameState {
  const rival=g.world.rivals.find(r=>r.name===name);if(!rival)return g;
  const a=networkOf(g).accounts.find(x=>x.rivalId===rival.id);if(!a)return g;
  const next=updateAccount(g,{...a,cashCents:clamp(a.cashCents+cashDelta,0,MAX_MONEY)});
  return markRivals(noteMember(next,rival.id,kind,name+" · Blackwell equity · "+fmt(Math.abs(cashDelta)),{amountCents:Math.abs(cashDelta)}));
}
function setOpportunity(g:GameState,o:Opportunity):GameState {
  const n=networkOf(g);return withNetwork(g,{...n,opportunities:n.opportunities.map(x=>x.id===o.id?o:x)});
}
function addOpportunity(g:GameState,kind:OpportunityKind):GameState {
  const n=networkOf(g);
  if(pendingOpportunities(g).length>=4)return g;
  const seq=n.nextOpportunityId,id="OP-"+seq,member=g.world.rivals[(seq-1)%g.world.rivals.length];
  const createdHour=g.hour,expiresHour=g.hour+(kind==="Acquisition"?36:kind==="Allocation"?24:48);
  let o:Opportunity={id,kind,title:"",description:"",counterparty:member.name,createdHour,expiresHour,requiredCents:0,risk:"Moderate",status:"Open",completionHour:null,outcome:""};
  const base=Math.min(50_000_000,g.valuationCents);
  if(kind==="Allocation"){
    const c=companies[(seq*7+Math.floor(g.hour/6))%companies.length],price=Math.max(1,Math.round(priceOf(g,c.ticker)*.985)),quantity=clamp(Math.floor(base*.018/price),1,500);
    o={...o,title:c.name+" private allocation",description:"A fixed-price share allocation. The position remains exposed to market movements.",ticker:c.ticker,quantity,unitCents:price,requiredCents:price*quantity,risk:c.volatility>1.2?"High":"Moderate"};
  }else if(kind==="Contract"){
    const cost=clamp(Math.round(base*.025),50_000,2_500_000);
    o={...o,title:"Supply agreement · "+member.name,description:"Fund a defined service order. Its company invoice is settled after delivery during active play; your share follows your ownership at completion.",requiredCents:cost,invoiceCents:Math.round(cost*1.24),durationHours:8,risk:"Low"};
  }else if(kind==="Partnership"){
    o={...o,title:"Operations partnership · "+member.name,description:"A shared procurement project reduces core operating costs upon implementation, subject to the existing efficiency cap.",requiredCents:clamp(Math.round(base*.017),30_000,1_800_000),durationHours:10,efficiencyBps:250,risk:"Low"};
  }else{
    const cost=clamp(Math.round(base*.055),100_000,4_000_000);
    o={...o,title:"Regional Services Unit "+seq,description:"Purchase a separate operating subsidiary. Its book value is included in company valuation and operations flow through the central account. Other members may acquire it first.",requiredCents:cost,revenueCents:Math.round(cost*.0048),expenseCents:Math.round(cost*.0019),risk:"Moderate"};
  }
  let next=withNetwork(g,{...n,nextOpportunityId:seq+1,opportunities:[...n.opportunities,o]});
  return networkEvent(next,"Opportunities",o.title,o.description+" Required capital: "+fmt(o.requiredCents)+".",{opportunityId:o.id,tickers:o.ticker?[o.ticker]:[]});
}
export function opportunityIssue(g:GameState,o:Opportunity):string {
  if(o.status!=="Open"||o.expiresHour<=g.hour)return "This opportunity is no longer open.";
  if(o.requiredCents>g.cashCents)return "Insufficient operating capital.";
  if(o.kind==="Allocation"&&(!o.ticker||!o.quantity||(g.positions[o.ticker]??0)+o.quantity>MAX_SHARES))return "Position limit reached.";
  if(o.kind!=="Allocation"&&!g.ownershipBps)return "Company ownership is required.";
  if(o.kind==="Partnership"&&g.world.efficiencyBps>=2500)return "Operating efficiency is already at its limit.";
  if(o.kind==="Acquisition"&&g.valuationCents+o.requiredCents>MAX_MONEY)return "Company valuation limit reached.";
  return "";
}
function resolveOpportunity(g:GameState,id:string,accept:boolean):GameState {
  const o=networkOf(g).opportunities.find(x=>x.id===id);
  if(!o||o.status!=="Open"||o.expiresHour<=g.hour)return feedback(g,"This opportunity is no longer open.");
  if(!accept)return feedback(record(setOpportunity(g,{...o,status:"Declined",outcome:"Declined."}),"Opportunity declined",o.title),"Opportunity declined.");
  const issue=opportunityIssue(g,o);if(issue)return feedback(g,issue);
  let next=g;
  if(o.kind==="Allocation"){
    const t=o.ticker!,q=o.quantity!;
    next=record({...g,positions:{...g.positions,[t]:(g.positions[t]??0)+q}},"Buy",q+" shares of "+t,-o.requiredCents);
    next=setOpportunity(next,{...o,status:"Completed",outcome:"Allocation settled into your portfolio."});
  }else if(o.kind==="Acquisition"){
    const f=financeOf(g);
    const sub:Subsidiary={id:"opportunity-"+o.id,name:o.title,industry:"Business services",valueCents:o.requiredCents,
      revenueCents:o.revenueCents!,expenseCents:o.expenseCents!,active:true,acquiredHour:g.hour};
    next=record({...g,finance:{...f,subsidiaries:[...f.subsidiaries,sub]},valuationCents:g.valuationCents+o.requiredCents},"Subsidiary acquisition",o.title,-o.requiredCents);
    next=setOpportunity(reputation(next,1),{...o,status:"Completed",outcome:"Subsidiary added to company register."});
  }else{
    next=charge(g,"Opportunity funding",o.title,o.requiredCents);
    next=setOpportunity(next,{...o,status:"In progress",completionHour:g.hour+o.durationHours!,outcome:"Work in progress."});
  }
  next=networkEvent(next,"Opportunities",o.title+" · "+(o.kind==="Contract"||o.kind==="Partnership"?"accepted":"settled"),"The opportunity has been recorded in the central ledger.",{opportunityId:o.id,notify:false});
  return feedback(next,"Opportunity accepted.");
}
function completeOpportunities(g:GameState):GameState {
  let next=g;
  for(const o of networkOf(g).opportunities){
    if(o.status==="Open"&&o.expiresHour<=g.hour){
      next=setOpportunity(next,{...o,status:"Expired",outcome:"Offer deadline passed."});
      next=networkEvent(next,"Opportunities",o.title+" · expired","The deadline passed without an acceptance.",{opportunityId:o.id,notify:false});
    }else if(o.status==="In progress"&&o.completionHour!==null&&o.completionHour<=g.hour){
      let outcome:string;
      if(o.kind==="Contract"){
        const paid=Math.min(MAX_MONEY-next.cashCents,Math.round(o.invoiceCents!*next.ownershipBps/10000));
        next=record({...next,revenueCents:Math.min(MAX_MONEY,next.revenueCents+paid)},"Contract settlement",o.title,paid);
        outcome="Service delivered. Owner-share revenue: "+fmt(paid)+".";
      }else{
        const prior=next.world.efficiencyBps,efficiencyBps=Math.min(2500,prior+o.efficiencyBps!);
        next=record({...next,world:{...next.world,efficiencyBps}},"Partnership completed",o.title);
        outcome="Core operating cost reduction increased by "+((efficiencyBps-prior)/100).toFixed(2)+" percentage points.";
      }
      next=setOpportunity(reputation(next,2),{...o,status:"Completed",outcome});
      next=networkEvent(next,"Opportunities",o.title+" · completed",outcome,{opportunityId:o.id});
    }
  }
  return next;
}
function rivalTrade(g:GameState,r:Rival,index:number,random:()=>number):GameState {
  const a=networkOf(g).accounts.find(x=>x.rivalId===r.id);if(!a)return g;
  const buyBias=[.52,.70,.55,.72,.58][index]??.55;
  const owned=Object.keys(a.positions).filter(t=>a.positions[t]>0);
  const buy=owned.length===0||random()<buyBias;
  const preferred=memberTickers[index]??memberTickers[4];
  const t=buy?preferred[Math.floor(random()*preferred.length)]:owned[Math.floor(random()*owned.length)];
  const price=priceOf(g,t);
  if(!price)return g;
  const budget=Math.floor(a.cashCents*([.012,.045,.02,.038,.025][index]??.02));
  const qty=buy?Math.min(MAX_SHARES-(a.positions[t]??0),Math.floor(budget/price),Math.floor(a.cashCents/price)):
    Math.min(a.positions[t],Math.max(1,Math.floor(a.positions[t]*.035)));
  if(qty<=0||(!buy&&a.cashCents+qty*price>MAX_MONEY))return g;
  const next=updateAccount(g,{...a,cashCents:a.cashCents+(buy?-1:1)*qty*price,positions:{...a.positions,[t]:(a.positions[t]??0)+(buy?qty:-qty)}});
  const movement=(buy?1:-1)*Math.min(.003,qty/300000);
  const changed=clamp(Math.round(price*(1+movement)),1,MAX_PRICE);
  return noteMember({...next,priceHistory:{...next.priceHistory,[t]:append(next.priceHistory[t],changed)}},r.id,buy?"Stock purchase":"Stock sale",r.name+" "+(buy?"purchased ":"sold ")+qty+" shares of "+t+".",{ticker:t,amountCents:qty*price});
}
function rivalAcquisition(g:GameState,random:()=>number):GameState {
  const o=pendingOpportunities(g).find(x=>x.kind==="Acquisition"&&g.hour-x.createdHour>=12);
  if(!o)return g;
  const candidates=g.world.rivals.filter(r=>(networkOf(g).accounts.find(a=>a.rivalId===r.id)?.cashCents??0)>=o.requiredCents);
  if(!candidates.length)return g;
  const r=candidates.find(x=>x.id==="vortex")??candidates[Math.floor(random()*candidates.length)];
  const a=networkOf(g).accounts.find(x=>x.rivalId===r.id)!;
  let next=updateAccount(g,{...a,cashCents:a.cashCents-o.requiredCents,acquisitions:[...a.acquisitions,o.title]});
  next={...next,world:{...next.world,rivals:next.world.rivals.map(x=>x.id===r.id?{...x,valuationCents:Math.min(MAX_MONEY,x.valuationCents+o.requiredCents),reputation:Math.min(100,x.reputation+2)}:x)}};
  next=setOpportunity(next,{...o,status:"Taken",claimedBy:r.name,outcome:r.name+" acquired this unit first."});
  next=noteMember(next,r.id,"Acquisition",r.name+" acquired "+o.title+".",{amountCents:o.requiredCents});
  return networkEvent(next,"Members","Competing acquisition",r.name+" acquired "+o.title+"; the listing is closed.",{rivalId:r.id,opportunityId:o.id});
}
function independentExpansion(g:GameState,random:()=>number):GameState {
  const r=g.world.rivals[Math.floor(random()*g.world.rivals.length)];
  const a=networkOf(g).accounts.find(x=>x.rivalId===r.id);if(!a)return g;
  const capacity=Math.min(a.cashCents,MAX_MONEY-r.valuationCents);
  const cost=Math.min(capacity,Math.round(r.valuationCents*.006));
  if(cost<100_000)return g;
  const name=r.name+" operations expansion "+gameTime(g.hour);
  let next=updateAccount(g,{...a,cashCents:a.cashCents-cost,acquisitions:[...a.acquisitions,name]});
  next={...next,world:{...next.world,rivals:next.world.rivals.map(x=>x.id===r.id?{...x,valuationCents:x.valuationCents+cost,reputation:Math.min(100,x.reputation+1)}:x)}};
  next=noteMember(next,r.id,"Business expansion",name,{amountCents:cost});
  return networkEvent(next,"Members",r.name+" expands operations",r.name+" committed "+fmt(cost)+" of its own capital to an operating unit.",{rivalId:r.id});
}
function rankChange(g:GameState):GameState {
  const n=networkOf(g);
  const rank=1+g.world.rivals.filter(r=>r.netWorthCents>totals(g).netWorthCents).length;
  if(rank===n.lastRank)return g;
  return networkEvent(withNetwork(g,{...n,lastRank:rank}),"Members","Member standings updated","Your net-worth rank changed from #"+n.lastRank+" to #"+rank+".");
}
export function memberPerformance(g:GameState,id:string) {
  const n=networkOf(g),r=g.world.rivals.find(x=>x.id===id),a=n.accounts.find(x=>x.rivalId===id);
  const valuation=id==="you"?g.valuationCents:r?.valuationCents??0,worth=id==="you"?totals(g).netWorthCents:r?.netWorthCents??0;
  const baseVal=id==="you"?n.baselineValuationCents:a?.baselineValuationCents??valuation,baseNet=id==="you"?n.baselineNetWorthCents:a?.baselineNetWorthCents??worth;
  return {growthBps:Math.round((valuation-baseVal)/Math.max(1,baseVal)*10000),
    performanceBps:Math.round((worth-baseNet)/Math.max(1_000_000,Math.abs(baseNet))*10000)};
}
export function exposureRating(g:GameState) {
  const recent=g.transactions.filter(t=>t.hour>=Math.max(0,g.hour-24)&&["Buy","Sell","Equity sale","Equity buyback","Subsidiary acquisition","Loan draw","Currency conversion","Opportunity funding"].includes(t.kind));
  const score=recent.reduce((n,t)=>n+Math.max(1,Math.min(25,Math.round(Math.abs(t.cashDelta)/Math.max(100_000,g.valuationCents)*100))),0);
  const adjusted=score*simulationOf(g).exposureSensitivity/100;
  return adjusted>=75?"CRITICAL":adjusted>=45?"HIGH":adjusted>=20?"ELEVATED":"LOW";
}
function advanceNetwork(g:GameState,previous:GameState):GameState {
  let next=completeOpportunities(g),n=networkOf(next),seed=n.seed;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const age=g.hour-n.startedHour;
  if(age<=0)return next;
  // Preserve existing company reviews and corporate bulletins in the structured event log.
  for(const m of g.world.messages.slice(previous.world.messages.length)){
    if(!["Corporate","Market","Members","Compliance","Investors"].includes(m.category)||m.opportunityId)continue;
    next=networkEvent(next,m.category,m.subject,m.body,{tickers:m.ticker?[m.ticker]:[],notify:false});
  }
  if(age%6===0){
    for(const [i,r] of next.world.rivals.entries())next=rivalTrade(next,r,i,random);
    if(age%12===0)next=rivalAcquisition(next,random);
    if(age%48===0)next=independentExpansion(next,random);
  }
  n=networkOf(next);
  const oppInterval=n.frequency.opportunities==="High"?12:n.frequency.opportunities==="Normal"?24:48;
  if(age%oppInterval===0){
    const kind=opportunityKinds[(n.nextOpportunityId-1)%opportunityKinds.length];
    next=addOpportunity(next,kind);
  }
  const eventInterval=n.frequency.events==="High"?12:n.frequency.events==="Normal"?24:48;
  if(age%eventInterval===0){
    const sector=sectors[Math.floor(random()*sectors.length)],positive=random()<(simulationOf(g).mode==="Custom"?simulationOf(g).marketFavorability/100:g.difficulty==="Easy"?.75:g.difficulty==="Normal"?.55:g.difficulty==="Hard"?.4:.3);
    const change=(.012+random()*.032)*(positive?1:-1);
    const history={...next.priceHistory};
    for(const ticker of sector.tickers){
      const old=priceOf(next,ticker),price=clamp(Math.round(old*(1+change*(.75+random()*.5))),1,MAX_PRICE);
      history[ticker]=append(history[ticker],price);
    }
    next=networkEvent({...next,priceHistory:history},"Market",sector.name+(positive?" demand update":" sector disruption"),
      sector.tickers.join(", ")+" repriced after an industry development. Sector movement: "+(change>0?"+":"")+(change*100).toFixed(2)+"%.",{tickers:sector.tickers});
  }
  // Large fictional activity can trigger a formal in-world review, not evasion or anonymity functionality.
  if(age%24===0&&["HIGH","CRITICAL"].includes(exposureRating(next))&&!next.world.proposals.some(p=>p.kind==="Review"&&p.status==="Pending")&&
    !next.world.proposals.some(p=>p.kind==="Review"&&g.hour-p.createdHour<48)){
    next={...next,world:proposalMessage(next.world,newProposal(g.hour,next.valuationCents,"Review"),g.hour)};
  }
  next=markRivals(next);
  if(age%6===0)next=rankChange(next);
  return withNetwork(next,{...networkOf(next),seed});
}
function validNetwork(n:NetworkState,w:WorldState,hour:number):boolean {
  const int=(x:unknown,min=0,max=MAX_MONEY)=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=min&&x<=max;
  const str=(x:unknown)=>typeof x==="string";
  const ticker=(t:unknown)=>typeof t==="string"&&companies.some(c=>c.ticker===t);
  const rival=(id:unknown)=>w.rivals.some(r=>r.id===id);
  if(!n||!int(n.startedHour,0,hour)||!int(n.seed,0,4294967295)||!int(n.baselineValuationCents)||!int(n.baselineNetWorthCents,-MAX_MONEY*3,MAX_MONEY*4)||
    !int(n.lastRank,1,6)||!n.frequency||!frequencies.includes(n.frequency.opportunities)||!frequencies.includes(n.frequency.events)||
    !n.notifications||messageCategories.some(c=>typeof n.notifications[c]!=="boolean")||!Array.isArray(n.accounts)||n.accounts.length!==w.rivals.length||
    !Array.isArray(n.opportunities)||!Array.isArray(n.activities)||!Array.isArray(n.events))return false;
  if(new Set(n.accounts.map(a=>a?.rivalId)).size!==w.rivals.length||n.accounts.some(a=>!a||!rival(a.rivalId)||!str(a.owner)||!int(a.cashCents)||
    !int(a.baselineValuationCents)||!int(a.baselineNetWorthCents)||!int(a.operatingEquityCents,-MAX_MONEY*4,MAX_MONEY*4)||!a.positions||typeof a.positions!=="object"||Array.isArray(a.positions)||
    Object.entries(a.positions).some(([t,q])=>!ticker(t)||!int(q,0,MAX_SHARES))||!Array.isArray(a.acquisitions)||!a.acquisitions.every(str)))return false;
  if(n.nextOpportunityId!==n.opportunities.length+1||n.nextActivityId!==n.activities.length+1||n.nextEventId!==n.events.length+1)return false;
  if(n.opportunities.some((o,i)=>!o||o.id!=="OP-"+(i+1)||!opportunityKinds.includes(o.kind)||!str(o.title)||!str(o.description)||!str(o.counterparty)||!int(o.createdHour,0,hour)||
    !int(o.expiresHour,o.createdHour+1)||!int(o.requiredCents,1)||!["Low","Moderate","High"].includes(o.risk)||!["Open","In progress","Completed","Declined","Expired","Taken"].includes(o.status)||!str(o.outcome)||
    (o.completionHour!==null&&!int(o.completionHour,o.createdHour))||(o.status==="In progress"&&(!["Contract","Partnership"].includes(o.kind)||o.completionHour===null||o.completionHour<=hour))||
    (o.status==="Open"&&o.expiresHour<=hour)||(o.status==="Taken"&&!str(o.claimedBy))||
    (o.kind==="Allocation"&&(!ticker(o.ticker)||!int(o.quantity,1,MAX_SHARES)||!int(o.unitCents,1,MAX_PRICE)||o.requiredCents!==o.quantity!*o.unitCents!))||
    (o.kind==="Contract"&&(!int(o.invoiceCents,1)||!int(o.durationHours,1,72)))||
    (o.kind==="Partnership"&&(!int(o.efficiencyBps,1,2500)||!int(o.durationHours,1,72)))||
    (o.kind==="Acquisition"&&(!int(o.revenueCents)||!int(o.expenseCents)))))return false;
  if(n.activities.some((a,i)=>!a||a.id!=="MA-"+(i+1)||!int(a.hour,0,hour)||!rival(a.rivalId)||!str(a.kind)||!str(a.description)||(a.ticker!==undefined&&!ticker(a.ticker))||(a.amountCents!==undefined&&!int(a.amountCents))))return false;
  if(n.events.some((e,i)=>!e||e.id!=="EV-"+(i+1)||!int(e.hour,0,hour)||!messageCategories.includes(e.category)||!str(e.title)||!str(e.description)||
    !Array.isArray(e.tickers)||!e.tickers.every(ticker)||(e.rivalId!==undefined&&!rival(e.rivalId))||(e.opportunityId!==undefined&&!n.opportunities.some(o=>o.id===e.opportunityId))))return false;
  return true;
}
