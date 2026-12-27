"use client";

import {useCallback,useEffect,useRef,useState} from "react";
import Jester from "./jester";
import {addAccuracyRecord,safeTileBest} from "../game/skill-games";
import {newReactiveTrace,beginReactiveTrace,reactTrack,reactiveDirection,reactiveProgress,reactiveRemaining,stepReactiveTrace,reactiveValue,
  newMemoryField,memoryTarget,beginMemoryField,selectMemoryTile,memoryScore,memoryErrors,
  newTiming,TIMING_TRIALS,timingTarget,timingTolerance,startTiming,stepTiming,markTiming,nextTiming,timingScore} from "../game/carnival";
import type {AccuracyRecord} from "../game/skill-games";
import {
  puzzleLevels,
  makeSpectrum,addSymbol,eraseSymbol,submitGuess,spectrumSymbols,spectrumNames,
} from "../game/puzzles";
import type {Level,Room} from "../game/puzzles";

const instructions=[
  "React to each new direction. Track while the arrow rises and rest while it falls to fill the accuracy bar.",
  "Memorize the jester locations, hide the board, then reveal the stars from memory.",
  "Mark the pointer when it reaches the highlighted target. Every trial has a new target and spin speed.",
  "Deduce the hidden sequence of symbols. Each attempt gives clues about exact positions and misplaced symbols.",
] as const;
type Props={level:Level;edition:number;seed:number;onComplete:(result:string)=>void};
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
function Signal({level,seed,onComplete}:Props) {
  const [s,setS]=useState(()=>newReactiveTrace(level,seed));
  const advance=useCallback((dt:number)=>setS(p=>stepReactiveTrace(p,dt)),[]);
  useActiveFrame(s.status==="playing",advance);
  const min=Math.min(...s.points)-7,max=Math.max(...s.points)+7;
  const coords=(index:number,value:number)=>[18+index/s.segments.length*484,220-(value-min)/(max-min)*196] as const;
  const [x,y]=coords(s.position,reactiveValue(s));
  // Render the past and present only: the future path is never shown.
  const traversed=s.points.slice(0,Math.floor(s.position)+1).map((p,i)=>coords(i,p).join(",")).concat(x+","+y).join(" ");
  const rising=reactiveDirection(s)==="rising";
  const progress=reactiveProgress(s),finished=s.status==="solved"||s.status==="ended";
  const correct=s.tracking===rising;
  return <section className="puzzle-trace" aria-label="Chart reaction challenge">
    <div className="puzzle-stat"><span>Time <strong>{Math.ceil(reactiveRemaining(s))}s</strong></span><strong>{s.status==="ready"?"Ready":finished?"Trace complete":rising?"↗ Rising":"↘ Falling"}</strong></div>
    <div className="trace-layout">
      <div className="trace-chart">
        <svg viewBox="0 0 520 242" role="img" aria-label="The current arrow and its completed chart history">
          {Array.from({length:5},(_,i)=><line key={i} x1="18" y1={24+i*49} x2="502" y2={24+i*49} stroke="#634a6c" strokeOpacity=".55" strokeDasharray="3 5"/>)}
          <polyline points={traversed} fill="none" stroke="#d6b47e" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round"/>
          <line x1={x} y1="14" x2={x} y2="230" stroke="#d6b47e" strokeOpacity=".35" strokeDasharray="4 4"/>
          <g transform={"translate("+x+" "+y+") rotate("+(rising?-36:36)+")"}><path d="M-10 -5 L8 0 L-10 5 L-5 0 Z" fill="#f0ca85" stroke="#251a33" strokeWidth="1"/></g>
        </svg>
      </div>
      <div className="trace-meter" role="progressbar" aria-label="Reaction progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(progress)}>
        <strong>{Math.floor(progress)}%</strong><div className="trace-meter-track"><div style={{height:progress+"%"}}/></div><small>100% TARGET</small>
      </div>
    </div>
    {s.status==="ready"?<button className="action trace-start" type="button" onClick={()=>setS(beginReactiveTrace)}>Start trace</button>:
      <div className="trace-controls" role="group" aria-label="Trace controls">
        <button className={s.tracking?"selected":""} aria-pressed={s.tracking} type="button" disabled={finished} onClick={()=>setS(p=>reactTrack(p,true))}>In · Track</button>
        <button className={!s.tracking?"selected":""} aria-pressed={!s.tracking} type="button" disabled={finished} onClick={()=>setS(p=>reactTrack(p,false))}>Out · Rest</button>
      </div>}
    <p className="practice-caption">{s.status==="playing"?(correct?"Tracking correctly.":"Switch to match the arrow."):"The route changes unpredictably. Match the current direction until the bar reaches 100%."}</p>
    {finished&&<Result status={s.status==="solved"?"solved":"ended"} success="Trace complete — 100%." failure={"Time complete · "+Math.floor(progress)+"% progress."} onComplete={onComplete}/>}
  </section>;
}

