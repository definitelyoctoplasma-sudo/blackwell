"use client";

import { useEffect, useRef, useState } from "react";
import {
  advanceArcade, accuracy, arrows, arrowNames, createSession, descriptions, levels,
  meanDistance, meanElapsed, mirrorFor, patternFor, previewDuration, readPracticeRecords,
  recordKey, recordSession, RECORD_KEY, roundLimit, successes, targetDuration, targetFor,
  targetSize, timingPosition, timingZone,
} from "../game/arcade";
import type { Command, Level, PracticeRecords, Room } from "../game/arcade";

const symbols = ["●","◆","▲","■"] as const;
function durationText(ms:number) { return (ms/1000).toFixed(2)+" s"; }

export default function Arcade({room}:{room:Room}) {
  const [session,setSession]=useState(()=>createSession(room));
  const [elapsed,setElapsed]=useState(0);
  const [paused,setPaused]=useState(false);
  const [records,setRecords]=useState<PracticeRecords>({});
  const [storageNote,setStorageNote]=useState("");
  const elapsedRef=useRef(0);
  const reviewButton=useRef<HTMLButtonElement>(null);
  const finishedHeading=useRef<HTMLHeadingElement>(null);
  const total=roundLimit(room);
  function send(a:Command) { setSession(s=>advanceArcade(s,a)); }

  useEffect(()=>{
    try { setRecords(readPracticeRecords(localStorage.getItem(RECORD_KEY))); }
    catch { setStorageNote("Practice history is unavailable in this browser."); }
  },[]);
  useEffect(()=>{
    if(session.phase!=="finished")return;
    try {
      const next=recordSession(readPracticeRecords(localStorage.getItem(RECORD_KEY)),session);
      localStorage.setItem(RECORD_KEY,JSON.stringify(next));
      setRecords(next);
    }catch { setStorageNote("This session could not be saved locally."); }
    finishedHeading.current?.focus();
  },[session]);
  useEffect(()=>{
    if(session.phase==="review")reviewButton.current?.focus();
  },[session.phase]);

  // Time measures focused, visible play only. Ref held across animation frames.
  useEffect(()=>{
    elapsedRef.current=0;
    setElapsed(0);
    setPaused(false);
    if(session.phase!=="preview"&&session.phase!=="active")return;
    let last=performance.now();
    let frame=0, running=true;
    const visible=()=>document.visibilityState==="visible"&&document.hasFocus();
    function syncFocus() {
      last=performance.now();
      setPaused(!visible());
    }
    function animate(now:number) {
      if(!running)return;
      const focused=visible();
      if(focused)elapsedRef.current+=Math.min(100,Math.max(0,now-last));
      last=now;
      const ms=elapsedRef.current;
      setElapsed(ms);
      if(session.phase==="preview"&&ms>=previewDuration(session)){
        setSession(s=>advanceArcade(s,{type:"hide",round:session.round,elapsedMs:ms}));
        return;
      }
      if(session.phase==="active"&&session.room===2&&ms>=targetDuration(session)){
        setSession(s=>advanceArcade(s,{type:"expire",round:session.round,elapsedMs:ms}));
        return;
      }
      frame=requestAnimationFrame(animate);
    }
    syncFocus();
    document.addEventListener("visibilitychange",syncFocus);
    window.addEventListener("blur",syncFocus);
    window.addEventListener("focus",syncFocus);
    frame=requestAnimationFrame(animate);
    return ()=>{
      running=false;
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange",syncFocus);
      window.removeEventListener("blur",syncFocus);
      window.removeEventListener("focus",syncFocus);
    };
  // Only restart the clock when changing stage/question, not each partial memory answer.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[session.phase,session.round,session.edition,session.level,session.room]);

  const active=session.phase==="active";
  const review=session.phase==="review";
  const ready=session.phase==="ready";
  const finished=session.phase==="finished";
  const latest=records[recordKey(room,session.level)];
  const currentResult=session.results[session.results.length-1];
  const pattern=patternFor(session);
  const mirror=mirrorFor(session);
  const zone=timingZone(session);
  const marker=session.stoppedAt??timingPosition(session,elapsed);
  const target=targetFor(session);
  const preview=session.phase==="preview";
  const canAnswer=active&&!paused;

  function answer(choice:number) {
    if(!canAnswer)return;
    send({type:"answer",round:session.round,choice,elapsedMs:elapsedRef.current});
  }
  function stop() {
    if(!canAnswer)return;
    // Use the last visible frame rather than a position not yet rendered.
    send({type:"stop",round:session.round,elapsedMs:elapsed});
  }
  function reset() {
    send({type:"new",level:session.level,edition:(session.edition+1)%1_000_000});
  }

  return <div className="arcade practice-arcade">
    <div className="arcade-header">
      <span> {room===0?"Memory":room===1?"Spatial reasoning":room===2?"Attention":"Coordination"} </span>
      <strong>{successes(session)} / {total} correct</strong>
    </div>
    <div className="practice-progress" aria-label={session.results.length+" of "+total+" completed"}>
      {Array.from({length:total},(_,i)=><span key={i} className={session.results[i]?(session.results[i].correct?"correct":"incorrect"):!ready&&!finished&&i===session.round?"current":""}/>)}
    </div>

    {ready&&<section className="practice-ready">
      <h2>Choose difficulty</h2>
      <p>{descriptions[room]}</p>
      <fieldset className="practice-levels"><legend className="practice-sr">Difficulty</legend>
        {levels.map(l=><label key={l} className={session.level===l?"selected":""}>
          <input type="radio" name="arcade-level" value={l} checked={session.level===l}
            onChange={()=>send({type:"new",level:l,edition:session.edition})}/>{l}
        </label>)}
      </fieldset>
      <p className="practice-caption">{total} questions · {session.level==="Practice"?"Slower practice; target exercise untimed.":session.level==="Standard"?"Standard pace.":"More demanding patterns or timing."}</p>
      <button className="action practice-primary" onClick={()=>send({type:"start"})}>Start practice</button>
      {latest&&<p className="practice-caption">Last completed: {latest.correct}/{latest.total} correct{room===2?" · "+durationText(latest.meanMs)+" average":room===3?" · "+latest.meanDistance.toFixed(1)+"% average deviation":""}.</p>}
      {Object.keys(records).length>0&&<button className="back" onClick={()=>{
        if(!window.confirm("Clear saved arcade practice results? Financial records are unaffected."))return;
        try{localStorage.removeItem(RECORD_KEY);setRecords({});setStorageNote("");}catch{setStorageNote("Practice history could not be cleared.");}
      }}>Clear practice results</button>}
    </section>}

    {!ready&&!finished&&<>
      <div className="practice-round-label">QUESTION {session.round+1} / {total}</div>
      <p className="practice-status" role="status">{paused?"Paused while this page is unfocused.":session.message}</p>

      {room===0&&<section className="practice-memory">
        <div className="pattern-display" aria-label={preview||review?"Sequence "+pattern.map(i=>i+1).join(", "):"Sequence hidden"}>
          {pattern.map((n,i)=>{
            const visible=preview||review;
            return <span key={i} className={visible?"memory-color color-"+n:"memory-placeholder"}>
              {visible?<>{symbols[n]} <small>{n+1}</small></>:session.entered[i]!==undefined?symbols[session.entered[i]]:"—"}
            </span>;
          })}
        </div>
        {preview&&<div className="practice-meter" aria-hidden="true"><i style={{width:Math.max(0,100-elapsed/previewDuration(session)*100)+"%"}}/></div>}
        {review&&<p className="practice-caption">Your answer: {session.entered.map(n=>n+1).join(" · ")||"No answer"} · Correct: {pattern.map(n=>n+1).join(" · ")}</p>}
        <div className="memory-grid">{symbols.map((symbol,i)=><button key={i} type="button" disabled={!canAnswer}
          aria-label={"Symbol "+(i+1)} className={"memory-color color-"+i} onClick={()=>answer(i)}>
          <span>{symbol}</span><small>{i+1}</small>
        </button>)}</div>
      </section>}

      {room===1&&<section className="practice-mirror">
        <div className={"mirror-board axis-"+mirror.axis}>
          <div className="mirror-half"><span className="practice-caption">Reference</span><strong role="img" aria-label={arrowNames[mirror.direction]}>{arrows[mirror.direction]}</strong></div>
          <div className="mirror-divider" aria-hidden="true"/>
          <div className="mirror-half"><span className="practice-caption">Reflection</span><strong role="img" aria-label={review?arrowNames[mirror.answer]:"Unknown direction"}>{review?arrows[mirror.answer]:"?"}</strong></div>
        </div>
        <p className="practice-caption">{mirror.axis==="vertical"?"Vertical mirror: swap left and right.":"Horizontal mirror: swap up and down."}</p>
        <div className="mirror-options">
          {mirror.options.map((direction,i)=><button key={i} type="button" disabled={!canAnswer}
            aria-label={arrowNames[direction]} className={review?(direction===mirror.answer?"answer-correct":session.choice===i?"answer-incorrect":""):""}
            onClick={()=>answer(i)}>{arrows[direction]}</button>)}
        </div>
      </section>}

      {room===2&&<section className="practice-target">
        <div className="practice-meter" aria-hidden="true"><i style={{width:Number.isFinite(targetDuration(session))?Math.max(0,100-elapsed/targetDuration(session)*100)+"%":"100%"}}/></div>
        <div className="target-grid" style={{gridTemplateColumns:"repeat("+targetSize(session)+",minmax(0,1fr))"}}>
          {Array.from({length:targetSize(session)**2},(_,i)=><button key={i} type="button" disabled={!canAnswer}
            aria-label={(i===target?"Target":"Tile")+" "+(i+1)}
            className={i===target?(review?"answer-correct":"target-active"):review&&session.choice===i?"answer-incorrect":""}
            onClick={()=>answer(i)}>{i===target?"✦":"·"}</button>)}
        </div>
        <p className="practice-caption">{review&&currentResult?durationText(currentResult.elapsedMs):Number.isFinite(targetDuration(session))?Math.max(0,Math.ceil((targetDuration(session)-elapsed)/100)/10).toFixed(1)+" s remaining":"No time limit"}</p>
      </section>}

      {room===3&&<section className="practice-timing">
        <div className="timing-track" aria-hidden="true">
          <div className="timing-zone" style={{left:zone.low+"%",width:zone.high-zone.low+"%"}}/>
          <div className="timing-marker" style={{left:marker+"%"}}/>
        </div>
        <div className="timing-scale"><span>0</span><span>50</span><span>100</span></div>
        <p className="practice-caption">Marker: {marker.toFixed(0)} · Target interval: {zone.low}–{zone.high}</p>
        <button type="button" className="action practice-primary" disabled={!canAnswer} onClick={stop}>Stop marker</button>
        {review&&currentResult&&<p className="practice-caption">Distance from center: {currentResult.distance?.toFixed(1)} percentage points</p>}
      </section>}

      {review&&<div className={"practice-review "+(currentResult?.correct?"review-correct":"review-incorrect")}>
        <strong>{currentResult?.correct?"Correct":"Not quite"}</strong>
        <button ref={reviewButton} type="button" className="back" onClick={()=>send({type:"next",round:session.round})}>
          {session.results.length===total?"View result":"Next question"} →
        </button>
      </div>}
      <button type="button" className="back practice-exit" onClick={()=>{if(window.confirm("End this practice session? Unfinished results won't be saved."))reset();}}>End practice</button>
    </>}

    {finished&&<section className="practice-finished">
      <h2 tabIndex={-1} ref={finishedHeading}>Practice complete</h2>
      <strong className="practice-result">{successes(session)} / {total}</strong>
      <p>{accuracy(session)}% accuracy</p>
      {room===2&&<p>Average response time: {durationText(meanElapsed(session))}</p>}
      {room===3&&<p>Average distance from center: {meanDistance(session).toFixed(1)} percentage points</p>}
      <div className="practice-summary">{session.results.map((r,i)=><div key={i}><span>Question {i+1}</span><strong>{r.correct?"Correct":"Incorrect"}</strong></div>)}</div>
      <button type="button" className="back" onClick={reset}>Return to setup</button>
    </section>}

    {storageNote&&<p className="practice-caption" role="status">{storageNote}</p>}
    <div className="arcade-footer">Independent skill exercise · No monetary rewards</div>
  </div>;
}
