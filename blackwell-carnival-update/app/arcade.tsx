"use client";

import {useCallback,useEffect,useRef,useState} from "react";
import Jester from "./jester";
import {makeTrace,startTrace,setTracking,stepTrace,traceValue,makePrecision,startPrecision,stepPrecision,markPrecision,nextPrecision,precisionTarget,precisionTolerance,precisionScore,PRECISION_TRIALS,addAccuracyRecord,safeTileBest} from "../game/skill-games";
import type {AccuracyRecord} from "../game/skill-games";
import {
  puzzleLevels,
  makeMinefield,adjacentMines,revealCell,flagCell,
  makeSpectrum,addSymbol,eraseSymbol,submitGuess,spectrumSymbols,spectrumNames,
} from "../game/puzzles";
import type {Level,Room} from "../game/puzzles";

const instructions=[
  "Follow the visible chart. Track rising sections and rest on falling sections to fill the progress bar.",
  "Reveal every safe tile. Numbers count adjacent mines; use flags to mark the tiles you deduce contain mines.",
  "Mark the pointer when it is aligned with the highlighted target. Complete ten accuracy trials.",
  "Deduce the hidden sequence of symbols. Each attempt gives clues about exact positions and misplaced symbols.",
] as const;
type Props={level:Level;edition:number;onComplete:(result:string)=>void};
const levelLabels:Record<Level,string>={Practice:"Practice",Standard:"Standard",Advanced:"Advanced"};

function Result({status,success,failure,onComplete}:{status:"playing"|"solved"|"ended";success:string;failure:string;onComplete:(result:string)=>void}) {
  const result=status==="solved"?success:failure;
  useEffect(()=>{
    if(status!=="playing")onComplete(result);
  },[status,result,onComplete]);
  return status==="playing"?null:<div className={"practice-review "+(status==="solved"?"review-correct":"review-incorrect")} role="status"><strong>{result}</strong></div>;
}