function Minefield({level,seed,onComplete}:Props) {
  const [s,setS]=useState(()=>newMemoryField(level,seed));
  const [best,setBest]=useState(0);
  const recorded=useRef(false);
  const bestKey="blackwell-memory-best:"+level;
  const hazards=new Set(s.hazards),selected=new Set(s.selected);
  const score=memoryScore(s),errors=memoryErrors(s),target=memoryTarget(s);
  const preview=s.status==="preview",finished=s.status==="finished";
  useEffect(()=>{
    try{setBest(safeTileBest(Number(localStorage.getItem(bestKey)??0),0,target));}catch{}
  },[bestKey,target]);
  useEffect(()=>{
    if(!finished||recorded.current)return;
    recorded.current=true;
    let prior=0;try{prior=Number(localStorage.getItem(bestKey)??0);}catch{}
    const next=safeTileBest(prior,score,target);
    setBest(next);try{localStorage.setItem(bestKey,String(next));}catch{}
  },[bestKey,finished,score,target]);
  return <section className="puzzle-minefield puzzle-memory-field" aria-label="Minefield memory challenge">
    <div className="puzzle-stat"><span>Stars <strong>{score}/{target}</strong></span><span>Errors <strong>{errors}</strong></span><span>Best <strong>{best}</strong></span></div>
    <div className="memory-stage-title">{preview?"MEMORIZE THE BOARD":finished?"ROUND COMPLETE":(target-s.selected.length)+" PICKS LEFT"}</div>
    <div className="logic-grid" style={{gridTemplateColumns:"repeat("+s.size+",minmax(0,1fr))"}}>
      {Array.from({length:s.size*s.size},(_,i)=>{
        const open=selected.has(i)||preview||finished,mine=hazards.has(i);
        const label=open?(mine?"jester":"star"):"covered";
        return <button key={i} type="button" className={"logic-cell memory-cell"+(open?" revealed":"")+(open&&mine?" exposed-mine":"")+(selected.has(i)&&mine?" hit":"")+(selected.has(i)&&!mine?" memory-correct":"")}
          aria-label={"Row "+(Math.floor(i/s.size)+1)+", column "+(i%s.size+1)+", "+label}
          onClick={()=>setS(p=>selectMemoryTile(p,i))}
          disabled={preview||finished||selected.has(i)}>
          {open?(mine?<Jester className="mine-jester"/>:<span className="memory-star" aria-hidden="true">✦</span>):null}
        </button>;
      })}
    </div>
    {preview?<button className="action trace-start" type="button" onClick={()=>setS(beginMemoryField)}>Hide board · Start</button>:
      <p className="practice-caption">{finished?"All picks recorded.":"Reveal the stars you remember. You have "+(target-s.selected.length)+" picks remaining."}</p>}
    {finished&&<Result status={score===target?"solved":"ended"} success={"Perfect recall · "+score+"/"+target+" stars."} failure={"Memory result · "+score+"/"+target+" stars found."} onComplete={onComplete}/>}
  </section>;
}

