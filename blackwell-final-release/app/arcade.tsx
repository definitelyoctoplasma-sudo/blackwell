"use client";

import {useCallback,useEffect,useRef,useState} from "react";
import Jester from "./jester";
import {safeTileBest} from "../game/skill-games";
import {newReactiveTrace,beginReactiveTrace,reactTrack,reactiveDirection,reactiveProgress,reactiveRemaining,stepReactiveTrace,reactiveValue,traceVisualSpeed,
  newMemoryField,memoryTarget,beginMemoryField,hideMemoryField,selectMemoryTile,memoryScore,memoryErrors,MEMORY_PREVIEW_MS,
  newCounter,startCounter,activeCounterCue,stepCounter,pressCounter,counterStats,COUNTER_CUE_COUNT,counterWindow,rankCounterRecords} from "../game/carnival";
import type {CounterRecord} from "../game/carnival";
import {
  puzzleLevels,
  makeSpectrum,addSymbol,eraseSymbol,submitGuess,spectrumSymbols,spectrumNames,
} from "../game/puzzles";
import type {Level,Room} from "../game/puzzles";

const instructions=[
  "React to each new direction. Track while the arrow rises and rest while it falls to fill the accuracy bar.",
  "The board appears for 0.1 seconds. Remember the jester locations, then reveal stars from memory. One jester ends the round.",
  "Press only positive cues while the button is lit. Avoid negative or zero cues; missing a positive cue costs one point.",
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
function Crash({level,seed,onComplete}:Props) {
  const [s,setS]=useState(()=>newReactiveTrace(level,seed));
  const advance=useCallback((dt:number)=>setS(p=>stepReactiveTrace(p,dt)),[]);
  useActiveFrame(s.status==="playing",advance);
  const min=Math.min(...s.points)-7,max=Math.max(...s.points)+7;
  const speed=traceVisualSpeed(level),camera=Math.max(0,s.elapsed*speed-400);
  const coords=(seconds:number,value:number)=>[32+seconds*speed-camera,213-(value-min)/(max-min)*184] as const;
  const [x,y]=coords(s.elapsed,reactiveValue(s));
  // A scrolling viewport moves the chart at twenty times the former horizontal rate.
  // Future points never appear; the larger arrow and direction still guide reactions.
  let time=0;
  const history=s.points.slice(0,Math.floor(s.position)+1).map((p,i)=>{
    if(i>0)time+=s.segments[i-1].duration;
    return coords(time,p).join(",");
  });
  const traversed=history.concat(x+","+y).join(" ");
  const rising=reactiveDirection(s)==="rising";
  const progress=reactiveProgress(s),finished=s.status==="solved"||s.status==="ended";
  const correct=s.tracking===rising;
  return <section className="puzzle-trace" aria-label="Chart reaction challenge">
    <div className="puzzle-stat"><span>Time <strong>{Math.ceil(reactiveRemaining(s))}s</strong></span><strong>{s.status==="ready"?"Ready":finished?"Trace complete":rising?"↗ Rising":"↘ Falling"}</strong></div>
    <div className="trace-layout">
      <div className="trace-chart">
        <svg viewBox="0 0 520 242" role="img" aria-label="The current arrow and its completed chart history">
          {Array.from({length:5},(_,i)=><line key={i} x1="18" y1={24+i*49} x2="502" y2={24+i*49} stroke="#634a6c" strokeOpacity=".55" strokeDasharray="3 5"/>)}
          <polyline points={traversed} fill="none" stroke="#d6b47e" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round"/>
          <line x1={x} y1="14" x2={x} y2="230" stroke="#d6b47e" strokeOpacity=".35" strokeDasharray="4 4"/>
          <g transform={"translate("+x+" "+y+") rotate("+(rising?-36:36)+") scale(3.25)"}><path d="M-10 -5 L8 0 L-10 5 L-5 0 Z" fill="#f0ca85" stroke="#251a33" strokeWidth="1"/></g>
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
  const ready=s.status==="ready",preview=s.status==="preview",finished=s.status==="finished";
  useEffect(()=>{
    if(!preview)return;
    const hide=()=>setS(p=>hideMemoryField(p));
    const timer=window.setTimeout(hide,MEMORY_PREVIEW_MS);
    function hidden(){if(document.visibilityState!=="visible")hide();}
    window.addEventListener("blur",hide);
    document.addEventListener("visibilitychange",hidden);
    return ()=>{clearTimeout(timer);window.removeEventListener("blur",hide);document.removeEventListener("visibilitychange",hidden);};
  },[preview]);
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
    <div className="memory-stage-title">{ready?"READY TO REVEAL":preview?"MEMORIZE":finished?(errors?"MINE HIT":"ROUND COMPLETE"):(target-s.selected.length)+" PICKS LEFT"}</div>
    <div className="logic-grid" style={{gridTemplateColumns:"repeat("+s.size+",minmax(0,1fr))"}}>
      {Array.from({length:s.size*s.size},(_,i)=>{
        const open=selected.has(i)||preview||finished,mine=hazards.has(i);
        const label=open?(mine?"jester":"star"):"covered";
        return <button key={i} type="button" className={"logic-cell memory-cell"+(open?" revealed":"")+(open&&mine?" exposed-mine":"")+(selected.has(i)&&mine?" hit":"")+(selected.has(i)&&!mine?" memory-correct":"")}
          aria-label={"Row "+(Math.floor(i/s.size)+1)+", column "+(i%s.size+1)+", "+label}
          onClick={()=>setS(p=>selectMemoryTile(p,i))}
          disabled={ready||preview||finished||selected.has(i)}>
          {open?(mine?<Jester className="mine-jester"/>:<span className="memory-star" aria-hidden="true">✦</span>):null}
        </button>;
      })}
    </div>
    {ready?<button className="action trace-start" type="button" onClick={()=>setS(beginMemoryField)}>Reveal · 100 ms</button>:preview?<p className="practice-caption">Remember the board.</p>:
      <p className="practice-caption">{finished?(errors?"A mine ended the round.":"Every star revealed."):"Reveal the stars you remember. You have "+(target-s.selected.length)+" picks remaining."}</p>}
    {finished&&<Result status={score===target?"solved":"ended"} success={"Perfect recall · "+score+"/"+target+" stars."} failure={"Mine hit · "+score+"/"+target+" stars found."} onComplete={onComplete}/>}
  </section>;
}

const COUNTER_KEY="blackwell-counter-reaction-records";
function readCounterRecords(level:Level):CounterRecord[]{
  try{return rankCounterRecords(JSON.parse(localStorage.getItem(COUNTER_KEY+":"+level)??"[]"));}catch{return [];}
}
function Reflex({level,seed,onComplete}:Props){
  const [s,setS]=useState(()=>newCounter(level,seed));
  const [records,setRecords]=useState<CounterRecord[]>([]);
  const recorded=useRef(false);
  const active=s.phase==="gap"||s.phase==="cue";
  const advance=useCallback((dt:number)=>setS(p=>stepCounter(p,dt)),[]);
  useActiveFrame(active,advance);
  useEffect(()=>{setRecords(readCounterRecords(level));},[level]);
  const stats=counterStats(s),finished=s.phase==="finished",cue=activeCounterCue(s),last=s.results[s.results.length-1];
  useEffect(()=>{
    if(!finished||recorded.current)return;
    recorded.current=true;
    const next=rankCounterRecords(readCounterRecords(level),{id:String(Date.now())+"-"+seed,score:s.score,hits:stats.hit,errors:stats.errors});
    setRecords(next);
    try{localStorage.setItem(COUNTER_KEY+":"+level,JSON.stringify(next));}catch{}
  },[finished,level,seed,s.score,stats.hit,stats.errors]);
  const format=(n:number)=>n>0?"+"+n:String(n);
  const colour=cue===null?"waiting":cue>0?"positive":cue<0?"negative":"neutral";
  const ready=s.phase==="ready";
  return <section className="counter-game" aria-label="Reflex reaction game">
    <div className="puzzle-stat"><span>Cue <strong>{Math.min(COUNTER_CUE_COUNT,s.index+1)}/{COUNTER_CUE_COUNT}</strong></span><span>Hits <strong>{stats.hit}</strong> / Errors <strong>{stats.errors}</strong></span></div>
    <div className="counter-score"><small>SCORE</small><strong>{format(s.score)}</strong></div>
    <div className="counter-stage">
      <div className="counter-ring" aria-hidden="true"/>
      <button type="button" className={"counter-button "+colour} disabled={!ready&&cue===null}
        onClick={()=>setS(prev=>prev.phase==="ready"?startCounter(prev):pressCounter(prev))}
        aria-label={ready?"Start Reflex":cue===null?"Wait":("Visible cue "+format(cue))}>
        <strong>{ready?"START":finished?"END":cue===null?"—":format(cue)}</strong>
        <small>{ready?"40 CUES":finished?"SESSION COMPLETE":cue===null?"WAIT":cue>0?"PRESS":"LEAVE"}</small>
        {cue!==null&&<span className="counter-timer" aria-hidden="true"><i style={{width:Math.max(0,s.remainingMs/counterWindow(level)*100)+"%"}}/></span>}
      </button>
    </div>
    <div className="counter-feedback" role="status">{last?({hit:"Correct press",mistake:"Wrong press",miss:"Missed cue",avoid:"Avoided",neutral:"Neutral"}[last.response])+" · "+format(last.delta):ready?"Press Start when ready.":"Watch the button."}</div>
    <div className="precision-records"><div className="puzzle-stat"><strong>Personal leaderboard</strong><span>{level}</span></div>
      {!records.length&&<p className="practice-caption">Finish all 40 cues to record your score.</p>}
      {records.map((r,i)=><div className="precision-record" key={r.id}><span>#{i+1}</span><span>{r.hits} hits · {r.errors} errors</span><strong>{format(r.score)}</strong></div>)}
    </div>
    <Result status={finished?"solved":"playing"} success={"Round complete · "+format(s.score)+" points."} failure="" onComplete={onComplete}/>
  </section>;
}

function Cipher({level,edition,onComplete}:Props) {
  const [s,setS]=useState(()=>makeSpectrum(level,edition));
  return <section className="puzzle-spectrum" aria-label="Cipher deduction puzzle">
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
  const recordRoom=room===0?"reactive-trace":room===1?"memory-field":room===2?"counter-reaction":String(room);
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
      <button className="back" type="button" onClick={()=>{setEdition(i=>(i+1)%10000);setSeed(Math.floor(Math.random()*0x100000000));}}>New {room===2?"sequence":room===0?"trace":"puzzle"}</button>
    </div>
    <div key={room+":"+level+":"+edition+":"+reset+":"+seed} className="puzzle-body">
      {room===0?<Crash {...props}/>:room===1?<Minefield {...props}/>:room===2?<Reflex {...props}/>:<Cipher {...props}/>}
    </div>
    {last&&<p className="practice-caption puzzle-last">Last completed result: {last}</p>}
    <div className="arcade-footer">Carnival · Personal scores</div>
  </div>;
}
