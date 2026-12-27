"use client";

import {useCallback,useEffect,useRef,useState} from "react";
import {
  puzzleLevels,makeSignal,turnPipe,connectedSignal,pipeGlyph,pipeLabel,
  makeMinefield,adjacentMines,revealCell,flagCell,
  makeCourse,stepCourse,COURSE_WIDTH,COURSE_HEIGHT,BALL_RADIUS,CHECKPOINT_RADIUS,
  makeSpectrum,addSymbol,eraseSymbol,submitGuess,spectrumSymbols,spectrumNames,
} from "../game/puzzles";
import type {Level,CourseState,Vec,Room} from "../game/puzzles";

const instructions=[
  "Rotate the connectors to send a continuous signal from the marked input to the marked output.",
  "Reveal every safe tile. Numbers count adjacent mines; use flags to mark the tiles you deduce contain mines.",
  "Steer the ball around the pegs with the arrow keys or on-screen controls. Visit all three numbered checkpoints in order, then reach the finish.",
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

function Signal({level,edition,onComplete}:Props) {
  const [s,setS]=useState(()=>makeSignal(level,edition));
  const live=connectedSignal(s);
  return <section className="puzzle-signal" aria-label="Signal routing">
    <div className="puzzle-stat"><span>Rotations <strong>{s.moves}</strong></span><span>{s.size} × {s.size}</span></div>
    <div className="pipe-grid" style={{gridTemplateColumns:"repeat("+s.size+",minmax(0,1fr))"}}>
      {s.tiles.map((mask,i)=><button key={i} type="button" className={"pipe-tile"+(live.has(i)?" pipe-powered":"")+(i===s.start?" pipe-input":"")+(i===s.end?" pipe-output":"")}
        aria-label={"Row "+(Math.floor(i/s.size)+1)+", column "+(i%s.size+1)+", connects "+pipeLabel(mask)+(i===s.start?", input":i===s.end?", output":"")}
        disabled={s.status!=="playing"} onClick={()=>setS(p=>turnPipe(p,i))}>
        <span aria-hidden="true">{pipeGlyph(mask)}</span>
        {i===s.start&&<small>IN</small>}
        {i===s.end&&<small>OUT</small>}
      </button>)}
    </div>
    <p className="practice-caption">Connected tiles are highlighted. Press any connector to rotate it 90°.</p>
    <Result status={s.status} success={"Signal connected in "+s.moves+" rotations."} failure="Puzzle ended." onComplete={onComplete}/>
  </section>;
}

function Minefield({level,edition,onComplete}:Props) {
  const [s,setS]=useState(()=>makeMinefield(level,edition));
  const [flagMode,setFlagMode]=useState(false);
  const mineSet=new Set(s.mines??[]), revealed=new Set(s.revealed), flags=new Set(s.flags);
  const safeCount=s.revealed.filter(i=>!mineSet.has(i)).length;
  const completed=s.status!=="playing";
  return <section className="puzzle-minefield" aria-label="Minefield logic puzzle">
    <div className="puzzle-stat"><span>Safe tiles <strong>{safeCount}/{s.size*s.size-s.count}</strong></span><span>Flags <strong>{s.flags.length}/{s.count}</strong></span></div>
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
          {mine?"×":open?(count===0?"":count):flag?"⚑":""}
        </button>;
      })}
    </div>
    <p className="practice-caption">The first reveal is always safe. Right-click to flag on desktop, or select Flag on mobile. Open all safe tiles to solve the board.</p>
    <Result status={s.status} success={"All "+safeCount+" safe tiles revealed."} failure="A mine was revealed. Inspect the solved layout or try a new board." onComplete={onComplete}/>
  </section>;
}