const PRECISION_KEY="blackwell-random-timing-records";
function readPrecisionRecords(level:Level):AccuracyRecord[]{
  try{
    const v=JSON.parse(localStorage.getItem(PRECISION_KEY+":"+level)??"[]");
    return Array.isArray(v)?v.filter(r=>r&&Number.isSafeInteger(r.score)&&r.score>=0&&r.score<=100&&Number.isSafeInteger(r.edition)&&r.edition>=0&&typeof r.id==="string").sort((a,b)=>b.score-a.score).slice(0,5):[];
  }catch{return [];}
}
function Precision({level,edition,seed,onComplete}:Props){
  const [s,setS]=useState(()=>newTiming(level,seed));
  const [records,setRecords]=useState<AccuracyRecord[]>([]);
  const recorded=useRef(false);
  const advance=useCallback((dt:number)=>setS(p=>stepTiming(p,dt)),[]);
  useActiveFrame(s.status==="playing",advance);
  useEffect(()=>{setRecords(readPrecisionRecords(level));},[level]);
  const score=timingScore(s),target=timingTarget(s),tolerance=timingTolerance(level);
  useEffect(()=>{
    if(s.status!=="finished"||recorded.current)return;
    recorded.current=true;
    const next=addAccuracyRecord(readPrecisionRecords(level),{score,edition,id:String(Date.now())+"-"+edition});
    setRecords(next);
    try{localStorage.setItem(PRECISION_KEY+":"+level,JSON.stringify(next));}catch{}
  },[s.status,level,score,edition]);
  const end=s.status==="finished",review=s.status==="review"||end,last=s.results[s.results.length-1];
  const point=(angle:number,r:number)=>[120+Math.sin(angle*Math.PI/180)*r,120-Math.cos(angle*Math.PI/180)*r];
  const a=point(target-tolerance,94),b=point(target+tolerance,94);
  const current=point(s.angle,83);
  return <section className="puzzle-precision" aria-label="Precision timing challenge">
    <div className="puzzle-stat"><span>Trial <strong>{Math.min(TIMING_TRIALS,s.results.length+1)}/{TIMING_TRIALS}</strong></span><span>Accuracy <strong>{score}%</strong></span></div>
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
      {s.status==="ready"?<button type="button" className="action" onClick={()=>setS(startTiming)}>Start</button>:
       s.status==="review"?<button type="button" className="action" onClick={()=>setS(nextTiming)}>Next target</button>:
       s.status==="playing"?<button type="button" className="action" onClick={()=>setS(markTiming)}>Mark pointer</button>:null}
    </div>
    <div className="precision-trials" aria-label="Individual accuracy results">{Array.from({length:TIMING_TRIALS},(_,i)=><span key={i} className={s.results[i]?"recorded":""}>{s.results[i]?s.results[i].accuracy+"%":"—"}</span>)}</div>
    <div className="precision-records">
      <div className="puzzle-stat"><strong>Personal leaderboard</strong><span>{level}</span></div>
      {!records.length&&<p className="practice-caption">Complete ten randomized targets to record your average accuracy.</p>}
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
  const [seed,setSeed]=useState(()=>Math.floor(Math.random()*0x100000000));
  const [reset,setReset]=useState(0);
  const [last,setLast]=useState("");
  const recordRoom=room===0?"reactive-trace":room===1?"memory-field":room===2?"random-timing":String(room);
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
  const props:Props={level,edition,seed,onComplete};
  return <div className="arcade practice-arcade puzzle-arcade">
    <p className="puzzle-instructions">{instructions[room]}</p>
    <div className="puzzle-toolbar">
      <label>Difficulty <select value={level} onChange={e=>setLevel(e.target.value as Level)}>{puzzleLevels.map(l=><option key={l} value={l}>{levelLabels[l]}</option>)}</select></label>
      <button className="back" type="button" onClick={()=>setReset(r=>r+1)}>Restart</button>
      <button className="back" type="button" onClick={()=>{setEdition(i=>(i+1)%10000);setSeed(Math.floor(Math.random()*0x100000000));}}>New {room===2?"course":room===0?"trace":"puzzle"}</button>
    </div>
    <div key={room+":"+level+":"+edition+":"+reset+":"+seed} className="puzzle-body">
      {room===0?<Signal {...props}/>:room===1?<Minefield {...props}/>:room===2?<Precision {...props}/>:<Spectrum {...props}/>}
    </div>
    {last&&<p className="practice-caption puzzle-last">Last completed result: {last}</p>}
    <div className="arcade-footer">Carnival · Personal scores</div>
  </div>;
}
