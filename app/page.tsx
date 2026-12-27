
"use client";

import { useEffect, useRef, useState } from "react";
import Arcade from "./arcade";
import AttractionIcon from "./attraction-icon";
import Jester from "./jester";
import type { Room } from "../game/puzzles";
import { applyAction, companies, difficulties, gameTime, loadGame,
  memberLevel, newGame, priceOf as enginePriceOf, SAVE_KEY, totals, negotiationFor, portfolioBreakdown, currentStatement, loanCapacity, investorHoldings, buybackCost, currencyCatalog, currencyQuote, financeOf, subsidiaryCatalog, subsidiaryTotals, debtOptions, networkOf, pendingOpportunities, opportunityIssue, visibleUnread, messageCategories, frequencies, memberPerformance, exposureRating, simulationOf, simulationModes, simulationSpeeds, stepMs, restartCompany, campaignProgress, challengeProgress, challenges, customFields } from "../game/engine";
import type { Action, Difficulty, GameState, Offer, Statement, StatementKind, CurrencyCode, MessageCategory, Frequency, SimulationMode, SimulationSpeed, CustomField, OpeningTerms } from "../game/engine";

type Page = "overview" | "stocks" | "casino" | "deals" | "bank";

const attractions = [
  { name: "Crash", description: "React to the changing line", style: "jester-room" },
  { name: "Minefield", description: "Memorize the stars", style: "mirror-room" },
  { name: "Reflex", description: "React to the number", style: "tent-room" },
  { name: "Cipher", description: "Deduce the arrangement", style: "clock-room" },
];

const fonts = [
  "Georgia, serif",
  "Impact, sans-serif",
  "Courier New, monospace",
  "Arial Black, sans-serif",
  "Times New Roman, serif",
  "Verdana, sans-serif",
];