function useActiveFrame(active:boolean,advance:(seconds:number)=>void){
  useEffect(()=>{
    if(!active)return;
    let frame=0,last=performance.now(),stopped=false;
    function tick(now:number){
      if(stopped)return;
      const elapsed=Math.min(.1,Math.max(0,(now-last)/1000));last=now;
      if(document.visibilityState==="visible"&&document.hasFocus()&&elapsed>0)advance(elapsed);
      frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
    return ()=>{stopped=true;cancelAnimationFrame(frame);};
  },[active,advance]);
}
function Signal({level,edition,onComplete}:Props) {
  const [s,setS]=useState(()=>makeTrace(level,edition));
  const advance=useCallback((dt:number)=>setS(p=>stepTrace(p,dt)),[]);
  useActiveFrame(s.status==="playing",advance);
  const min=Math.min(...s.points)-5,max=Math.max(...s.points)+5;
  const coords=(index:number,value:number)=>[18+index/s.deltas.length*484,220-(value-min)/(max-min)*196] as const;
  const path=s.points.map((p,i)=>coords(i,p).join(",")).join(" ");
  const [x,y]=coords(s.position,traceValue(s));
  const traversed=s.points.slice(0,Math.floor(s.position)+1).map((p,i)=>coords(i,p).join(",")).concat(x+","+y).join(" ");
  const rising=s.deltas[Math.min(s.deltas.length-1,Math.floor(s.position))]>0;
  const p=Math.min(100,s.progress);
  const finished=s.status==="solved"||s.status==="ended";
  return <section className="puzzle-trace" aria-label="Visible chart tracking challenge">
    <div className="puzzle-stat"><span>Path {Math.min(s.deltas.length,Math.floor(s.position)+1)}/{s.deltas.length}</span><strong>{s.status==="ready"?"Trace ready":finished?"Trace complete":rising?"Rising segment":"Falling segment"}</strong></div>
    <div className="trace-layout">
      <div className="trace-chart">
        <svg viewBox="0 0 520 242" role="img" aria-label="Entire fixed chart path, with a moving arrow showing your current position">
          {Array.from({length:5},(_,i)=><line key={i} x1="18" y1={24+i*49} x2="502" y2={24+i*49} stroke="#634a6c" strokeOpacity=".55" strokeDasharray="3 5"/>)}
          <polyline points={path} fill="none" stroke="#bdabd0" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" opacity=".65"/>
          <polyline points={traversed} fill="none" stroke="#d6b47e" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round"/>
          <line x1={x} y1="14" x2={x} y2="230" stroke="#d6b47e" strokeOpacity=".35" strokeDasharray="4 4"/>
          <g transform={"translate("+x+" "+y+") rotate("+(rising?-36:36)+")"}><path d="M-10 -5 L8 0 L-10 5 L-5 0 Z" fill="#f0ca85" stroke="#251a33" strokeWidth="1"/></g>
        </svg>
      </div>
      <div className="trace-meter" role="progressbar" aria-label="Trace progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(p)}>
        <strong>{Math.floor(p)}%</strong><div className="trace-meter-track"><div style={{height:p+"%"}}/></div><small>100% TARGET</small>
      </div>
    </div>
    {s.status==="ready"?<button className="action trace-start" type="button" onClick={()=>setS(startTrace)}>Start trace</button>:
      <div className="trace-controls" role="group" aria-label="Trace controls">
        <button className={s.tracking?"selected":""} aria-pressed={s.tracking} type="button" disabled={finished} onClick={()=>setS(p=>setTracking(p,true))}>Track</button>
        <button className={!s.tracking?"selected":""} aria-pressed={!s.tracking} type="button" disabled={finished} onClick={()=>setS(p=>setTracking(p,false))}>Rest</button>
      </div>}
    <p className="practice-caption">The entire path is shown in advance. Tracking uphill fills the bar; tracking downhill drains it. Rest keeps it steady. No hidden outcomes.</p>
    {finished&&<Result status={s.status==="solved"?"solved":"ended"} success="Trace complete — 100%." failure={"End of path · "+Math.floor(p)+"% progress."} onComplete={onComplete}/>}
  </section>;
}

function Minefield({level,edition,onComplete}:Props) {
  const [s,setS]=useState(()=>makeMinefield(level,edition));
  const [flagMode,setFlagMode]=useState(false);
  const mineSet=new Set(s.mines??[]), revealed=new Set(s.revealed), flags=new Set(s.flags);
  const safeCount=s.revealed.filter(i=>!mineSet.has(i)).length;
  const completed=s.status!=="playing";
  const totalSafe=s.size*s.size-s.count;
  const [best,setBest]=useState(0);
  const bestKey="blackwell-mine-best:"+level;
  useEffect(()=>{
    let prior=0;
    try{prior=Number(localStorage.getItem(bestKey)??0);}catch{}
    const next=safeTileBest(prior,safeCount,totalSafe);
    setBest(next);
    try{localStorage.setItem(bestKey,String(next));}catch{}
  },[bestKey,safeCount,totalSafe]);
  return <section className="puzzle-minefield" aria-label="Minefield logic puzzle">
    <div className="puzzle-stat"><span>Safe tiles <strong>{safeCount}/{s.size*s.size-s.count}</strong></span><span>Best <strong>{best}</strong></span><span>Flags <strong>{s.flags.length}/{s.count}</strong></span></div>
    <div className="puzzle-toggle" role="group" aria-label="Tile action">
      <button type="button" aria-pressed={!flagMode} className={!flagMode?"selected":""} onClick={()=>setFlagMode(false)}>Reveal</button>
      <button type="button" aria-pressed={flagMode} className={flagMode?"selected":""} onClick={()=>setFlagMode(true)}>Flag</button>
    </div>
    <div className="logic-grid" style={{gridTemplateColumns:"repeat("+s.size+",minmax(0,1fr))"}}>
      {Array.from({length:s.size*s.size},(_,i)=>{
        const open=revealed.has(i),mine=mineSet.has(i)&&(completed||open),flag=flags.has(i),count=open&&!mine?adjacentMines(s,i):null;
        const label=mine?"mine":open?(count===0?"no adjacent mines":count+" adjacent mines"):flag?"flagged":"covered";
        return <button key={i} type="button" className={"logic-cell"+(open?" revealed":"")+(mine?" exposed-mine":"")+(s.hit===i?" hit":"")+(flag?" flagged":"")}
          aria-label={"Row "+(Math.floor(i/s.size)+1)+", column "+(i%s.size+1)+", "+label}
          onClick={()=>setS(p=>flagMode?flagCell(p,i):revealCell(p,i))}
          onContextMenu={e=>{e.preventDefault();setS(p=>flagCell(p,i));}}
          disabled={completed||open}>
          {mine?<Jester className="mine-jester"/>:open?<><span className="mine-star" aria-hidden="true">✦</span>{count!==0&&<span className="mine-clue">{count}</span>}</>:flag?"⚑":""}
        </button>;
      })}
    </div>
    <p className="practice-caption">The first reveal is always safe. Right-click to flag on desktop, or select Flag on mobile. Open all safe tiles to solve the board. Your best revealed count is saved automatically.</p>
    <Result status={s.status} success={"All "+safeCount+" safe tiles revealed."} failure="A mine was revealed. Inspect the solved layout or try a new board." onComplete={onComplete}/>
  </section>;
}

const PRECISION_KEY="blackwell-precision-records";
function readPrecisionRecords(level:Level):AccuracyRecord[]{
  try{
    const v=JSON.parse(localStorage.getItem(PRECISION_KEY+":"+level)??"[]");
    return Array.isArray(v)?v.filter(r=>r&&Number.isSafeInteger(r.score)&&r.score>=0&&r.score<=100&&Number.isSafeInteger(r.edition)&&r.edition>=0&&typeof r.id==="string").sort((a,b)=>b.score-a.score).slice(0,5):[];
  }catch{return [];}
}
function Precision({level,edition,onComplete}:Props){
  const [s,setS]=useState(()=>makePrecision(level,edition));
  const [records,setRecords]=useState<AccuracyRecord[]>([]);
  const recorded=useRef(false);
  const advance=useCallback((dt:number)=>setS(p=>stepPrecision(p,dt)),[]);
  useActiveFrame(s.status==="playing",advance);
  useEffect(()=>{setRecords(readPrecisionRecords(level));},[level]);
  const score=precisionScore(s),target=precisionTarget(s),tolerance=precisionTolerance(level);
  useEffect(()=>{
    if(s.status!=="solved"||recorded.current)return;
    recorded.current=true;
    const next=addAccuracyRecord(readPrecisionRecords(level),{score,edition,id:String(Date.now())+"-"+edition});
    setRecords(next);
    try{localStorage.setItem(PRECISION_KEY+":"+level,JSON.stringify(next));}catch{}
  },[s.status,level,score,edition]);
  const end=s.status==="solved",review=s.status==="review"||end,last=s.results[s.results.length-1];
  const point=(angle:number,r:number)=>[120+Math.sin(angle*Math.PI/180)*r,120-Math.cos(angle*Math.PI/180)*r];
  const a=point(target-tolerance,94),b=point(target+tolerance,94);
  const current=point(s.angle,83);
  return <section className="puzzle-precision" aria-label="Precision timing challenge">
    <div className="puzzle-stat"><span>Trial <strong>{Math.min(PRECISION_TRIALS,s.results.length+1)}/{PRECISION_TRIALS}</strong></span><span>Accuracy <strong>{score}%</strong></span></div>
    <div className="precision-stage">
      <svg viewBox="0 0 240 240" role="img" aria-label="Rotating pointer and visible highlighted target">
        <circle cx="120" cy="120" r="103" fill="#21182c" stroke="#594263" strokeWidth="2"/>
        <circle cx="120" cy="120" r="94" fill="none" stroke="#6a5278" strokeWidth="2"/>
        {Array.from({length:36},(_,i)=>{const p=point(i*10,i%3===0?85:90),q=point(i*10,96);return <line key={i} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke="#967ea5" strokeWidth={i%3===0?2:1}/>;})}
        <path d={"M "+a[0]+" "+a[1]+" A 94 94 0 0 1 "+b[0]+" "+b[1]} stroke="#c7ab73" strokeWidth="15" fill="none" strokeLinecap="round" opacity=".7"/>
        <g transform={"rotate("+target+" 120 120)"}><line x1="120" y1="17" x2="120" y2="36" stroke="#f0d199" strokeWidth="3"/></g>
        <line x1="120" y1="120" x2={current[0]} y2={current[1]} stroke="#e7ddeb" strokeWidth="4" strokeLinecap="round"/>
        <circle cx={current[0]} cy={current[1]} r="6" fill="#e7ddeb"/>
        <circle cx="120" cy="120" r="7" fill="#bda0cd"/>
      </svg>
      <div className="precision-readout"><strong>{review&&last?last.accuracy+"%":s.status==="ready"?"READY":"ALIGN"}</strong><span>{review&&last?last.error.toFixed(1)+"° from center":"Visible target"}</span></div>
    </div>
    <div className="control-row puzzle-actions">
      {s.status==="ready"?<button type="button" className="action" onClick={()=>setS(startPrecision)}>Start</button>:
       s.status==="review"?<button type="button" className="action" onClick={()=>setS(nextPrecision)}>Next target</button>:
       s.status==="playing"?<button type="button" className="action" onClick={()=>setS(markPrecision)}>Mark position</button>:null}
    </div>
    <div className="precision-trials" aria-label="Individual accuracy results">{Array.from({length:PRECISION_TRIALS},(_,i)=><span key={i} className={s.results[i]?"recorded":""}>{s.results[i]?s.results[i].accuracy+"%":"—"}</span>)}</div>
    <div className="precision-records">
      <div className="puzzle-stat"><strong>Personal leaderboard</strong><span>{level}</span></div>
      {!records.length&&<p className="practice-caption">Complete ten trials to record your average accuracy.</p>}
      {records.map((r,i)=><div className="precision-record" key={r.id}><span>#{i+1}</span><span>Course {r.edition+1}</span><strong>{r.score}%</strong></div>)}
    </div>
    <Result status={end?"solved":"playing"} success={"Ten trials complete · "+score+"% average accuracy."} failure="" onComplete={onComplete}/>
  </section>;
}

function Spectrum({level,edition,onComplete}:Props) {
  const [s,setS]=useState(()=>makeSpectrum(level,edition));
  return <section className="puzzle-spectrum" aria-label="Spectrum deduction puzzle">
    <div className="puzzle-stat"><span>Attempts <strong>{s.attempts.length}/{s.limit}</strong></span><span>{s.length} symbols</span></div>
    {s.status==="playing"?<div className="spectrum-secret" aria-label="Hidden arrangement">{Array.from({length:s.length},(_,i)=><span key={i}>?</span>)}</div>:
      <div className="spectrum-secret" aria-label="Solution">{s.secret.map((n,i)=><span key={i} className={"spectrum-color-"+n}>{spectrumSymbols[n]}</span>)}</div>}
    <div className="spectrum-history" aria-label="Prior attempts">
      {s.attempts.length===0&&<p className="practice-caption">No attempts yet. Choose the first arrangement below.</p>}
      {s.attempts.map((row,i)=><div className="spectrum-row" key={i}>
        <small>{i+1}</small>
        <div className="spectrum-slots">{row.guess.map((n,j)=><span className={"spectrum-color-"+n} key={j} aria-label={spectrumNames[n]}>{spectrumSymbols[n]}</span>)}</div>
        <div className="spectrum-clues"><span><strong>{row.clue.exact}</strong> exact</span><span><strong>{row.clue.misplaced}</strong> misplaced</span></div>
      </div>)}
    </div>
    {s.status==="playing"&&<>
      <div className="spectrum-slots spectrum-current">{Array.from({length:s.length},(_,i)=>{
        const n=s.guess[i];return <span key={i} className={n===undefined?"empty":"spectrum-color-"+n}>{n===undefined?"—":spectrumSymbols[n]}</span>;
      })}</div>
      <div className="spectrum-options">
        {Array.from({length:s.colors},(_,i)=><button className={"spectrum-color-"+i} key={i} type="button" disabled={s.guess.length>=s.length} onClick={()=>setS(p=>addSymbol(p,i))} aria-label={spectrumNames[i]}>{spectrumSymbols[i]}</button>)}
      </div>
      <div className="control-row puzzle-actions"><button type="button" className="back" disabled={!s.guess.length} onClick={()=>setS(eraseSymbol)}>Undo</button>
        <button type="button" className="action" disabled={s.guess.length!==s.length} onClick={()=>setS(submitGuess)}>Check arrangement</button></div>
    </>}
    <p className="practice-caption">Exact means a symbol is in its correct position. Misplaced means it belongs in the arrangement but in another position. Symbols may repeat.</p>
    <Result status={s.status} success={"Arrangement solved in "+s.attempts.length+" attempts."} failure="Attempts complete. The solution is displayed above." onComplete={onComplete}/>
  </section>;
}

const RESULT_KEY="blackwell-puzzle-results";
function readLast(room:string,level:Level){
  try{const v=JSON.parse(localStorage.getItem(RESULT_KEY)??"{}");return typeof v?.[room+":"+level]==="string"?v[room+":"+level] as string:"";}catch{return "";}
}
export default function Arcade({room}:{room:Room}) {
  const [level,setLevel]=useState<Level>("Standard");
  const [edition,setEdition]=useState(0);
  const [reset,setReset]=useState(0);
  const [last,setLast]=useState("");
  const recordRoom=room===0?"trace":room===2?"precision":String(room);
  useEffect(()=>{setLast(readLast(recordRoom,level));},[recordRoom,level]);
  // Completion records are isolated from accounts and keyed to the completed puzzle level.
  const onComplete=useCallback((result:string)=>{
    setLast(result);
    try{
      const parsed=JSON.parse(localStorage.getItem(RESULT_KEY)??"{}");
      const records=parsed&&typeof parsed==="object"&&!Array.isArray(parsed)?parsed:{};
      localStorage.setItem(RESULT_KEY,JSON.stringify({...records,[recordRoom+":"+level]:result}));
    }catch{/* The active puzzle remains playable if browser storage is unavailable. */}
  },[recordRoom,level]);
  const props:Props={level,edition,onComplete};
  return <div className="arcade practice-arcade puzzle-arcade">
    <p className="puzzle-instructions">{instructions[room]}</p>
    <div className="puzzle-toolbar">
      <label>Difficulty <select value={level} onChange={e=>setLevel(e.target.value as Level)}>{puzzleLevels.map(l=><option key={l} value={l}>{levelLabels[l]}</option>)}</select></label>
      <button className="back" type="button" onClick={()=>setReset(r=>r+1)}>Restart</button>
      <button className="back" type="button" onClick={()=>setEdition(i=>(i+1)%10000)}>New {room===2?"course":room===0?"trace":"puzzle"}</button>
    </div>
    <div key={room+":"+level+":"+edition+":"+reset} className="puzzle-body">
      {room===0?<Signal {...props}/>:room===1?<Minefield {...props}/>:room===2?<Precision {...props}/>:<Spectrum {...props}/>}
    </div>
    {last&&<p className="practice-caption puzzle-last">Last completed result: {last}</p>}
    <div className="arcade-footer">Independent puzzle · No financial effects</div>
  </div>;
}
