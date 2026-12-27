import assert from "node:assert/strict";
import test from "node:test";
import {
  puzzleLevels,makeSignal,signalSolved,connectedSignal,turnPipe,rotateMask,pipeGlyph,pipeLabel,
  makeMinefield,neighbors,adjacentMines,revealCell,flagCell,
  makeCourse,stepCourse,COURSE_WIDTH,COURSE_HEIGHT,BALL_RADIUS,CHECKPOINT_RADIUS,
  makeSpectrum,evaluateGuess,addSymbol,eraseSymbol,submitGuess,
} from "../game/puzzles.ts";
import {newGame} from "../game/engine.ts";

test("Signal: every generated puzzle starts unsolved and has a valid connected solution",()=>{
  for(const level of puzzleLevels)for(let edition=0;edition<40;edition++){
    const s=makeSignal(level,edition);
    assert.equal(s.tiles.length,s.size*s.size);
    assert.equal(signalSolved(s),false);
    assert.equal(new Set(s.path).size,s.path.length);
    const solved={...s,tiles:s.solution};
    assert.equal(signalSolved(solved),true);
    assert.ok(s.path.every(i=>connectedSignal(solved).has(i)));
    assert.ok(s.tiles.every(m=>pipeGlyph(m)!=="·"&&pipeLabel(m).length>0));
  }
});
test("Signal: manual connector rotations can solve a board, and solved boards lock",()=>{
  for(const level of puzzleLevels){
    let s=makeSignal(level,3);
    outer:for(const i of s.path)for(let k=0;k<4&&s.tiles[i]!==s.solution[i];k++){
      s=turnPipe(s,i);if(s.status==="solved")break outer;
    }
    assert.equal(s.status,"solved");
    assert.ok(s.moves>0);assert.equal(turnPipe(s,0),s);
  }
});
test("Signal: rotations preserve the connector's ports and ignore invalid indices",()=>{
  for(const m of [3,6,9,12,5,10]){
    let n=m;for(let i=0;i<4;i++)n=rotateMask(n);
    assert.equal(n,m);
  }
  const s=makeSignal("Standard");
  assert.equal(turnPipe(s,-1),s);assert.equal(turnPipe(s,999),s);
});
test("Minefield: first reveal protects its complete neighborhood and uses correct mine count",()=>{
  for(const level of puzzleLevels)for(const edition of [0,1,23]){
    const initial=makeMinefield(level,edition);
    for(let i=0;i<initial.size**2;i++){
      const s=revealCell(initial,i);
      assert.equal(s.status==="ended",false);
      assert.equal(s.mines.length,s.count);
      assert.equal(new Set(s.mines).size,s.count);
      assert.equal(s.mines.includes(i),false);
      assert.ok(neighbors(s.size,i).every(j=>!s.mines.includes(j)));
      assert.equal(adjacentMines(s,i),0);
      assert.ok(s.revealed.length>=neighbors(s.size,i).length+1);
    }
  }
});
test("Minefield: flags are reversible, protected from reveals, and bounded",()=>{
  let s=makeMinefield("Practice");
  s=flagCell(s,0);assert.deepEqual(s.flags,[0]);assert.equal(revealCell(s,0),s);
  s=flagCell(s,0);assert.deepEqual(s.flags,[]);
  for(let i=0;i<s.count;i++)s=flagCell(s,i);
  assert.equal(flagCell(s,s.count),s);
});
test("Minefield: clue counts match nearby mines and completion requires all safe cells",()=>{
  let s=revealCell(makeMinefield("Standard",1),0);
  for(let i=0;i<s.size**2;i++){
    const expected=neighbors(s.size,i).filter(j=>s.mines.includes(j)).length;
    assert.equal(adjacentMines(s,i),expected);
    if(!s.mines.includes(i))s=revealCell(s,i);
  }
  assert.equal(s.status,"solved");
  assert.equal(s.revealed.length,s.size**2-s.count);
  assert.equal(revealCell(s,s.mines[0]),s);
});
test("Minefield: revealing a mine ends the board, never alters financial state",()=>{
  const financial=newGame(),before=JSON.stringify(financial);
  let s=revealCell(makeMinefield("Practice",2),0);
  if(s.status==="playing"){
    s=revealCell(s,s.mines[0]);
    assert.equal(s.status,"ended");assert.equal(s.hit,s.mines[0]);
  }
  assert.equal(JSON.stringify(financial),before);
});
test("Peg course: fixed steering inputs are deterministic, invalid inputs do nothing",()=>{
  const s=makeCourse("Standard");
  const a=stepCourse(s,{x:1,y:0},.05),b=stepCourse(s,{x:1,y:0},.05);
  assert.deepEqual(a,b);assert.ok(a.pos.x>s.pos.x);
  assert.equal(stepCourse(s,{x:NaN,y:0},.05),s);
  assert.equal(stepCourse(s,{x:1,y:0},-1),s);
});
test("Peg course: bounded substeps prevent the ball passing through walls or circular pegs",()=>{
  let s=makeCourse("Advanced");
  const inputs=[{x:1,y:0},{x:0,y:1},{x:-1,y:0},{x:0,y:-1}];
  for(let i=0;i<1800;i++){
    s=stepCourse(s,inputs[Math.floor(i/150)%4],.06);
    assert.ok(s.pos.x>=BALL_RADIUS&&s.pos.x<=COURSE_WIDTH-BALL_RADIUS);
    assert.ok(s.pos.y>=BALL_RADIUS&&s.pos.y<=COURSE_HEIGHT-BALL_RADIUS);
    for(const p of s.pegs)assert.ok(Math.hypot(s.pos.x-p.x,s.pos.y-p.y)>=p.r+BALL_RADIUS-.05);
  }
});
test("Peg course: goal requires every checkpoint in order, and completion locks movement",()=>{
  let s=makeCourse("Standard");
  s=stepCourse({...s,pos:{...s.goal}},{x:0,y:0},.01);
  assert.equal(s.status,"playing");assert.equal(s.checkpoint,0);
  s=stepCourse({...s,pos:{...s.checkpoints[1]}},{x:0,y:0},.01);
  assert.equal(s.checkpoint,0);
  for(const cp of s.checkpoints)s=stepCourse({...s,pos:{...cp}},{x:0,y:0},.01);
  assert.equal(s.checkpoint,s.checkpoints.length);
  s=stepCourse({...s,pos:{...s.goal}},{x:0,y:0},.01);
  assert.equal(s.status,"solved");
  assert.deepEqual(s.velocity,{x:0,y:0});
  assert.equal(stepCourse(s,{x:1,y:0},.1),s);
});
test("Peg course: all levels and both mirrored layouts have reachable checkpoints and goal",()=>{
  // Grid-based reachability for a ball of the physics radius, adding clearance for actual steering.
  const step=5,pad=BALL_RADIUS+2;
  for(const level of puzzleLevels)for(let edition=0;edition<2;edition++){
    const s=makeCourse(level,edition);
    const accessible=(x,y)=>x>=pad&&x<=COURSE_WIDTH-pad&&y>=pad&&y<=COURSE_HEIGHT-pad&&s.pegs.every(p=>Math.hypot(x-p.x,y-p.y)>=p.r+pad);
    const start=[Math.round(s.pos.x/step)*step,Math.round(s.pos.y/step)*step];
    const q=[start],seen=new Set([start.join(",")]);
    for(let k=0;k<q.length;k++){
      const [x,y]=q[k];
      for(const [dx,dy] of [[step,0],[-step,0],[0,step],[0,-step]]){
        const nx=x+dx,ny=y+dy,key=nx+","+ny;
        if(!seen.has(key)&&accessible(nx,ny)){seen.add(key);q.push([nx,ny]);}
      }
    }
    for(const p of [...s.checkpoints,s.goal])assert.ok(q.some(([x,y])=>Math.hypot(x-p.x,y-p.y)<CHECKPOINT_RADIUS));
  }
});
test("Spectrum: duplicate symbols cannot be counted twice in clue results",()=>{
  assert.deepEqual(evaluateGuess([0,0,1,2],[0,1,1,0]),{exact:2,misplaced:1});
  assert.deepEqual(evaluateGuess([0,0,1,1],[1,1,0,0]),{exact:0,misplaced:4});
  assert.deepEqual(evaluateGuess([0,1,2],[3,3,3]),{exact:0,misplaced:0});
});
test("Spectrum: only a complete valid arrangement can be submitted; undo works",()=>{
  let s=makeSpectrum("Standard");
  assert.equal(submitGuess(s),s);assert.equal(addSymbol(s,99),s);
  s=addSymbol(s,0);s=eraseSymbol(s);assert.deepEqual(s.guess,[]);
  for(const n of s.secret)s=addSymbol(s,n);
  assert.equal(s.guess.length,s.length);
  assert.equal(addSymbol(s,1),s);
  s=submitGuess(s);assert.equal(s.status,"solved");assert.equal(s.attempts.length,1);
  assert.equal(submitGuess(s),s);
});
test("Spectrum: incorrect attempts stop at the finite limit; variants remain solvable",()=>{
  for(const level of puzzleLevels){
    let s=makeSpectrum(level,4);
    const incorrect=s.secret.map(n=>(n+1)%s.colors);
    for(let i=0;i<s.limit;i++){
      for(const v of incorrect)s=addSymbol(s,v);
      s=submitGuess(s);
    }
    assert.equal(s.status,"ended");assert.equal(s.attempts.length,s.limit);
    assert.equal(addSymbol(s,0),s);
    let another=makeSpectrum(level,5);
    for(const v of another.secret)another=addSymbol(another,v);
    assert.equal(submitGuess(another).status,"solved");
  }
});
test("Puzzle features are independent of the central ledger and use standalone configuration",()=>{
  const g=newGame(),before=JSON.stringify(g);
  turnPipe(makeSignal("Practice"),0);
  revealCell(makeMinefield("Advanced"),0);
  stepCourse(makeCourse("Standard"),{x:1,y:0},.05);
  addSymbol(makeSpectrum("Standard"),0);
  assert.equal(JSON.stringify(g),before);
});