function money(n: number, decimals = 0) {
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function Ransom({ text }: { text: string }) {
  return (
    <span className="ransom" aria-label={text}>
      {text.split("").map((char, i) => (
        <span
          aria-hidden="true"
          key={i}
          className={`ransom-letter paper-${i % 4}`}
          style={{
            "--letter-font": fonts[i % fonts.length],
            "--tilt": `${((i * 7) % 13) - 6}deg`,
            "--offset": `${((i * 3) % 7) - 3}px`,
          } as React.CSSProperties}
        >
          {char === " " ? "\u00a0" : char}
        </span>
      ))}
    </span>
  );
}

function StockArrows() {
  return <div className="stock-arrows" aria-hidden="true">
    {Array.from({length: 12}, (_, i) => <svg key={i} viewBox="0 0 600 340" style={{"--lane": `${(i-5)*65}px`, animationDelay: `${-i*.38}s`} as React.CSSProperties}>
      <path d="M-40 310 L65 230 L105 255 L185 175 L225 200 L305 120 L345 145 L425 65 L465 90 L550 5" fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
      <path d="M508 5 L550 5 L550 47" fill="none" stroke="currentColor" strokeWidth="5" />
    </svg>)}
  </div>;
}

function PracticeArt() {
  return (
    <div className="dice-art" aria-hidden="true">
      <div className="die die-one">⚄</div>
      <div className="die die-two">⚂</div>
    </div>
  );
}

function CodeRain() {
  const words = [
    "EQUITY", "ACQUIRE", "CONTRACT", "CAPITAL",
    "OFFER", "ASSET", "TRANSFER", "MERGER",
  ];

  return (
    <div className="code-rain" aria-hidden="true">
      {Array.from({ length: 28 }, (_, row) => (
        <div key={row} className="code-line">
          {Array.from({ length: 6 }, (_, col) => (
            <span
              key={col}
              className={(row + col * 3) % 7 === 0 ? "hidden-word" : ""}
            >
              {(row + col * 3) % 7 === 0
                ? words[(row + col) % words.length]
                : ((row + 17) * (col + 37) * 73471)
                    .toString(36).toUpperCase().padEnd(8, "X")}
              {" "}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}


function Chart({ values, large = false }: {
  values: number[];
  large?: boolean;
}) {
  const low=Math.min(...values),high=Math.max(...values);
  const padding=Math.max((high-low)*.025,Math.max(Math.abs(low),Math.abs(high))*.003,.01);
  const min=low-padding,max=high+padding;
  const color = values[values.length - 1] >= values[0]
    ? "#65ba8d" : "#dc7b7b";

  const points = values.map((v, i) => ({
    x: 12 + i / Math.max(1,values.length - 1) * 690,
    y: 220 - (v - min) / (max - min || 1) * 200,
  }));

  const line = points.map(p => `${p.x},${p.y}`).join(" ");

  return (
    <div className={`chart ${large ? "large-chart" : ""}`}>
      <svg viewBox="0 0 800 250" preserveAspectRatio="none">
        {[20, 70, 120, 170, 220].map((y, i) => (
          <g key={y}>
            <line x1="0" x2="715" y1={y} y2={y}
              stroke="currentColor" opacity=".1" />
            {large && (
              <text x="725" y={y + 4} fontSize="11" fill="currentColor">
                {money(max - (max - min) * i / 4, 2)}
              </text>
            )}
          </g>
        ))}
        <polygon points={`12,240 ${line} 702,240`}
          fill={color} opacity=".09" />
        <polyline pathLength="1" points={line} fill="none" stroke={color}
          strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
        {large && points.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="2" fill={color} />
        ))}
      </svg>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="metric">
      <span className="label">{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function NegotiationPanel({ game, offer, dispatch }: { game:GameState; offer:Offer; dispatch:(action:Action)=>void }) {
  const negotiation=negotiationFor(game,offer.id);
  const latest=negotiation?.rounds[negotiation.rounds.length-1];
  const [share,setShare]=useState(String(offer.share));
  const [amount,setAmount]=useState((offer.amountCents/100).toFixed(2));
  const [expanded,setExpanded]=useState(false);
  const awaiting=latest?.status==="Awaiting";
  const rounds=negotiation?.rounds.length??0;
  const eligible=offer.status==="Pending"&&!awaiting&&rounds<3&&game.hour+2<offer.expiresHour&&game.ownershipBps>=100;
  if(!negotiation&&!eligible)return null;
  return (
    <div className="negotiation-panel">
      {negotiation && <>
        <div className="label">Negotiation record · {rounds}/3 rounds</div>
        <p>Original terms: {negotiation.originalShare}% · {money(negotiation.originalCents/100,2)}</p>
        {negotiation.rounds.map((r,i)=><div key={i} className="negotiation-round">
          <div><strong>Round {i+1}</strong><span>{r.status}</span></div>
          <p>Requested: {r.requestedShare}% · {money(r.requestedCents/100,2)}</p>
          {r.responseShare!==null&&r.responseCents!==null&&<p>Response: {r.responseShare}% · {money(r.responseCents/100,2)}</p>}
          {r.status==="Awaiting"&&<small>Expected {gameTime(r.dueHour)} · ownership unchanged</small>}
        </div>)}
      </>}
      {eligible&&<button className="back counter-toggle" type="button" onClick={()=>{setExpanded(v=>!v);setShare(String(offer.share));setAmount((offer.amountCents/100).toFixed(2));}}>{expanded?"Close counteroffer":"Make counteroffer"}</button>}
      {eligible&&expanded&&(
        <form className="counter-form" onSubmit={e=>{
          e.preventDefault();
          const cents=/^\d+(\.\d{1,2})?$/.test(amount)?Math.round(Number(amount)*100):NaN;
          dispatch({type:"counter",id:offer.id,share:Number(share),cents});
          if(Number.isSafeInteger(cents)&&cents>=100&&Number.isSafeInteger(Number(share))&&Number(share)>=1&&Number(share)*100<=game.ownershipBps)setExpanded(false);
        }}>
          <label>Proposed ownership (%)<input type="number" value={share} min="1" max={Math.min(25,Math.floor(game.ownershipBps/100))} step="1" required onChange={e=>setShare(e.target.value)}/></label>
          <label>Requested amount (USD)<input type="number" value={amount} min="1" step=".01" required onChange={e=>setAmount(e.target.value)}/></label>
          <button type="submit" className="action">Send counteroffer</button>
          <p className="muted">Response in two game hours. No equity transfers until a final agreement is accepted.</p>
        </form>
      )}
      {awaiting&&<p className="muted">Awaiting the investor’s response.</p>}
      {offer.status==="Pending"&&rounds>=3&&!awaiting&&<p className="muted">Negotiation limit reached. Accept or decline the latest open terms.</p>}
    </div>
  );
}

function CurrencyPanel({game,dispatch}:{game:GameState;dispatch:(a:Action)=>void}) {
  const [code,setCode]=useState<CurrencyCode>("XCR");
  const [units,setUnits]=useState("100");
  const [buy,setBuy]=useState(true);
  const f=financeOf(game);
  const quote=currencyQuote(code,Number(units),buy);
  const valid=!!quote&&(buy?quote.net<=game.cashCents:Number(units)<=f.balances[code]);
  return <section className="panel account-controls">
    <div className="finance-section-head"><div><div className="label">Internal accounting</div><h2>Currency accounts</h2></div>
      <strong>{money(totals(game).currencyCents/100,2)}</strong></div>
    <p className="muted">Invented accounting units, fixed conversion rates, 0.5% fee. No external currencies or accounts.</p>
    {currencyCatalog.map(c=><div className="account-row" key={c.code}><div><strong>{c.code} · {c.name}</strong><p>{f.balances[c.code].toLocaleString()} units · 1 unit = {money(c.rateCents/100,2)}</p></div>
      <strong>{money(f.balances[c.code]*c.rateCents/100,2)}</strong></div>)}
    <form className="repay-form" onSubmit={e=>{e.preventDefault();if(!valid||!quote)return;
      if(window.confirm((buy?"Convert from USD to ":"Convert into USD from ")+code+"? "+money(quote.net/100,2)+" will be "+(buy?"deducted from":"credited to")+" your account.")) dispatch({type:"convert",code,units:Number(units),buy});}}>
      <div className="settings-row"><label htmlFor="currency-code">Account</label><select id="currency-code" value={code} onChange={e=>setCode(e.target.value as CurrencyCode)}>
        {currencyCatalog.map(c=><option key={c.code} value={c.code}>{c.code}</option>)}</select>
        <label htmlFor="currency-direction">Direction</label><select id="currency-direction" value={buy?"buy":"sell"} onChange={e=>setBuy(e.target.value==="buy")}>
          <option value="buy">USD → selected unit</option><option value="sell">Selected unit → USD</option></select></div>
      <label htmlFor="currency-units">Whole units</label><div className="control-row"><input id="currency-units" type="number" min="1" max="1000000000" step="1" value={units} onChange={e=>setUnits(e.target.value)} required/>
        <button className="action" disabled={!valid}>Confirm conversion</button></div>
      <div className="metric-grid"><Metric label="Conversion fee" value={quote?money(quote.fee/100,2):"—"}/>
        <Metric label={buy?"Total USD cost":"Net USD received"} value={quote?money(quote.net/100,2):"—"}/></div>
    </form>
  </section>;
}
function SubsidiaryPanel({game,dispatch}:{game:GameState;dispatch:(a:Action)=>void}) {
  const f=financeOf(game),t=subsidiaryTotals(game);
  return <section className="panel account-controls">
    <div className="finance-section-head"><div><div className="label">Corporate register</div><h2>Subsidiaries</h2></div><strong>{f.subsidiaries.length} owned</strong></div>
    <div className="metric-grid"><Metric label="Consolidated subsidiary value" value={money(t.valueCents/100,2)}/>
      <Metric label="Your operating income / hour" value={money((t.revenueCents-t.expenseCents)*game.ownershipBps/1000000,2)}/></div>
    <p className="muted">Subsidiary assets are included in company valuation. Operating profit and sale proceeds flow to your balance in proportion to your ownership.</p>
    {f.subsidiaries.length===0&&<p className="muted">You do not own any subsidiaries yet.</p>}
    {f.subsidiaries.map(x=><div className="account-row subsidiary-row" key={x.id}>
      <div><strong>{x.name}</strong><p>{x.industry} · {x.active?"Operating":"Paused"} · Book value {money(x.valueCents/100,2)}</p>
        <p>Revenue {money((x.active?x.revenueCents:0)/100,2)} / hour · Costs {money((x.active?x.expenseCents:Math.ceil(x.expenseCents*.2))/100,2)} / hour</p></div>
      <div className="control-row"><button className="back" disabled={!game.ownershipBps} onClick={()=>dispatch({type:"subsidiary-toggle",id:x.id})}>{x.active?"Pause":"Resume"}</button>
        <button className="back" disabled={!game.ownershipBps} onClick={()=>{if(window.confirm("Sell "+x.name+" for your ownership share of its book value?"))dispatch({type:"subsidiary-sell",id:x.id});}}>Sell</button></div></div>)}
    <h2>Available acquisitions</h2>
    {subsidiaryCatalog.map(c=><div className="account-row subsidiary-row" key={c.id}><div><strong>{c.name}</strong><p>{c.industry} · Cost {money(c.costCents/100,2)}</p>
      <p>Revenue {money(c.revenueCents/100,2)} · Expenses {money(c.expenseCents/100,2)} per game hour</p></div>
      <button className="back" disabled={f.subsidiaries.some(x=>x.id===c.id)||game.cashCents<c.costCents||!game.ownershipBps}
        onClick={()=>{if(window.confirm("Acquire "+c.name+" for "+money(c.costCents/100,2)+"?"))dispatch({type:"subsidiary-buy",id:c.id});}}>{f.subsidiaries.some(x=>x.id===c.id)?"Owned":"Acquire"}</button></div>)}
  </section>;
}
function DebtRecoveryPanel({game,dispatch}:{game:GameState;dispatch:(a:Action)=>void}) {
  const d=debtOptions(game),f=financeOf(game);
  return <section className="panel account-controls"><div className="finance-section-head"><div><div className="label">Credit office</div><h2>Financial recovery</h2></div></div>
    <p className="muted">Recovery options for distressed companies. Each option can be used once; neither erases financial history.</p>
    <div className="account-row subsidiary-row"><div><strong>Restructure debt</strong><p>{f.restructuredHour!==null?"Completed "+gameTime(f.restructuredHour):d.restructureAllowed?"Offer available · Principal relief "+money(d.restructureRelief/100,2)+" · Fee "+money(d.restructureFee/100,2)+" · Reputation −5":"Available when liabilities exceed assets and cash is below 15% of debt."}</p></div>
      <button className="back" disabled={!d.restructureAllowed} onClick={()=>{if(window.confirm("Accept debt restructuring and the stated fee?"))dispatch({type:"debt-restructure"});}}>Restructure</button></div>
    <div className="account-row subsidiary-row"><div><strong>Insolvency recovery</strong><p>{f.recoveryHour!==null?"Completed "+gameTime(f.recoveryHour):d.recoveryAllowed?"Operating capital "+money(d.recoveryCash/100,2)+" · Remaining debt "+money(d.recoveryDebt/100,2)+" · Reputation −15":"Available in insolvency with $500 or less in cash when the recovery plan can reduce debt."}</p></div>
      <button className="back" disabled={!d.recoveryAllowed} onClick={()=>{if(window.confirm("Accept the recovery plan? Your company, assets and history will be retained."))dispatch({type:"debt-recovery"});}}>Accept recovery</button></div>
  </section>;
}

function csvDownload(name:string,rows:(string|number)[][]) {
  const csv=rows.map(row=>row.map(cell=>typeof cell==="number"?String(cell):'"'+cell.replace(/"/g,'""')+'"').join(",")).join("\r\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
  const anchor=document.createElement("a");
  anchor.href=url;anchor.download=name;document.body.appendChild(anchor);anchor.click();anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function exportStatement(s:Statement) {
  csvDownload("blackwell-"+s.kind.toLowerCase()+"-"+s.closing.hour+".csv",[
    ["Statement",s.kind],["Period start (game hour)",s.opening.hour],["Period end (game hour)",s.closing.hour],
    ["Metric","Opening USD","Closing USD"],
    ["Net worth",s.opening.netWorthCents/100,s.closing.netWorthCents/100],
    ["Cash",s.opening.cashCents/100,s.closing.cashCents/100],
    ["Debt",s.opening.debtCents/100,s.closing.debtCents/100],
    ["Company valuation",s.opening.valuationCents/100,s.closing.valuationCents/100],
    ["Owned equity",s.opening.equityCents/100,s.closing.equityCents/100],
    ["Portfolio",s.opening.portfolioCents/100,s.closing.portfolioCents/100],
    ["Internal currency balances",(s.opening.currencyCents??0)/100,(s.closing.currencyCents??0)/100],
    ["Ownership %",s.opening.ownershipBps/100,s.closing.ownershipBps/100],
    ["Period flows","Amount"],
    ["Cash inflows USD",s.cashInCents/100],["Cash outflows USD",s.cashOutCents/100],
    ["Business revenue USD",s.revenueCents/100],["Business expenses USD",s.expenseCents/100],
    ["Investment performance USD",s.investmentChangeCents/100],["Internal conversion costs USD",(s.currencyChangeCents??0)/100],["Equity sale proceeds USD",s.equityProceedsCents/100],
    ["Loan repayments USD",s.repaymentCents/100],["Ledger entries",s.transactionCount],
  ]);
}
function StatementPanel({ game,kind,selected,onKind,onSelected }: {
  game:GameState;kind:StatementKind;selected:string;onKind:(kind:StatementKind)=>void;onSelected:(id:string)=>void;
}) {
  const archive=game.records.statements.filter(s=>s.kind===kind).slice().reverse();
  const statement=archive.find(s=>s.id===selected)??currentStatement(game,kind);
  const a=statement.opening,b=statement.closing;
  const change=b.netWorthCents-a.netWorthCents;
  const netHistory=[...game.records.snapshots.map(s=>s.netWorthCents/100),totals(game).netWorthCents/100].slice(-60);
  const rows:[string,number,number][]=[
    ["Net worth",a.netWorthCents,b.netWorthCents],["Cash",a.cashCents,b.cashCents],
    ["Outstanding debt",a.debtCents,b.debtCents],["Company valuation",a.valuationCents,b.valuationCents],
    ["Your business equity",a.equityCents,b.equityCents],["Investment portfolio",a.portfolioCents,b.portfolioCents],["Internal currency balances",a.currencyCents??0,b.currencyCents??0],
  ];
  return (
    <section className="panel account-controls" id="financial-statements">
      <div className="finance-section-head"><div><div className="label">Reporting</div><h2>Financial statements</h2></div><strong className={change>=0?"positive":"negative"}>{change>0?"+":""}{money(change/100,2)}</strong></div>
      <p className="muted">Recorded net worth since {gameTime(game.records.startedHour)} · daily closing snapshots and current value.</p>
      <Chart values={netHistory} large/>
      <div className="statement-tabs" role="group" aria-label="Statement period">
        {(["Daily","Weekly","Monthly"] as const).map(k=><button key={k} className={k===kind?"active":""} onClick={()=>onKind(k)}>{k}</button>)}
      </div>
      <div className="settings-row statement-select">
        <label htmlFor="statement-archive">Statement</label>
        <select id="statement-archive" value={statement.id} onChange={e=>onSelected(e.target.value)}>
          <option value="current">Current period</option>
          {archive.map(s=><option value={s.id} key={s.id}>{gameTime(s.opening.hour)} — {gameTime(s.closing.hour)}</option>)}
        </select>
        <button className="back" onClick={()=>exportStatement(statement)}>Export CSV</button>
      </div>
      <p className="muted">{gameTime(a.hour)} — {gameTime(b.hour)} · {statement.id==="current"?"In progress":"Archived closing statement"} · {statement.transactionCount} ledger entries</p>
      <div className="ledger-scroll">
        <table className="ledger statement-table"><thead><tr><th>Balance sheet</th><th>Opening</th><th>Closing</th><th>Change</th></tr></thead>
          <tbody>{rows.map(([label,start,end])=><tr key={label}><td>{label}</td><td>{money(start/100,2)}</td><td>{money(end/100,2)}</td><td>{money((end-start)/100,2)}</td></tr>)}</tbody>
        </table>
      </div>
      <div className="metric-grid">
        <Metric label="Business revenue" value={money(statement.revenueCents/100,2)}/>
        <Metric label="Business expenses" value={money(statement.expenseCents/100,2)}/>
        <Metric label="Investment gain/loss (incl. unrealized)" value={money(statement.investmentChangeCents/100,2)}/>
        <Metric label="Internal currency net change" value={money((statement.currencyChangeCents??0)/100,2)}/>
        <Metric label="Equity sale proceeds" value={money(statement.equityProceedsCents/100,2)}/>
        <Metric label="Loan repayments" value={money(statement.repaymentCents/100,2)}/>
        <Metric label="Cash inflows" value={money(statement.cashInCents/100,2)}/>
        <Metric label="Cash outflows" value={money(statement.cashOutCents/100,2)}/>
        <Metric label="Ownership at closing" value={(b.ownershipBps/100).toFixed(2)+"%"}/>
      </div>
      <p className="muted">Investment gain/loss excludes cash moved into or out of the portfolio. Business revenue and expenses are recorded owner-share amounts. Prior balance-sheet history is not reconstructed.</p>
    </section>
  );
}

function OpportunityPanel({game,dispatch,selectedId,onSelect,onMarket}:{game:GameState;dispatch:(a:Action)=>void;selectedId:string|null;onSelect:(id:string)=>void;onMarket:(ticker:string)=>void}) {
  const opportunities=[...networkOf(game).opportunities].reverse();
  const selected=opportunities.find(o=>o.id===selectedId)??opportunities.find(o=>o.status==="Open")??opportunities[0];
  const issue=selected?opportunityIssue(game,selected):"";
  return <div className="messenger world-messenger">
    <aside className="inbox"><h2>Opportunities</h2><div className="dispatch-list">
      {opportunities.length===0&&<p className="empty-dispatch">No opportunities available.</p>}
      {opportunities.map(o=><button key={o.id} className={"contact dispatch-contact "+(selected?.id===o.id?"active":"")} onClick={()=>onSelect(o.id)}>
        <span className={o.status==="Open"?"dispatch-dot active":"dispatch-dot"}/><div><strong>{o.title}</strong><p>{o.kind} · {o.status}</p><small>{gameTime(o.createdHour)}</small></div>
      </button>)}
    </div></aside>
    {selected?<section className="conversation" key={selected.id}>
      <div className="conversation-header"><span className="avatar">{selected.counterparty.split(" ").map(x=>x[0]).join("").slice(0,2)}</span><div><h2>{selected.counterparty}</h2><span>{selected.kind}</span></div></div>
      <div className="conversation-body"><div className="message-date">{selected.id} · {gameTime(selected.createdHour)}</div>
        <div className="message-bubble"><h3>{selected.title}</h3><p>{selected.description}</p></div>
        <div className="offer-attachment">
          <div className="label">Opportunity terms</div><h2>{money(selected.requiredCents/100,2)}</h2>
          <div className="metric-grid"><Metric label="Required capital" value={money(selected.requiredCents/100,2)}/><Metric label="Risk" value={selected.risk}/>
            {selected.kind==="Allocation"&&<><Metric label="Shares" value={String(selected.quantity)}/><Metric label="Allocation price" value={money((selected.unitCents??0)/100,2)}/></>}
            {selected.kind==="Contract"&&<><Metric label="Company invoice" value={money((selected.invoiceCents??0)/100,2)}/><Metric label="Delivery" value={selected.durationHours+" game hours"}/></>}
            {selected.kind==="Partnership"&&<><Metric label="Cost reduction" value={((selected.efficiencyBps??0)/100).toFixed(2)+"%"}/><Metric label="Implementation" value={selected.durationHours+" game hours"}/></>}
            {selected.kind==="Acquisition"&&<><Metric label="Hourly company revenue" value={money((selected.revenueCents??0)/100,2)}/><Metric label="Hourly company expenses" value={money((selected.expenseCents??0)/100,2)}/></>}
          </div>
          <p>Status: <strong>{selected.status}</strong> · {selected.status==="In progress"&&selected.completionHour!==null?"Completion "+gameTime(selected.completionHour):"Deadline "+gameTime(selected.expiresHour)}</p>
          {selected.outcome&&<p className="decision-outcome">{selected.outcome}</p>}
          {selected.ticker&&<button className="back" onClick={()=>onMarket(selected.ticker!)}>View {selected.ticker} ↗</button>}
          {selected.status==="Open"&&<>
            {issue&&<p className="muted">{issue}</p>}
            <div className="offer-actions"><button disabled={!!issue} onClick={()=>{if(window.confirm("Accept "+selected.title+" for "+money(selected.requiredCents/100,2)+"?"))dispatch({type:"opportunity",id:selected.id,accept:true});}}>Accept</button>
              <button onClick={()=>dispatch({type:"opportunity",id:selected.id,accept:false})}>Decline</button></div>
          </>}
        </div>
      </div>
    </section>:<section className="conversation empty-conversation"><p>No opportunity selected.</p></section>}
  </div>;
}
function MemberProfilePanel({game,id,onMarket}:{game:GameState;id:string;onMarket:(t:string)=>void}) {
  const n=networkOf(game),r=game.world.rivals.find(x=>x.id===id),a=n.accounts.find(x=>x.rivalId===id);
  const [showAll,setShowAll]=useState(false);
  if(!r||!a)return null;
  const performance=memberPerformance(game,id),activities=n.activities.filter(x=>x.rivalId===id).slice().reverse();
  return <section id="member-profile" className="panel account-controls">
    <div className="finance-section-head"><div><div className="label">Member profile · {a.owner}</div><h2>{r.name}</h2></div><strong>{r.style}</strong></div>
    <div className="metric-grid"><Metric label="Industry" value={r.industry}/><Metric label="Liquid capital" value={money(a.cashCents/100,2)}/>
      <Metric label="Net worth" value={money(r.netWorthCents/100)}/><Metric label="Company valuation" value={money(r.valuationCents/100)}/>
      <Metric label="Company growth" value={(performance.growthBps/100).toFixed(2)+"%"}/><Metric label="Financial performance" value={(performance.performanceBps/100).toFixed(2)+"%"}/></div>
    <h2>Investment holdings</h2>
    {Object.entries(a.positions).filter(([,q])=>q>0).map(([t,q])=><div className="account-row" key={t}><div><strong>{t}</strong><p>{q.toLocaleString()} shares · {money(enginePriceOf(game,t)*q/100,2)}</p></div><button className="back" onClick={()=>onMarket(t)}>View asset ↗</button></div>)}
    {!Object.values(a.positions).some(q=>q>0)&&<p className="muted">No current stock positions.</p>}
    <h2>Acquisitions</h2>
    {a.acquisitions.length?a.acquisitions.map((x,i)=><div className="account-row" key={i}>{x}</div>):<p className="muted">No recorded acquisitions since the member-account introduction.</p>}
    <h2>Activity history</h2>
    {!activities.length&&<p className="muted">No member activity recorded yet.</p>}
    {activities.slice(0,showAll?undefined:8).map(x=><div className="account-row" key={x.id}><div><strong>{x.kind}</strong><p>{x.description}</p></div><small>{gameTime(x.hour)}</small></div>)}
    {activities.length>8&&<button className="back" onClick={()=>setShowAll(v=>!v)}>{showAll?"Show recent activity":"Show full activity"}</button>}
  </section>;
}
function NetworkEventPanel({game,onMarket,onOpportunity,onMember}:{game:GameState;onMarket:(t:string)=>void;onOpportunity:(id:string)=>void;onMember:(id:string)=>void}) {
  const [showAll,setShowAll]=useState(false),events=[...networkOf(game).events].reverse();
  return <section className="panel account-controls">
    <div className="finance-section-head"><div><div className="label">Network register</div><h2>World activity</h2></div><span>{events.length} events</span></div>
    {!events.length&&<p className="muted">No developments recorded yet.</p>}
    {events.slice(0,showAll?undefined:8).map(e=><div className="account-row subsidiary-row" key={e.id}>
      <div><strong>{e.title}</strong><p>{e.description}</p><small>{gameTime(e.hour)} · {e.category}</small></div>
      <div className="control-row">{e.opportunityId&&<button className="back" onClick={()=>onOpportunity(e.opportunityId!)}>Review terms ↗</button>}
        {e.rivalId&&<button className="back" onClick={()=>onMember(e.rivalId!)}>Member ↗</button>}
        {e.tickers.map(t=><button key={t} className="back" onClick={()=>onMarket(t)}>{t} ↗</button>)}</div>
    </div>)}
    {events.length>8&&<button className="back" onClick={()=>setShowAll(v=>!v)}>{showAll?"Show recent events":"Show all events"}</button>}
  </section>;
}

const customLabels:Record<CustomField,string>={
  marketFavorability:"Market favorability",marketVolatility:"Market volatility",businessGrowth:"Business growth",
  negativeEvents:"Negative development likelihood",competitorDifficulty:"Competitor difficulty",exposureSensitivity:"Review sensitivity",
};
const modeDescriptions:Record<SimulationMode,string>={
  Showcase:"Forgiving growth and frequent opportunities. Existing liabilities are kept.",
  Survival:"Manage operating costs, borrowing, competitors and setbacks. Choose a difficulty.",
  Custom:"Configure the economy and next company's opening terms. Base difficulty still sets interest, expenses and deal terms.",
};
function CampaignPanel({game}:{game:GameState}){
  const p=campaignProgress(game),s=simulationOf(game),items=challengeProgress(game);
  return <section className="panel account-controls">
    <div className="finance-section-head"><div><div className="label">Progress · {s.mode}</div><h2>Account objectives</h2></div><strong>{memberLevel(game)}</strong></div>
    <div className="campaign-target">
      <div className="account-row"><div><strong>{money(p.targetCents/100)} net worth</strong><p>{money(p.netWorthCents/100,2)} current · {p.eligible?"All conditions met":p.completion?"Previously completed":"In progress"}</p></div><span>{p.percent.toFixed(1)}%</span></div>
      <progress aria-label="Net worth objective progress" value={p.percent} max={100}/>
      <div className="campaign-conditions"><span>{p.debtFree?"✓":"○"} All liabilities settled</span><span>{p.positiveEquity?"✓":"○"} Positive company equity</span></div>
      {p.completion&&<p className="muted">Completed {gameTime(p.completion.hour)} · {p.completion.mode} / {p.completion.difficulty}. Continue at your own pace.</p>}
    </div>
    <div className="account-row"><div><strong>Positive net worth</strong><p>{money(p.netWorthCents/100,2)}</p></div><span>{p.netWorthCents>0?"Complete":"Open"}</span></div>
    <div className="account-row"><div><strong>Executive classification</strong><p>$1 million net worth</p></div><span>{p.netWorthCents>=100_000_000?"Complete":"Open"}</span></div>
    <h2>Optional objectives</h2>
    {items.map(c=><div className="campaign-challenge" key={c.id}><div className="account-row"><div><strong>{c.title}</strong><p>{c.description}</p></div><span>{c.achieved?"Recorded":c.current+" / "+c.target}</span></div><progress aria-label={c.title} value={c.achieved?c.target:Math.min(c.current,c.target)} max={c.target}/></div>)}
    {s.completions.length>0&&<><h2>Completed campaigns</h2>{[...s.completions].reverse().map(c=><div key={c.targetCents} className="account-row"><div><strong>{money(c.targetCents/100)} objective</strong><p>{c.mode} · {c.difficulty} · {gameTime(c.hour)}</p></div><span>{money(c.netWorthCents/100)}</span></div>)}</>}
  </section>;
}
function SettingsPanel({game,dispatch}:{game:GameState;dispatch:(action:Action)=>void}){
  const sim=simulationOf(game);
  const [target,setTarget]=useState(String(sim.targetCents/100));
  const [opening,setOpening]=useState(()=>({cash:String(sim.opening.cashCents/100),debt:String(sim.opening.debtCents/100),valuation:String(sim.opening.valuationCents/100),ownership:String(sim.opening.ownershipPercent)}));
  useEffect(()=>{setTarget(String(sim.targetCents/100));},[sim.targetCents]);
  useEffect(()=>{setOpening({cash:String(sim.opening.cashCents/100),debt:String(sim.opening.debtCents/100),valuation:String(sim.opening.valuationCents/100),ownership:String(sim.opening.ownershipPercent)});},[sim.opening.cashCents,sim.opening.debtCents,sim.opening.valuationCents,sim.opening.ownershipPercent]);
  const dollars=(v:string)=>/^\d+(\.\d{1,2})?$/.test(v)?Math.round(Number(v)*100):NaN;
  const openingValid=[opening.cash,opening.debt,opening.valuation].every(v=>Number.isSafeInteger(dollars(v))&&dollars(v)>=0&&dollars(v)<=100_000_000_000)
    &&dollars(opening.valuation)>=100_000&&/^\d+$/.test(opening.ownership)&&Number(opening.ownership)>=1&&Number(opening.ownership)<=100;
  const targetValid=Number.isSafeInteger(dollars(target))&&dollars(target)>=100_000&&dollars(target)<=100_000_000_000_000;
  return <>
    <div className="settings-row"><div><label htmlFor="simulation-mode">Play mode</label><p className="muted">{modeDescriptions[sim.mode]}</p></div>
      <select id="simulation-mode" value={sim.mode} onChange={e=>{const value=e.target.value as SimulationMode;if(window.confirm("Change future company settings to "+value+"? Your company, balances, and all prior decisions will be retained."))dispatch({type:"simulation-mode",value});}}>{simulationModes.map(m=><option key={m}>{m}</option>)}</select></div>
    {sim.mode!=="Showcase"&&<div className="settings-row"><div><label htmlFor="difficulty">Difficulty</label><p className="muted">Future operating costs and growth; never resets your current financial records.</p></div>
      <select id="difficulty" value={game.difficulty} onChange={e=>dispatch({type:"difficulty",value:e.target.value as Difficulty})}>{difficulties.map(d=><option key={d}>{d}</option>)}</select></div>}
    <div className="settings-row"><div><label htmlFor="simulation-speed">Active clock speed</label><p className="muted">{stepMs[sim.speed]*5/1000} seconds of focused play = 1 in-game hour.</p></div>
      <select id="simulation-speed" value={sim.speed} onChange={e=>dispatch({type:"simulation-speed",value:e.target.value as SimulationSpeed})}>{simulationSpeeds.map(v=><option key={v}>{v}</option>)}</select></div>
    <div className="settings-row"><div><strong>Game clock</strong><p className="muted">{sim.paused?"Paused; decisions remain available.":"Runs only while the unlocked tab has focus."}</p></div><button className="back" onClick={()=>dispatch({type:"simulation-option",field:"paused",value:!sim.paused})}>{sim.paused?"Resume":"Pause"}</button></div>
    <div className="settings-row"><label><input type="checkbox" checked={sim.reduceMotion} onChange={e=>dispatch({type:"simulation-option",field:"reduceMotion",value:e.target.checked})}/> Reduce nonessential animations</label></div>
    <div className="settings-row"><label><input type="checkbox" checked={sim.showObjectives} onChange={e=>dispatch({type:"simulation-option",field:"showObjectives",value:e.target.checked})}/> Show campaign and optional objectives</label></div>
    <div className="settings-row"><div><strong>Additional borrowing</strong><p className="muted">{sim.allowBorrowing?"Available subject to the account credit limit.":"New credit draws disabled; existing liabilities still apply."}</p></div>{sim.mode==="Custom"&&<label><input type="checkbox" checked={sim.allowBorrowing} onChange={e=>dispatch({type:"simulation-option",field:"allowBorrowing",value:e.target.checked})}/> Enable</label>}</div>
    {sim.mode==="Custom"&&<div className="custom-settings">
      {customFields.map(field=><div className="settings-row" key={field}><label htmlFor={"custom-"+field}>{customLabels[field]}</label><div className="setting-range"><input id={"custom-"+field} type="range" min={field==="exposureSensitivity"?25:0} max={field==="exposureSensitivity"?200:100} value={sim[field]} onChange={e=>dispatch({type:"custom-setting",field,value:Number(e.target.value)})}/><span>{sim[field]}%</span></div></div>)}
    </div>}
    <form className="settings-form" onSubmit={e=>{e.preventDefault();if(targetValid&&window.confirm("Change the campaign net-worth target? Previous completions remain recorded."))dispatch({type:"campaign-target",cents:dollars(target)});}}>
      <label htmlFor="campaign-target">Campaign net-worth target (USD)</label><div className="control-row"><input id="campaign-target" type="number" min="1000" max="1000000000000" step=".01" value={target} onChange={e=>setTarget(e.target.value)} required/><button className="back" disabled={!targetValid||dollars(target)===sim.targetCents}>Save target</button></div>
      <p className="muted">Completion also requires positive company equity and no liabilities.</p>
    </form>
    <div className="account-row"><div><strong>Next company opening terms</strong><p>Only applied by Start new company. Never changes this company's balances or ownership. Survival funds a small opening portfolio out of initial cash.</p></div></div>
    {sim.mode==="Custom"?<form className="settings-form" onSubmit={e=>{e.preventDefault();if(!openingValid)return;const value:OpeningTerms={cashCents:dollars(opening.cash),debtCents:dollars(opening.debt),valuationCents:dollars(opening.valuation),ownershipPercent:Number(opening.ownership)};dispatch({type:"opening-terms",value});}}>
      <div className="opening-grid">{([["cash","Liquid capital (USD)"],["debt","Startup debt (USD)"],["valuation","Company valuation (USD)"],["ownership","Your ownership (%)"]] as const).map(([k,label])=><label key={k}>{label}<input type="number" min={k==="ownership"?1:k==="valuation"?1000:0} max={k==="ownership"?100:1000000000} step={k==="ownership"?1:".01"} value={opening[k]} onChange={e=>setOpening(o=>({...o,[k]:e.target.value}))} required/></label>)}</div>
      <button className="back" disabled={!openingValid}>Save opening terms</button>
    </form>:<div className="opening-grid opening-values"><Metric label="Liquid capital" value={money(sim.opening.cashCents/100)}/><Metric label="Startup debt" value={money(sim.opening.debtCents/100)}/><Metric label="Company valuation" value={money(sim.opening.valuationCents/100)}/><Metric label="Your ownership" value={sim.opening.ownershipPercent+"%"}/></div>}
  </>;
}
type ServerReply = { mode?: "local" | "remote" | "unconfigured"; authenticated?: boolean; state?: GameState | null; revision?: number; accountIdentifier?:string; error?: string; conflict?: boolean; rateLimited?: boolean };
async function accountRequest(payload?:Record<string,unknown>){
  const response=await fetch("/api/blackwell",payload?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),cache:"no-store"}:{cache:"no-store"});
  const data=await response.json() as ServerReply;
  return {data,ok:response.ok,status:response.status};
}
export default function Home() {
  const [unlocked, setUnlocked] = useState(false);
  const [password, setPassword] = useState("");
  const [email,setEmail]=useState("");
  const [accountIdentifier,setAccountIdentifier]=useState("");
  const [accountMode,setAccountMode]=useState<"checking"|"local"|"remote"|"unconfigured">("checking");
  const [authPending,setAuthPending]=useState(false);
  const revision=useRef(0);
  const pending=useRef<Promise<void>|null>(null);
  const sessionEpoch=useRef(0);
  const [page, setPage] = useState<Page>("overview");
  const [game, setGame] = useState(() => newGame());
  const sim=simulationOf(game);
  const [saveReady, setSaveReady] = useState(false);
  const [hasSave, setHasSave] = useState(false);
  const [saveBlocked, setSaveBlocked] = useState(false);
  const [saveIssue, setSaveIssue] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [watchOnly,setWatchOnly]=useState(false);
  const [loan,setLoan]=useState("");
  const [quantity, setQuantity] = useState(1);
  const [notice, setNotice] = useState("");
  const [room, setRoom] = useState<Room | null>(null);
  const [activeOffer, setActiveOffer] = useState(0);
  const [dealsView, setDealsView] = useState<"offers" | "messages" | "subsidiaries" | "opportunities">("offers");
  const [activeMessageId, setActiveMessageId] = useState<string | null>(null);
  const [messageFilter, setMessageFilter] = useState<"all" | "unread" | "actions">("all");
  const [messageCategory,setMessageCategory]=useState<"all"|MessageCategory>("all");
  const [activeOpportunityId,setActiveOpportunityId]=useState<string|null>(null);
  const [selectedRivalId,setSelectedRivalId]=useState<string>("meridian");
  const [focusMember,setFocusMember]=useState(false);
  useEffect(()=>{if(page==="bank"&&focusMember){document.getElementById("member-profile")?.scrollIntoView({block:"start"});setFocusMember(false);}},[page,focusMember]);
  const [rankingSort, setRankingSort] = useState<"netWorthCents" | "valuationCents" | "portfolioCents" | "growthBps" | "performanceBps">("netWorthCents");
  const [repayment, setRepayment] = useState("");
  const [showAllRecords, setShowAllRecords] = useState(false);
  const [statementKind,setStatementKind]=useState<StatementKind>("Daily");
  const [selectedStatement,setSelectedStatement]=useState("current");
  const [focusStatement,setFocusStatement]=useState(false);
  useEffect(()=>{
    if(page==="bank"&&focusStatement){
      document.getElementById("financial-statements")?.scrollIntoView({block:"start"});
      setFocusStatement(false);
    }
  },[page,focusStatement]);

  function loadLocalAccount(){
    try{
      const raw=localStorage.getItem(SAVE_KEY);
      if(raw){
        const saved=loadGame(raw);
        if(saved){setGame(saved);setHasSave(true);}
        else{setSaveBlocked(true);setSaveIssue("The existing save could not be read. It has not been overwritten. Reset in Bank to start over.");}
      }
    }catch{setSaveIssue("Local storage is unavailable. Progress may not be saved.");}
  }
  function applyServerState(data:ServerReply){
    if(!data.state||typeof data.revision!=="number")throw new Error("Account response did not contain a saved game.");
    revision.current=data.revision;setGame(data.state);setHasSave(true);
    if(data.accountIdentifier)setAccountIdentifier(data.accountIdentifier);
  }
  async function openServerAccount(data:ServerReply){
    if(data.state){applyServerState(data);setUnlocked(true);return;}
    // Only a new remote account may import an existing browser save.
    // This does not remove the local backup under SAVE_KEY.
    let old:GameState|null=null;
    try{const raw=localStorage.getItem(SAVE_KEY);if(raw)old=loadGame(raw);}catch{}
    const legacy=old&&window.confirm("Import your existing browser company into this private account? The local backup will remain.");
    const result=await accountRequest({kind:"initialize",...(legacy?{legacy:old}:{})});
    if(!result.ok)throw new Error(result.data.error||"Account initialization failed.");
    applyServerState(result.data);setUnlocked(true);
  }
  useEffect(()=>{
    let cancelled=false;
    (async()=>{
      try{
        const result=await accountRequest();
        if(cancelled)return;
        if(!result.ok)throw new Error(result.data.error||"Account service is unavailable.");
        const mode=result.data.mode??"unconfigured";
        setAccountMode(mode);
        if(mode==="local")loadLocalAccount();
        else if(mode==="remote"&&result.data.authenticated&&result.data.state){
          // A verified existing session can resume without asking for the password again.
          applyServerState(result.data);setUnlocked(true);
        }else if(mode==="unconfigured")setSaveIssue(result.data.error||"Account setup required.");
      }catch(e){if(!cancelled){setAccountMode("unconfigured");setSaveIssue(e instanceof Error?e.message:"Account service is unavailable.");}}
      finally{if(!cancelled)setSaveReady(true);}
    })();
    return()=>{cancelled=true;};
  },[]);
  useEffect(()=>{
    if(process.env.NODE_ENV==="production"&&"serviceWorker" in navigator){
      navigator.serviceWorker.register("/sw.js").catch(()=>{/* App remains accessible without installation. */});
    }
  },[]);
  async function authenticate(){
    if(!saveReady||authPending||!password.trim())return;
    if (accountMode === "local") {
  if (password !== "syndicate") {
    setSaveIssue("Access denied.");
    return;
  }

  setSaveIssue("");
  setUnlocked(true);
  setPassword("");
  return;
}
    if(accountMode!=="remote")return;
    setAuthPending(true);setSaveIssue("");
    try{
      const result=await accountRequest({kind:"login",email:email.trim(),password});
      if(!result.ok)throw new Error(result.data.error||"Access denied.");
      await openServerAccount(result.data);setPassword("");
    }catch(e){setSaveIssue(e instanceof Error?e.message:"Access could not be verified.");}
    finally{setAuthPending(false);}
  }
  function sendRemote(action:Action|"restart"){
    if(pending.current){if(action==="restart"||action.type!=="tick")setNotice("Account update in progress. Try again in a moment.");return;}
    const epoch=sessionEpoch.current;
    const requestId=crypto.randomUUID();
    const work=(async()=>{
      try{
        const result=await accountRequest({kind:action==="restart"?"restart":"action",revision:revision.current,requestId,...(action==="restart"?{}:{action})});
        if(epoch!==sessionEpoch.current)return;
        if(result.status===401){setUnlocked(false);setPassword("");setSaveIssue("Session expired. Sign in again.");navigate("overview");return;}
        if(result.data.state)applyServerState(result.data);
        if(!result.ok){setNotice(result.data.error||"Account changed. Review the updated values.");setSaveIssue(result.data.error||"Review the updated account.");return;}
        setSaveIssue("");
        if(action==="restart")resetInterface();
      }catch(e){if(epoch===sessionEpoch.current)setSaveIssue("Account update not confirmed. Your server save remains available; reload if needed.");}
    })();
    pending.current=work;
    void work.finally(()=>{if(pending.current===work)pending.current=null;});
  }
  async function lockSession(){
    sessionEpoch.current++;
    setUnlocked(false);setPassword("");navigate("overview");
    if(accountMode!=="remote")return;
    setAuthPending(true);
    try{await pending.current;const result=await accountRequest({kind:"logout"});if(!result.ok)throw new Error(result.data.error);}
    catch{setSaveIssue("Session locked locally. Reconnect to sign out on the server.");}
    finally{setAuthPending(false);}
  }
  useEffect(()=>{
    if(!unlocked)return;
    let last=Date.now();
    const activity=()=>{last=Date.now();};
    const check=()=>{if(Date.now()-last>10*60*1000)void lockSession();};
    window.addEventListener("pointerdown",activity);
    window.addEventListener("keydown",activity);
    window.addEventListener("focus",check);
    const timer=window.setInterval(check,10000);
    return()=>{clearInterval(timer);window.removeEventListener("pointerdown",activity);window.removeEventListener("keydown",activity);window.removeEventListener("focus",check);};
  },[unlocked,accountMode]);

  useEffect(() => {
    if (accountMode!=="local" || !saveReady || !unlocked || saveBlocked) return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(game));
      setHasSave(true);
      setSaveIssue("");
    } catch {
      setSaveIssue("Unable to save progress on this browser. Keep this tab open to retain the current session.");
    }
  }, [game, saveReady, unlocked, saveBlocked,accountMode]);

  useEffect(() => {
    if (!unlocked || !saveReady || sim.paused || page === "casino") return;
    let timer: ReturnType<typeof setInterval> | undefined;
    function stop() {
      if (timer !== undefined) clearInterval(timer);
      timer = undefined;
    }
    function sync() {
      stop();
      if (document.visibilityState === "visible" && document.hasFocus()) {
        timer = setInterval(() => {
          if (document.visibilityState === "visible" && document.hasFocus()) {
            if(accountMode==="remote")sendRemote({type:"tick"});
            else if(accountMode==="local")setGame(g => applyAction(g, { type: "tick" }));
          }
        }, stepMs[sim.speed]);
      }
    }
    sync();
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("focus", sync);
    window.addEventListener("blur", stop);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("focus", sync);
      window.removeEventListener("blur", stop);
    };
  }, [unlocked, saveReady,sim.paused,sim.speed,page,accountMode]);

  useEffect(() => {
    if (!game.feedback) return;
    setNotice(game.feedback);
  }, [game.feedback, game.feedbackId]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 2800);
    return () => clearTimeout(timer);
  }, [notice, game.feedbackId]);

  function dispatch(action: Action) {
    if(accountMode==="remote")sendRemote(action);
    else if(accountMode==="local")setGame(g => applyAction(g, action));
  }

  function navigate(next: Page) {
    setPage(next);
    setSelected(null);
    setRoom(null);
    window.scrollTo(0, 0);
  }

  function priceOf(ticker: string) {
    return enginePriceOf(game, ticker) / 100;
  }

  function trade(ticker: string, buy: boolean) {
    dispatch({ type: "trade", ticker, quantity, buy });
  }

  function respond(accept: boolean) {
    dispatch({ type: "offer", id: (game.offers[activeOffer]??game.offers[0]).id, accept });
  }

  function resetGame() {
    if (!window.confirm(accountMode==="remote"?"Start a new company? Your previous company and ledger will remain archived in your private account.":"Start a new company? Your current local financial history will be replaced.")) return;
    if(accountMode==="remote"){sendRemote("restart");return;}
    setGame(restartCompany(game));
    resetInterface();
  }
  function resetInterface(){
    setActiveOffer(0);
    setActiveMessageId(null);
    setDealsView("offers");
    setMessageFilter("all");
    setMessageCategory("all");
    setActiveOpportunityId(null);
    setSelectedRivalId("meridian");
    setRepayment("");
    setShowAllRecords(false);
    setStatementKind("Daily");
    setSelectedStatement("current");
    setFocusStatement(false);
    setSaveBlocked(false);
    setNotice("New company opened.");
    navigate("overview");
  }

  const balance = game.cashCents / 100;
  const ownership = game.ownershipBps / 100;
  const valuation = game.valuationCents / 100;
  const debt = game.debtCents / 100;
  const positions = game.positions;
  const history = Object.fromEntries(companies.map(c => [c.ticker, game.priceHistory[c.ticker].map(p => p / 100)]));
  const capitalHistory = game.cashHistory.map(c => c / 100);
  const offers = game.offers.map(o => ({ ...o, amount: o.amountCents / 100, time: gameTime(o.createdHour) }));
  const responses: Record<number, string> = Object.fromEntries(
    offers.flatMap((o, i) => o.status === "Pending" ? [] : [[i, o.status]])
  );
  const total = totals(game);
  const portfolio = total.portfolioCents / 100;
  const businessEquity = total.equityCents / 100;
  const currencyValue=total.currencyCents/100;
  const netWorth = total.netWorthCents / 100;
  const grossAssets = total.assetsCents / 100 || 1;
  const company = companies.find(c => c.ticker === selected);
  const offer = offers[activeOffer]??offers[0];
  const negotiation=negotiationFor(game,offer.id);
  const waitingForCounter=negotiation?.rounds[negotiation.rounds.length-1]?.status==="Awaiting";
  const portfolioStats=page==="stocks"||page==="bank"?portfolioBreakdown(game):null;
  const currentPosition=company&&portfolioStats?.valid?portfolioStats.positions[company.ticker]:null;
  const unread = visibleUnread(game);
  const network=networkOf(game);
  const openOpportunityCount=pendingOpportunities(game).length;
  const pendingDecisions = game.world.proposals.filter(p => p.status === "Pending").length;
  const pendingOffers = offers.filter(o => o.status === "Pending").length;
  const filteredMessages = [...game.world.messages].reverse().filter(m=>{
    if(m.id===activeMessageId)return true;
    if(messageCategory!=="all"&&m.category!==messageCategory)return false;
    if(messageFilter==="all")return true;
    if(messageFilter==="unread")return !m.read;
    return game.world.proposals.some(p=>p.id===m.proposalId&&p.status==="Pending")||
      game.offers.some(o=>o.id===m.offerId&&o.status==="Pending")||
      network.opportunities.some(o=>o.id===m.opportunityId&&o.status==="Open");
  });
  const activeMessage = filteredMessages.find(m => m.id === activeMessageId) || filteredMessages[0];
  const activeProposal = game.world.proposals.find(p => p.id === activeMessage?.proposalId);
  const rankings = [
    { id:"you", name:"Blackwell Group", industry:"Private holding", netWorthCents:total.netWorthCents,
      valuationCents:game.valuationCents, portfolioCents:total.portfolioCents, reputation:game.world.reputation, style:"Your company", acquiredBps:game.ownershipBps },
    ...game.world.rivals,
  ].map(r=>({...r,...memberPerformance(game,r.id)})).sort((a,b) => b[rankingSort] - a[rankingSort]);
  const rank = rankings.findIndex(r => r.id === "you") + 1;
  const netWorthRank = 1 + game.world.rivals.filter(r=>r.netWorthCents > total.netWorthCents).length;
  const review = game.world.proposals.find(p => p.kind === "Review" && p.status === "Pending");
  function openMessages(filter: "all" | "unread" | "actions" = "all") {
    setDealsView("messages");
    setMessageFilter(filter);
    setMessageCategory("all");
    setActiveMessageId(null);
    navigate("deals");
  }
  function openOpportunities(id?:string) {
    setDealsView("opportunities");setActiveOpportunityId(id??null);navigate("deals");
  }
  function openMemberMessage(id:string) {
    setSelectedRivalId(id);setFocusMember(true);navigate("bank");
  }
  function openOfferMessage(id:string) {
    const index=offers.findIndex(o=>o.id===id);
    if(index<0)return;
    setActiveOffer(index);setDealsView("offers");navigate("deals");
  }
  function openReportMessage(id:string) {
    const record=game.records.statements.find(s=>s.id===id);
    if(!record)return;
    setStatementKind(record.kind);setSelectedStatement(id);setFocusStatement(true);navigate("bank");
  }
  function openMarketMessage(ticker: string) {
    navigate("stocks");
    setSelected(ticker);
    setQuantity(1);
  }

  if (!unlocked) {
    return (
      <main className={sim.reduceMotion?"gate motion-off":"gate"}>
        <div className="gate-grid" />
        <div className="gate-coordinates">BW.004 / PRIVATE DIRECTORY</div>
        <form className="gate-panel" onSubmit={e => {
          e.preventDefault();
          void authenticate();
        }}>
          <div className="member-seal">B</div>
          <div className="label">THE PRIVATE REGISTER</div>
          <h1>Entry by invitation.</h1>
          <div className="gate-rule" />
          {accountMode==="remote"&&<><label htmlFor="account-email">Account email</label><input id="account-email" type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} required /></>}
          <label htmlFor="access-phrase">Access phrase</label>
          <input id="access-phrase" type="password" autoComplete="current-password" required value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="••••••••••••" />
          <button className="action" disabled={!saveReady||authPending||accountMode==="unconfigured"}>{!saveReady ? "LOADING" : authPending?"VERIFYING":hasSave ? "CONTINUE SESSION ↗" : "ENTER ↗"}</button>
          {saveIssue && <p className="save-warning">{saveIssue}</p>}
          <div className="gate-footer">BLACKWELL / PRIVATE REGISTER</div>
        </form>
        <div className="gate-bottom">NO PUBLIC DIRECTORY / SESSION 004</div>
        <aside className="gate-disclaimer" aria-label="Development notice">
          <span>Fictional financial game · no real money.</span>
          {accountMode==="local"&&<span>development access: syndicate</span>}
        </aside>
      </main>
    );
  }

  return (
    <main className={`shell theme-${page}${sim.reduceMotion?" motion-off":""}`}>
      <header className="topbar">
        <button className="brand" onClick={() => navigate("overview")}>
          {page === "overview" ? "BLACKWELL_" : "← BLACKWELL"}
        </button>
        <div className="header-status">
          <span className="status-light" />
          {page === "casino" ? <span>CARNIVAL / SKILL GAMES</span> : <>
            <span className="fiction-account-label">FICTIONAL ACCOUNT</span>
            <span>{memberLevel(game)} {accountIdentifier?accountIdentifier.slice(-4):"004"}</span>
            <span className="game-clock">{gameTime(game.hour)}{sim.paused?" · PAUSED":""}</span>
          </>}
          
        </div>
      </header>

      {saveIssue && <div role="alert" className="save-warning">{saveIssue}</div>}
      <div className="content" key={page}>
        {page === "overview" && (
          <>
            <div className="hub-backdrop" aria-hidden="true">
              {Array.from({length: 12}, (_, i) => <div key={i} style={{animationDelay: `${-i*2.3}s`}}>{Array.from({length: 32}, (_, j) => <span key={j}>{((i+19)*(j+37)*8191).toString(16).toUpperCase()} / {j%4===0 ? "REGISTER" : "::"}</span>)}</div>)}
            </div>
            <div className="session">
              <span>PRIVATE REGISTER / IV</span>
              <span>{sim.paused?"○ PAUSED":"● ACTIVE"}</span>
            </div>
            <div className="hub-dispatches">
              <button onClick={() => openMessages("unread")}><span className={unread ? "dispatch-dot active" : "dispatch-dot"} /> {unread} UNREAD</button>
              <button onClick={() => openMessages("actions")}>{pendingDecisions} PENDING DECISIONS</button>
              <button onClick={()=>openOpportunities()}>{openOpportunityCount} OPPORTUNITIES</button>
              <button onClick={() => navigate("bank")}>MEMBER RANK #{netWorthRank}</button>
            </div>

            <section className="terminal-values">
              <div className="value-panel" tabIndex={0}>
                <div className="label">AVAILABLE CAPITAL</div>
                <div className="live-value">
                  <Ransom text={money(balance)} />
                </div>
                <Chart values={capitalHistory} />
                <div className="value-detail"><span>Operating account</span><strong>{money(balance, 2)}</strong><span>Investment holdings</span><strong>{money(portfolio)}</strong></div>
                 <div className="label">CONTINUOUS SETTLEMENT</div>
              </div>
              <div className="value-panel" tabIndex={0}>
                <div className="label">BUSINESS OWNERSHIP</div>
                <div className="live-value">
                  <Ransom text={`${ownership.toFixed(2)}%`} />
                </div>
                <div className="ownership-track">
                  <div style={{ width: `${ownership}%` }} />
                </div>
                <div className="value-detail"><span>Company valuation</span><strong>{money(valuation)}</strong><span>Your equity value</span><strong>{money(businessEquity)}</strong></div>
                 <div className="label">1% / {money(valuation / 100)}</div>
              </div>
            </section>

            <h2 className="choose">Choose.</h2>

            <section className="module-grid">
              <button className="module stocks-module"
                onClick={() => navigate("stocks")}>
                <StockArrows />
                <span className="module-number">01 / LIVE</span>
                <h2>Stocks</h2>
                <span className="module-bottom">{companies.length} ENTITIES ↗</span>
              </button>

              <button className="module casino-module"
                onClick={() => navigate("casino")}>
                <div className="wheel" />
                <PracticeArt />
                <span className="module-number">02</span>
                <h2>Carnival</h2>
                <span className="module-bottom">SKILL CHALLENGES ↗</span>
              </button>

              <button className="module deals-module"
                onClick={() => { setDealsView("offers"); navigate("deals"); }}>
                <CodeRain />
                <span className="module-number">03 / INCOMING</span>
                <h2>Deals</h2>
                <span className="module-bottom">
                  {pendingOffers} OFFERS · {unread} UNREAD ↗
                </span>
              </button>

              <button className="module bank-module"
                onClick={() => navigate("bank")}>
                <div className="engraving" />
                <span className="module-number">04 / REGISTER</span>
                <h2><Ransom text="BANK" /></h2>
                <span className="module-bottom">
                  <Ransom text="PRIVATE RESERVE" /> ↗
                </span>
              </button>
            </section>
          </>
        )}

        {page === "stocks" && (
          <>
            <div className="page-heading">
              <div>
                <div className="label">Investment portfolio</div>
                <h1>Stocks</h1>
              </div>
              <div className="summary-number">
                <span>Portfolio value</span>
                <strong>{money(portfolio, 2)}</strong>
              </div>
            </div>
            {portfolioStats?.valid&&<div className="metric-grid portfolio-profit-grid">
              <Metric label="Realized gain/loss" value={money(portfolioStats.realizedCents/100,2)}/>
              <Metric label="Unrealized gain/loss" value={money(portfolioStats.unrealizedCents/100,2)}/>
            </div>}
            {portfolioStats&&!portfolioStats.valid&&<p className="muted">Cost basis is unavailable for unrecognized historical position records.</p>}

            {company ? (
              <section className="panel stock-detail" key={company.ticker}>
                <button className="back" onClick={() => setSelected(null)}>
                  ← All stocks
                </button>
                <div className="page-heading">
                  <div>
                    <div className="label">{company.ticker} · {company.industry}</div>
                    <h1>{company.name}</h1>
                  </div>
                  <strong className="stock-current-price">
                    {money(priceOf(company.ticker), 2)}
                  </strong>
                </div>

                <button className="back" onClick={()=>dispatch({type:"watch",ticker:company.ticker})}>{game.watchlist?.includes(company.ticker)?"Remove from watchlist":"Add to watchlist"}</button>
                <Chart values={history[company.ticker]} large />
                <p className="muted">{company.description}.</p>
                <div className="metric-grid">
                  <Metric label="Market capitalization" value={money(priceOf(company.ticker)*company.outstandingShares)}/>
                  <Metric label="Volatility profile" value={company.volatility>1.2?"High":company.volatility<.8?"Low":"Medium"}/>
                </div>

                <div className="trade-center">
                  <h2>Place an order</h2>
                  <div className="trade-info">
                    <span>Available: {money(balance)}</span>
                    <span>Owned: {positions[company.ticker] || 0} shares</span>
                  </div>
                  <label htmlFor="quantity">Quantity</label>
                  <input id="quantity" type="number" min="1" step="1" max="100000" value={quantity}
                    onChange={e => setQuantity(Number(e.target.value))} />
                  <strong>{Number.isSafeInteger(quantity) && quantity > 0 ? money(priceOf(company.ticker) * quantity, 2) : "—"}</strong>
                  <div className="trade-buttons">
                    <button className="buy-button"
                      onClick={() => trade(company.ticker, true)}>Buy</button>
                    <button className="sell-button"
                      disabled={!positions[company.ticker]}
                      onClick={() => trade(company.ticker, false)}>Sell</button>
                  </div>
                </div>

                <div className="metric-grid">
                  <Metric label="Session high"
                    value={money(Math.max(...history[company.ticker]), 2)} />
                  <Metric label="Session low"
                    value={money(Math.min(...history[company.ticker]), 2)} />
                  {currentPosition&&<>
                    <Metric label="Average acquisition price" value={currentPosition.quantity?money(currentPosition.averageCents/100,2):"—"}/>
                    <Metric label="Position cost basis" value={money(currentPosition.costCents/100,2)}/>
                    <Metric label="Position realized gain/loss" value={money(currentPosition.realizedCents/100,2)}/>
                    <Metric label="Position unrealized gain/loss" value={money(currentPosition.unrealizedCents/100,2)}/>
                  </>}
                </div>
                <div className="stock-news">
                  <h2>Company bulletins</h2>
                  {game.world.messages.filter(m=>m.ticker===company.ticker).length===0&&<p className="muted">No company-specific bulletins have been issued this session.</p>}
                  {game.world.messages.filter(m=>m.ticker===company.ticker).slice(-5).reverse().map(m=><div className="account-row" key={m.id}><div><strong>{m.subject}</strong><p>{m.body}</p></div><small>{gameTime(m.hour)}</small></div>)}
                </div>
              </section>
            ) : (
              <>
                <div className="exchange-tape"><div>{[...companies,...companies].map((c,i)=><span key={i}>{c.ticker} <b>{money(priceOf(c.ticker),2)}</b></span>)}</div></div>
                <div className="market-toolbar">
                  <button className={!ownedOnly && !watchOnly ? "active" : ""}
                    onClick={() => {setOwnedOnly(false);setWatchOnly(false);}}>All stocks</button>
                  <button className={ownedOnly ? "active" : ""}
                    onClick={() => {setOwnedOnly(true);setWatchOnly(false);}}>My holdings</button>
                  <button className={watchOnly?"active":""} onClick={()=>{setOwnedOnly(false);setWatchOnly(true);}}>Watchlist</button>
                  <input placeholder="Search companies" value={search}
                    onChange={e => setSearch(e.target.value)} />
                </div>
                <div className="market-toolbar"><span className="label">Market volatility</span>{(["Steady","Standard","Dynamic"] as const).map(v=><button key={v} className={(game.marketProfile??"Standard")===v?"active":""} onClick={()=>dispatch({type:"market-profile",value:v})}>{v}</button>)}</div>
                <div className="stock-list">
                  {!companies.some(c => (!ownedOnly || positions[c.ticker] > 0) && (!watchOnly || game.watchlist?.includes(c.ticker)) && `${c.name} ${c.ticker} ${c.industry}`.toLowerCase().includes(search.toLowerCase())) && <p className="muted stock-empty">No matching holdings or companies.</p>}
                  {companies.filter(c =>
                    (!ownedOnly || positions[c.ticker] > 0) && (!watchOnly || game.watchlist?.includes(c.ticker)) &&
                    `${c.name} ${c.ticker} ${c.industry}`.toLowerCase().includes(search.toLowerCase())
                  ).map(c => {
                    const change = (priceOf(c.ticker) / history[c.ticker][0] - 1) * 100;
                    return (
                      <button className="stock-row" key={c.ticker}
                        onClick={() => {
                          setSelected(c.ticker);
                          setQuantity(1);
                          window.scrollTo(0, 0);
                        }}>
                        <div>
                          <div className="ticker">{c.ticker}</div>
                          <h2>{c.name}</h2>
                          <span className="label">{c.industry}</span>
                        </div>
                        <Chart values={history[c.ticker]} />
                        <div className="stock-price">
                          <strong key={priceOf(c.ticker)}>{money(priceOf(c.ticker), 2)}</strong>
                          <span className={change >= 0 ? "positive" : "negative"}>
                            {change >= 0 ? "+" : ""}{change.toFixed(2)}%
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </>
        )}

        {page === "casino" && (
          <div className="casino-interior">
            <div className="casino-background">
              <div className="wheel" />
              <Jester />
            </div>
            <section className={"casino-heading"+(room!==null?" practice-heading":"")}>
              <div className="label">BLACKWELL / 02</div>
              <h1>THE CARNIVAL</h1>
              <div className="ornament">✦ ━━━━━ ✦ ━━━━━ ✦</div>
              <p>Skill challenges · independent scores</p>
            </section>

            {room === null ? (
              <div className="attraction-grid">
                {attractions.map((r, i) => (
                  <button key={r.name} className={`attraction ${r.style}`}
                    onClick={() => setRoom(i as Room)}>
                    <div className="attraction-art" aria-hidden="true"><i/><i/><i/></div>
                    <div className="attraction-symbol attraction-icon"><AttractionIcon room={i}/></div>
                    <h2>{r.name}</h2>
                    <span>{r.description}</span>
                    <div className="attraction-enter">ENTER</div>
                  </button>
                ))}
              </div>
            ) : (
              <section className={`attraction-stage ${attractions[room].style}`}>
                <button className="back" onClick={() => setRoom(null)}>
                  ← Attractions
                </button>
                <h1>{attractions[room].name}</h1>
                <Arcade key={room} room={room} />
              </section>
            )}
          </div>
        )}

        {page === "deals" && (
          <>
            <div className="page-heading">
              <div>
                <div className="label">Private correspondence</div>
                <h1>Deals</h1>
              </div>
              <div className="summary-number">
                <span>Current value per 1% equity</span>
                <strong>{money(valuation / 100)}</strong>
              </div>
            </div>

            <div className="deals-tabs" role="group" aria-label="Correspondence">
              <button className={dealsView === "offers" ? "active" : ""} onClick={() => setDealsView("offers")}>Equity offers <span>{pendingOffers}</span></button>
              <button className={dealsView === "messages" ? "active" : ""} onClick={() => {setDealsView("messages");setMessageFilter("all");setMessageCategory("all");setActiveMessageId(null);}}>Dispatches <span>{unread}</span></button>
              <button onClick={() => { setDealsView("messages"); setMessageFilter("actions"); setMessageCategory("all");setActiveMessageId(null); }}>Decisions <span>{pendingDecisions}</span></button>
              <button className={dealsView==="opportunities"?"active":""} onClick={()=>{setDealsView("opportunities");setActiveOpportunityId(null);}}>Opportunities <span>{openOpportunityCount}</span></button>
              <button className={dealsView==="subsidiaries"?"active":""} onClick={()=>setDealsView("subsidiaries")}>Subsidiaries <span>{financeOf(game).subsidiaries.length}</span></button>
            </div>
            {dealsView === "opportunities" ? <OpportunityPanel game={game} dispatch={dispatch} selectedId={activeOpportunityId} onSelect={setActiveOpportunityId} onMarket={openMarketMessage}/> : dealsView === "subsidiaries" ? <SubsidiaryPanel game={game} dispatch={dispatch}/> : dealsView === "offers" ? (
            <div className="messenger">
              <aside className="inbox">
                <h2>Equity offers</h2>
                {offers.map((o, i) => (
                  <button key={o.id}
                    className={`contact ${activeOffer === i ? "active" : ""}`}
                    onClick={() => setActiveOffer(i)}>
                    <span className="avatar">{o.initials}</span>
                    <div>
                      <strong>{o.name}</strong>
                      <p>{responses[i] || (negotiationFor(game,o.id)?.rounds.slice(-1)[0]?.status==="Awaiting"?"Awaiting counteroffer response":"Equity acquisition offer")}</p>
                    </div>
                    <small>{o.time}</small>
                  </button>
                ))}
              </aside>

              <section className="conversation" key={activeOffer}>
                <div className="conversation-header">
                  <span className="avatar">{offer.initials}</span>
                  <div>
                    <h2>{offer.name}</h2>
                    <span>Verified counterparty</span>
                  </div>
                </div>
                <div className="conversation-body">
                  <div className="message-date">{offer.time} · expires {gameTime(offer.expiresHour)}</div>
                  <div className="message-bubble">{offer.message}</div>
                  <div className="offer-attachment">
                    <div className="label">Equity purchase agreement</div>
                    <h2>{money(offer.amount)}</h2>
                    <p>In exchange for {offer.share}% of your company.</p>
                    <div className="metric-grid">
                      <Metric label="Equity requested" value={`${offer.share}%`} />
                      <Metric label="Offered per 1%" value={money(offer.amount / offer.share)} />
                      
                      <Metric label="Past success rate" value={`${offer.success}%`} />
                    </div>
                    {!responses[activeOffer] && (
                      <div className="offer-actions">
                        <button disabled={waitingForCounter} onClick={() => respond(true)}>Accept offer</button>
                        <button disabled={waitingForCounter} onClick={() => respond(false)}>Decline</button>
                      </div>
                    )}
                  </div>
                  <NegotiationPanel key={offer.id} game={game} offer={offer} dispatch={dispatch}/>
                  {responses[activeOffer] && (
                    <div className="reply-bubble">{responses[activeOffer]}</div>
                  )}
                </div>
              </section>
            </div>
            ) : (
              <div className="messenger world-messenger">
                <aside className="inbox">
                  <h2>Dispatches</h2>
                  <div className="message-filters" role="group" aria-label="Filter dispatches">
                    {(["all","unread","actions"] as const).map(f => <button key={f} className={messageFilter === f ? "active" : ""} onClick={() => {setMessageFilter(f);setActiveMessageId(null);}}>{f === "all" ? "All" : f === "unread" ? "Unread" : "Actions"}</button>)}
                  </div>
                  <div className="settings-row dispatch-category"><label htmlFor="dispatch-category">Category</label>
                    <select id="dispatch-category" value={messageCategory} onChange={e=>{setMessageCategory(e.target.value as "all"|MessageCategory);setActiveMessageId(null);}}>
                      <option value="all">All categories</option>{messageCategories.map(c=><option key={c}>{c}</option>)}
                    </select></div>
                  <div className="dispatch-list">
                    {filteredMessages.length === 0 && <p className="empty-dispatch">No matching dispatches.</p>}
                    {filteredMessages.map(m => (
                      <button className={`contact dispatch-contact ${activeMessage?.id === m.id ? "active" : ""}`} key={m.id} onClick={() => {setActiveMessageId(m.id);dispatch({type:"read-message",id:m.id});}}>
                        <span className={m.read ? "dispatch-dot" : "dispatch-dot active"}/>
                        <div><strong>{m.subject}</strong><p>{m.sender}</p><small>{gameTime(m.hour)} · {m.category}</small></div>
                      </button>
                    ))}
                  </div>
                </aside>
                {activeMessage ? (
                  <section className="conversation" key={activeMessage.id}>
                    <div className="conversation-header">
                      <span className="avatar">{activeMessage.sender.split(" ").map(w=>w[0]).join("").slice(0,2)}</span>
                      <div><h2>{activeMessage.sender}</h2><span>{activeMessage.category}</span></div>
                    </div>
                    <div className="conversation-body">
                      <div className="message-date">{gameTime(activeMessage.hour)} · {activeMessage.id}</div>
                      <div className="message-bubble"><h3>{activeMessage.subject}</h3><p>{activeMessage.body}</p></div>
                      {!activeMessage.read && <button className="back dispatch-read" onClick={() => {setActiveMessageId(activeMessage.id);dispatch({ type:"read-message",id:activeMessage.id });}}>Mark as read</button>}
                      {activeMessage.ticker && <button className="back dispatch-read" onClick={() => openMarketMessage(activeMessage.ticker!)}>Open {activeMessage.ticker} ↗</button>}
                      {activeMessage.offerId && <button className="back dispatch-read" onClick={() => openOfferMessage(activeMessage.offerId!)}>Review agreement ↗</button>}
                      {activeMessage.reportId && <button className="back dispatch-read" onClick={() => openReportMessage(activeMessage.reportId!)}>Open statement ↗</button>}
                      {activeMessage.opportunityId&&<button className="back dispatch-read" onClick={()=>openOpportunities(activeMessage.opportunityId!)}>Review opportunity ↗</button>}
                      {activeMessage.rivalId&&<button className="back dispatch-read" onClick={()=>openMemberMessage(activeMessage.rivalId!)}>Member profile ↗</button>}
                      {activeProposal && (
                        <div className="offer-attachment decision-attachment">
                          <div className="label">{activeProposal.kind === "Review" ? "Account review" : "Management proposal"}</div>
                          <h2>{activeProposal.title}</h2>
                          {activeProposal.kind !== "Review" && <>
                            <div className="metric-grid">
                              <Metric label="Required capital" value={money(activeProposal.costCents / 100,2)} />
                              <Metric label="Projected valuation impact" value={`${(activeProposal.minImpactBps/100).toFixed(1)}% to +${(activeProposal.maxImpactBps/100).toFixed(1)}%`} />
                              <Metric label="Project duration" value={`${activeProposal.durationHours} game hours`} />
                            </div>
                            {activeProposal.kind === "Efficiency" && <p>Successful completion can reduce ongoing operating costs.</p>}
                          </>}
                          <p>Status: <strong>{activeProposal.status}</strong> · {activeProposal.status === "Approved" && activeProposal.resolutionHour !== null ? `Results ${gameTime(activeProposal.resolutionHour)}` : `Deadline ${gameTime(activeProposal.expiresHour)}`}</p>
                          {activeProposal.outcome && <p className="decision-outcome">{activeProposal.outcome}</p>}
                          {activeProposal.status === "Pending" && <div className="offer-actions">
                            <button onClick={() => { dispatch({type:"proposal",id:activeProposal.id,accept:true});dispatch({type:"read-message",id:activeMessage.id}); }} disabled={activeProposal.costCents > game.cashCents}>{activeProposal.kind === "Review" ? "Confirm records" : "Approve"}</button>
                            {activeProposal.kind !== "Review" && <button onClick={() => {dispatch({type:"proposal",id:activeProposal.id,accept:false});dispatch({type:"read-message",id:activeMessage.id});}}>Decline</button>}
                          </div>}
                        </div>
                      )}
                    </div>
                  </section>
                ) : <section className="conversation empty-conversation"><p>No dispatch selected.</p></section>}
              </div>
            )}
          </>
        )}

        {page === "bank" && (
          <>
            <div className="page-heading">
              <div>
                <div className="label">Private banking · Blackwell Group</div>
                <h1>Bank</h1>
              </div>
              <div className="bank-seal">B</div>
            </div>

            <div className="bank-hero">
              <Metric label="Total net worth" value={money(netWorth)} />
              <Metric label="Available balance" value={money(balance)} />
              <Metric label="Outstanding loan" value={money(debt, 2)} />
            </div>

            <div className="bank-grid">
              <section className="panel">
                <h2>Balance history</h2>
                <p className="muted">Operating account</p>
                <Chart values={capitalHistory} large />
              </section>
              <section className="panel">
                <h2>Asset allocation</h2>
                <div className="donut" style={{
                  background: `conic-gradient(
                    #6499ce 0% ${balance / grossAssets * 100}%,
                    #294f80 ${balance / grossAssets * 100}% ${(balance + businessEquity) / grossAssets * 100}%,
                    #b4d4f2 ${(balance + businessEquity) / grossAssets * 100}% ${(balance+businessEquity+portfolio)/grossAssets*100}%,
                    #ba9a61 ${(balance+businessEquity+portfolio)/grossAssets*100}% 100%
                  )`,
                }} />
                <div className="allocation-row">Cash <strong>{money(balance)}</strong></div>
                <div className="allocation-row">Business equity <strong>{money(businessEquity)}</strong></div>
                <div className="allocation-row">Investments <strong>{money(portfolio)}</strong></div>
                <div className="allocation-row">Internal currencies <strong>{money(currencyValue)}</strong></div>
              </section>
            </div>

            <div className="metric-grid bank-metrics">
              <Metric label="Company valuation" value={money(valuation)} />
              <Metric label="Your ownership" value={`${ownership.toFixed(2)}%`} />
              <Metric label="Outside investors" value={`${(100 - ownership).toFixed(2)}%`} />
              <Metric label="Value per 1% equity" value={money(valuation / 100)} />
              <Metric label="Investment holdings" value={money(portfolio)} />
              {portfolioStats?.valid&&<>
                <Metric label="Realized stock gain/loss" value={money(portfolioStats.realizedCents/100,2)}/>
                <Metric label="Unrealized stock gain/loss" value={money(portfolioStats.unrealizedCents/100,2)}/>
              </>}
              <Metric label="Operating revenue to date" value={money(game.revenueCents / 100)} />
              <Metric label="Operating expenses to date" value={money(game.expenseCents / 100)} />
            </div>

            <section className="panel account-controls">
              <div className="finance-section-head"><div><div className="label">Private network</div><h2>Member standings</h2></div><strong>#{rank} / {rankings.length}</strong></div>
              <div className="metric-grid">
                <Metric label="Corporate reputation" value={`${game.world.reputation}/100`} />
                <Metric label="Operating cost reduction" value={`${(game.world.efficiencyBps/100).toFixed(1)}%`} />
                <Metric label="Account review" value={review ? "Pending" : "Clear"} />
                <Metric label="Exposure rating" value={exposureRating(game)}/>
              </div>
              {review && <button className="back review-link" onClick={() => openMessages("actions")}>Review due {gameTime(review.expiresHour)} · Open dispatch ↗</button>}
              <div className="settings-row ranking-controls">
                <label htmlFor="ranking-sort">Rank by</label>
                <select id="ranking-sort" value={rankingSort} onChange={e=>setRankingSort(e.target.value as typeof rankingSort)}>
                  <option value="netWorthCents">Member net worth</option><option value="valuationCents">Company valuation</option><option value="portfolioCents">Investment portfolio</option><option value="growthBps">Company growth</option><option value="performanceBps">Financial performance</option>
                </select>
              </div>
              <div className="ledger-scroll">
                <table className="ledger member-table">
                  <thead><tr><th>Rank / Member</th><th>Net worth</th><th>Valuation</th><th>Portfolio</th><th>Growth</th><th>Performance</th><th>Reputation</th><th>Blackwell ownership</th></tr></thead>
                  <tbody>{rankings.map((r,i) => <tr key={r.id} className={r.id === "you" ? "your-member" : ""}>
                    <td><strong>#{i+1} {r.name}</strong><small>{r.industry} · {r.style}</small>{r.id!=="you"&&<button className="back member-profile-link" onClick={()=>openMemberMessage(r.id)}>Profile ↗</button>}</td>
                    <td>{money(r.netWorthCents/100)}</td><td>{money(r.valuationCents/100)}</td><td>{money(r.portfolioCents/100)}</td><td>{(r.growthBps/100).toFixed(2)}%</td><td>{(r.performanceBps/100).toFixed(2)}%</td><td>{r.reputation}/100</td><td>{(r.acquiredBps/100).toFixed(2)}%</td>
                  </tr>)}</tbody>
                </table>
              </div>
              <p className="muted">Member portfolios and estimated net worth update during active play. Growth and performance use the starting values when member accounts were introduced. Ownership outside listed members may belong to other investors.</p>
            </section>
            <MemberProfilePanel key={selectedRivalId} game={game} id={selectedRivalId} onMarket={openMarketMessage}/>
            <NetworkEventPanel game={game} onMarket={openMarketMessage} onOpportunity={openOpportunities} onMember={openMemberMessage}/>
            <section className="panel">
              <h2>Your accounts</h2>
              {[
                ["Operating account", "•••• "+(accountIdentifier?accountIdentifier.slice(-4):"0004"), balance],
                ["Business equity", "•••• 0081", businessEquity],
                ["Investment account", "•••• 0216", portfolio],
                ["Internal currency accounts","•••• 0312",currencyValue],
              ].map(([name, id, amount]) => (
                <div className="account-row" key={name}>
                  <div><strong>{name}</strong><p>{id}</p></div>
                  <strong>{money(Number(amount))}</strong>
                </div>
              ))}
            </section>
            <CurrencyPanel game={game} dispatch={dispatch}/>
            <section className="panel account-controls">
              <div className="finance-section-head"><div><div className="label">Liabilities</div><h2>Startup loan</h2></div><strong>{money(debt, 2)}</strong></div>
              <p className="muted">Repay principal using your operating balance. Interest accrues only during active play.</p>
              <form className="repay-form" onSubmit={e => {
                e.preventDefault();
                const amount = Number(repayment);
                if (Number.isFinite(amount) && amount > 0 && /^\d+(\.\d{1,2})?$/.test(repayment)) {
                  dispatch({ type: "repay", cents: Math.round(amount * 100) });
                } else setNotice("Enter a valid amount with up to two decimal places.");
              }}>
                <label htmlFor="repayment">Repayment amount (USD)</label>
                <div className="control-row">
                  <input id="repayment" type="number" min="0.01" step="0.01" value={repayment} onChange={e => setRepayment(e.target.value)} placeholder="0.00" required disabled={debt === 0}/>
                  <button type="submit" className="action" disabled={debt === 0}>Repay</button>
                  <button type="button" className="back" disabled={debt === 0 || balance === 0} onClick={() => setRepayment((Math.min(game.cashCents,game.debtCents)/100).toFixed(2))}>Maximum</button>
                </div>
              </form>
            </section>
            <section className="panel account-controls">
              <h2>Business credit</h2><p className="muted">Available credit: {money(loanCapacity(game)/100,2)}. Existing difficulty interest rate applies.</p>
              <form className="repay-form" onSubmit={e=>{e.preventDefault();if(/^\d+(\.\d{1,2})?$/.test(loan)&&window.confirm("Draw credit and increase liabilities?"))dispatch({type:"borrow",cents:Math.round(Number(loan)*100)});}}><label>Credit amount (USD)<input type="number" min="1" step=".01" value={loan} onChange={e=>setLoan(e.target.value)} required/></label><button className="action" disabled={loanCapacity(game)<100}>Draw credit</button></form>
              <h2>Ownership register</h2><div className="account-row"><strong>Your ownership</strong><span>{ownership.toFixed(2)}%</span></div>
              {investorHoldings(game).map(i=><div className="account-row" key={i.name}><div><strong>{i.name}</strong><p>{(i.bps/100).toFixed(2)}% · 1% repurchase: {money(buybackCost(game,1)/100,2)}</p></div><button className="back" disabled={i.bps<100||game.cashCents<buybackCost(game,1)} onClick={()=>{if(window.confirm("Repurchase 1% at the current valuation plus 10%?"))dispatch({type:"buyback",name:i.name,share:1});}}>Buy back 1%</button></div>)}
            </section>
            <DebtRecoveryPanel game={game} dispatch={dispatch}/>
            {sim.showObjectives&&<CampaignPanel game={game}/>}
            <StatementPanel game={game} kind={statementKind} selected={selectedStatement}
              onKind={k=>{setStatementKind(k);setSelectedStatement("current");}} onSelected={setSelectedStatement}/>
            <section className="panel account-controls">
              <div className="finance-section-head"><div><div className="label">Company register</div><h2>Recorded milestones</h2></div><strong>{game.records.milestones.length}/{7+challenges.length}</strong></div>
              {game.records.milestones.length===0&&<p className="muted">No milestones recorded yet. The next qualifying achievement will appear here.</p>}
              {[...game.records.milestones].reverse().map(m=><div className="account-row" key={m.id}>
                <div><strong>{m.title}</strong><p>{m.description}</p></div><span>{gameTime(m.hour)}</span>
              </div>)}
            </section>
            <section className="panel account-controls">
              <div className="finance-section-head">
                <div><div className="label">{accountMode==="remote"?"Account transaction record":"Local transaction record"}</div><h2>Transaction history</h2></div>
                <span className="muted">{game.transactions.length} records</span>
                <button className="back" onClick={()=>csvDownload("blackwell-transactions.csv",[["Reference","Game hour","Type","Description","Cash change USD","Debt change USD","Balance USD"],...game.transactions.map(t=>[t.id,t.hour,t.kind,t.description,t.cashDelta/100,t.debtDelta/100,t.balance/100])])}>Export CSV</button>
              </div>
              <div className="ledger-scroll">
                <table className="ledger">
                  <thead><tr><th>Time / Reference</th><th>Description</th><th>Cash movement</th><th>Debt movement</th><th>Balance</th></tr></thead>
                  <tbody>{[...game.transactions].reverse().slice(0, showAllRecords ? undefined : 12).map(tx => (
                    <tr key={tx.id}>
                      <td><span>{gameTime(tx.hour)}</span><small>BW-{String(tx.id).padStart(6,"0")}</small></td>
                      <td><strong>{tx.kind}</strong><small>{tx.description}</small></td>
                      <td className={tx.cashDelta > 0 ? "positive" : tx.cashDelta < 0 ? "negative" : ""}>{tx.cashDelta > 0 ? "+" : ""}{money(tx.cashDelta / 100, 2)}</td>
                      <td>{tx.debtDelta > 0 ? "+" : ""}{money(tx.debtDelta / 100, 2)}</td>
                      <td>{money(tx.balance / 100, 2)}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
              {game.transactions.length > 12 && <button className="back" onClick={() => setShowAllRecords(v => !v)}>{showAllRecords ? "Show recent records" : "Show all records"}</button>}
            </section>
            <section className="panel account-controls">
              <div className="finance-section-head"><div><div className="label">Play preferences</div><h2>Settings</h2></div><span className="muted">{saveIssue ? "Save unavailable" : accountMode==="remote"?"Private account save":"Local save"}</span></div>
              <SettingsPanel game={game} dispatch={dispatch}/>
              <div className="settings-row"><label htmlFor="opportunity-frequency">Opportunity frequency</label><select id="opportunity-frequency" value={network.frequency.opportunities} onChange={e=>dispatch({type:"network-frequency",channel:"opportunities",value:e.target.value as Frequency})}>{frequencies.map(f=><option key={f}>{f}</option>)}</select></div>
              <div className="settings-row"><label htmlFor="event-frequency">Linked sector event frequency</label><select id="event-frequency" value={network.frequency.events} onChange={e=>dispatch({type:"network-frequency",channel:"events",value:e.target.value as Frequency})}>{frequencies.map(f=><option key={f}>{f}</option>)}</select></div>
              <div className="account-row"><div><strong>Notification categories</strong><p>Controls unread notification count. All dispatches remain in the Inbox.</p></div></div>
              <div className="notice-preferences">{messageCategories.map(c=><label key={c}><input type="checkbox" checked={network.notifications[c]} onChange={e=>dispatch({type:"notification-category",category:c,enabled:e.target.checked})}/> {c}</label>)}</div>
              <div className="account-row"><div><strong>Active-time clock</strong><p>No progress while in Carnival, locked, paused, closed or unfocused.</p></div></div>
              <div className="control-row">
                <button className="back" onClick={() => { void lockSession(); }}>Lock session</button>
                <button className="back reset-button" onClick={resetGame}>Start new company</button>
              </div>
            </section>
          </>
        )}

        <footer>
          <span>BLACKWELL / {accountIdentifier?accountIdentifier.slice(-8):"004"}</span>
          
        </footer>
      </div>

      {notice && <div className="notice" role="status">{notice}</div>}
    </main>
  );
}