type Direction="up"|"down"|"left"|"right";
const keyDirections:Record<string,Direction>={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right",w:"up",s:"down",a:"left",d:"right"};
const controlLabels:Record<Direction,string>={up:"↑",down:"↓",left:"←",right:"→"};
const posStyle=(p:Vec,radius:number):React.CSSProperties=>({left:p.x/COURSE_WIDTH*100+"%",top:p.y/COURSE_HEIGHT*100+"%",width:radius*2/COURSE_WIDTH*100+"%"});
function PegCourse({level,edition,onComplete}:Props) {
  const [s,setS]=useState(()=>makeCourse(level,edition));
  const [paused,setPaused]=useState(false);
  const current=useRef<CourseState>(s);
  const controls=useRef(new Set<Direction>());
  const playArea=useRef<HTMLDivElement>(null);
  function press(dir:Direction){controls.current.add(dir);}
  function release(dir:Direction){controls.current.delete(dir);}
  useEffect(()=>{
    let last=performance.now(),frame=0,running=true;
    const isFocused=()=>document.visibilityState==="visible"&&document.hasFocus();
    function focusChanged(){controls.current.clear();last=performance.now();setPaused(!isFocused());}
    function tick(now:number){
      if(!running)return;
      const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
      const keys=controls.current;
      const move={x:Number(keys.has("right"))-Number(keys.has("left")),y:Number(keys.has("down"))-Number(keys.has("up"))};
      const before=current.current;
      if(isFocused()&&before.status==="playing"&&dt>0){
        if(move.x||move.y||Math.hypot(before.velocity.x,before.velocity.y)>.1){
          const next=stepCourse(before,move,dt);
          current.current=next;
          setS(next);
        }
      }
      if(current.current.status==="playing")frame=requestAnimationFrame(tick);
    }
    focusChanged();
    document.addEventListener("visibilitychange",focusChanged);
    window.addEventListener("focus",focusChanged);
    window.addEventListener("blur",focusChanged);
    frame=requestAnimationFrame(tick);
    return ()=>{running=false;cancelAnimationFrame(frame);controls.current.clear();document.removeEventListener("visibilitychange",focusChanged);window.removeEventListener("focus",focusChanged);window.removeEventListener("blur",focusChanged);};
  },[]);
  return <section className="puzzle-course" aria-label="Peg obstacle course"
    onKeyDown={e=>{const dir=keyDirections[e.key];if(dir){e.preventDefault();press(dir);}}}
    onKeyUp={e=>{const dir=keyDirections[e.key];if(dir){e.preventDefault();release(dir);}}}
    onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))controls.current.clear();}}>
    <div className="puzzle-stat"><span>Checkpoints <strong>{s.checkpoint}/{s.checkpoints.length}</strong></span><span>{s.checkpoint===s.checkpoints.length?"Finish unlocked":"Navigate in order"}</span></div>
    <div ref={playArea} className="course-board" tabIndex={0} aria-label="Obstacle board, focus here to use arrow keys.">
      {s.pegs.map((p,i)=><div className="course-peg" aria-hidden="true" key={i} style={posStyle(p,p.r)}/>)}
      {s.checkpoints.map((p,i)=><div key={i} className={"course-checkpoint"+(i<s.checkpoint?" visited":i===s.checkpoint?" next":"")} style={posStyle(p,CHECKPOINT_RADIUS)} aria-hidden="true">{i+1}</div>)}
      <div className={"course-goal"+(s.checkpoint===s.checkpoints.length?" unlocked":"")} style={posStyle(s.goal,CHECKPOINT_RADIUS)} aria-hidden="true">✓</div>
      <div className="course-ball" style={posStyle(s.pos,BALL_RADIUS)} aria-hidden="true"/>
    </div>
    <div className="course-controls" role="group" aria-label="Steering controls">
      {(["up","left","down","right"] as const).map(dir=><button key={dir} type="button" className={"course-control direction-"+dir} aria-label={"Steer "+dir} disabled={s.status!=="playing"}
        onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);press(dir);}}
        onPointerUp={e=>{release(dir);if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);}}
        onPointerCancel={()=>release(dir)} onLostPointerCapture={()=>release(dir)}
        onKeyDown={e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();press(dir);}}}
        onKeyUp={e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();release(dir);}}}>{controlLabels[dir]}</button>)}
    </div>
    <p className="practice-caption">{paused?"Paused while the page is not focused.":"Hold a control to steer. You can move in any direction and bounce off pegs."}</p>
    <Result status={s.status} success="All checkpoints reached. Course complete." failure="Course ended." onComplete={onComplete}/>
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
function readLast(room:Room,level:Level){
  try{const v=JSON.parse(localStorage.getItem(RESULT_KEY)??"{}");return typeof v?.[room+":"+level]==="string"?v[room+":"+level] as string:"";}catch{return "";}
}
export default function Arcade({room}:{room:Room}) {
  const [level,setLevel]=useState<Level>("Standard");
  const [edition,setEdition]=useState(0);
  const [reset,setReset]=useState(0);
  const [last,setLast]=useState("");
  useEffect(()=>{setLast(readLast(room,level));},[room,level]);
  // Completion records are isolated from accounts and keyed to the completed puzzle level.
  const onComplete=useCallback((result:string)=>{
    setLast(result);
    try{
      const parsed=JSON.parse(localStorage.getItem(RESULT_KEY)??"{}");
      const records=parsed&&typeof parsed==="object"&&!Array.isArray(parsed)?parsed:{};
      localStorage.setItem(RESULT_KEY,JSON.stringify({...records,[room+":"+level]:result}));
    }catch{/* The active puzzle remains playable if browser storage is unavailable. */}
  },[room,level]);
  const props:Props={level,edition,onComplete};
  return <div className="arcade practice-arcade puzzle-arcade">
    <p className="puzzle-instructions">{instructions[room]}</p>
    <div className="puzzle-toolbar">
      <label>Difficulty <select value={level} onChange={e=>setLevel(e.target.value as Level)}>{puzzleLevels.map(l=><option key={l} value={l}>{levelLabels[l]}</option>)}</select></label>
      <button className="back" type="button" onClick={()=>setReset(r=>r+1)}>Restart</button>
      <button className="back" type="button" onClick={()=>setEdition(i=>(i+1)%10000)}>New {room===2?"course":"puzzle"}</button>
    </div>
    <div key={room+":"+level+":"+edition+":"+reset} className="puzzle-body">
      {room===0?<Signal {...props}/>:room===1?<Minefield {...props}/>:room===2?<PegCourse {...props}/>:<Spectrum {...props}/>}
    </div>
    {last&&<p className="practice-caption puzzle-last">Last completed result: {last}</p>}
    <div className="arcade-footer">Independent puzzle · No financial effects</div>
  </div>;
}
