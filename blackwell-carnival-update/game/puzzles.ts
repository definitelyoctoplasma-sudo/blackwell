/** Standalone, deterministic logic and physics games. No financial imports. */
export type Room=0|1|2|3;
export type Level = "Practice"|"Standard"|"Advanced";
export const puzzleLevels:Level[]=["Practice","Standard","Advanced"];
const difficulty=(level:Level)=>Math.max(0,puzzleLevels.indexOf(level));
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
const validIndex=(i:number,n:number)=>Number.isInteger(i)&&i>=0&&i<n;
const normalizeEdition=(n:number)=>Number.isSafeInteger(n)&&n>=0?n%10000:0;
export type PuzzleStatus="playing"|"solved"|"ended";

// SIGNAL: rotate connectors so a continuous path links source to receiver.
const N=1,E=2,S=4,W=8;
const masks=[N|S,E|W,N|E,E|S,S|W,W|N];
const directions=[[-1,0,N,S],[0,1,E,W],[1,0,S,N],[0,-1,W,E]] as const;
export type SignalState={size:number;level:Level;edition:number;start:number;end:number;tiles:number[];solution:number[];path:number[];moves:number;status:PuzzleStatus};
export function rotateMask(mask:number){return ((mask<<1)&15)|((mask>>3)&1);}
export function connectedSignal(s:SignalState) {
  const reachable=new Set<number>();
  if(!(s.tiles[s.start]&W))return reachable;
  const stack=[s.start];
  while(stack.length){
    const i=stack.pop()!;
    if(reachable.has(i))continue;
    reachable.add(i);
    const row=Math.floor(i/s.size),col=i%s.size;
    for(const [dr,dc,port,opposite] of directions){
      const nr=row+dr,nc=col+dc;
      if(nr<0||nc<0||nr>=s.size||nc>=s.size)continue;
      const j=nr*s.size+nc;
      if((s.tiles[i]&port)&&(s.tiles[j]&opposite)&&!reachable.has(j))stack.push(j);
    }
  }
  return reachable;
}
export function signalSolved(s:SignalState){return !!(s.tiles[s.end]&E)&&connectedSignal(s).has(s.end);}
export function makeSignal(level:Level,edition=0):SignalState {
  edition=normalizeEdition(edition);
  const size=[5,6,7][difficulty(level)];
  let row=(edition*3+1)%size;
  const start=row*size;
  const path=[start];
  // The solution proceeds column by column, with varied vertical turns.
  for(let col=0;col<size;col++){
    const wanted=(edition+col*3+Math.floor(col/2)+2)%size;
    while(row!==wanted){row+=row<wanted?1:-1;path.push(row*size+col);}
    if(col+1<size)path.push(row*size+col+1);
  }
  const end=path[path.length-1];
  const solution=Array.from({length:size*size},(_,i)=>masks[(i*5+edition*3+i%size)%masks.length]);
  const port=(a:number,b:number)=>b===a-size?N:b===a+size?S:b===a+1?E:W;
  path.forEach((i,k)=>{
    solution[i]=(k===0?W:port(i,path[k-1]))|(k===path.length-1?E:port(i,path[k+1]));
  });
  const tiles=solution.map((mask,i)=>{
    let m=mask;
    for(let r=0;r<(i*7+edition+1)%4;r++)m=rotateMask(m);
    return m;
  });
  let s:SignalState={size,level,edition,start,end,tiles,solution,path,moves:0,status:"playing"};
  if(signalSolved(s)){
    let m=tiles[start];
    while(m&W)m=rotateMask(m);
    s={...s,tiles:tiles.map((v,i)=>i===start?m:v)};
  }
  return s;
}
export function turnPipe(s:SignalState,i:number):SignalState {
  if(s.status!=="playing"||!validIndex(i,s.tiles.length))return s;
  const tiles=s.tiles.map((m,j)=>j===i?rotateMask(m):m);
  const next={...s,tiles,moves:s.moves+1};
  return signalSolved(next)?{...next,status:"solved"}:next;
}
export function pipeGlyph(mask:number):string {
  return ({3:"└",6:"┌",9:"┘",12:"┐",5:"│",10:"─"} as Record<number,string>)[mask]??"·";
}
export function pipeLabel(mask:number) {
  return [[N,"up"],[E,"right"],[S,"down"],[W,"left"]].filter(([bit])=>mask&Number(bit)).map(x=>x[1]).join(" and ");
}

// MINEFIELD: traditional clue deduction, with first-reveal protection and flags.
export type MineState={size:number;level:Level;edition:number;count:number;mines:number[]|null;revealed:number[];flags:number[];moves:number;status:PuzzleStatus;hit:number|null};
export function makeMinefield(level:Level,edition=0):MineState {
  const d=difficulty(level);
  return {size:[6,8,10][d],level,edition:normalizeEdition(edition),count:[6,10,18][d],mines:null,revealed:[],flags:[],moves:0,status:"playing",hit:null};
}
export function neighbors(size:number,i:number) {
  const r=Math.floor(i/size),c=i%size,indices:number[]=[];
  for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){
    if(!dr&&!dc)continue;
    const y=r+dr,x=c+dc;
    if(y>=0&&x>=0&&y<size&&x<size)indices.push(y*size+x);
  }
  return indices;
}
function placeMines(s:MineState,first:number) {
  const protectedSet=new Set([first,...neighbors(s.size,first)]);
  const candidates=Array.from({length:s.size*s.size},(_,i)=>i).filter(i=>!protectedSet.has(i));
  let seed=(Math.imul(s.edition+1,0x9e3779b1)+s.size*9967+first*7919)>>>0;
  for(let i=candidates.length-1;i>0;i--){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const j=seed%(i+1);
    [candidates[i],candidates[j]]=[candidates[j],candidates[i]];
  }
  return candidates.slice(0,s.count).sort((a,b)=>a-b);
}
export function adjacentMines(s:MineState,i:number) {
  const mines=new Set(s.mines??[]);
  return neighbors(s.size,i).filter(j=>mines.has(j)).length;
}
export function flagCell(s:MineState,i:number):MineState {
  if(s.status!=="playing"||!validIndex(i,s.size*s.size)||s.revealed.includes(i))return s;
  if(!s.flags.includes(i)&&s.flags.length>=s.count)return s;
  return {...s,flags:s.flags.includes(i)?s.flags.filter(j=>j!==i):[...s.flags,i],moves:s.moves+1};
}
export function revealCell(s:MineState,i:number):MineState {
  if(s.status!=="playing"||!validIndex(i,s.size*s.size)||s.flags.includes(i)||s.revealed.includes(i))return s;
  const mines=s.mines??placeMines(s,i);
  const next={...s,mines,moves:s.moves+1};
  const mineSet=new Set(mines);
  if(mineSet.has(i))return {...next,revealed:[...s.revealed,i],status:"ended",hit:i};
  const visited=new Set(s.revealed),stack=[i],flags=new Set(s.flags);
  while(stack.length){
    const j=stack.pop()!;
    if(visited.has(j)||flags.has(j)||mineSet.has(j))continue;
    visited.add(j);
    const ns=neighbors(s.size,j);
    if(!ns.some(k=>mineSet.has(k)))stack.push(...ns);
  }
  const revealed=[...visited].sort((a,b)=>a-b);
  return {...next,revealed,status:revealed.length===s.size*s.size-s.count?"solved":"playing"};
}

// PEG COURSE: steer from left to right through physical obstacles; pass checkpoints in order.
export type Vec={x:number;y:number};
export type Peg=Vec&{r:number};
export type CourseState={level:Level;edition:number;pos:Vec;velocity:Vec;pegs:Peg[];checkpoints:Vec[];checkpoint:number;goal:Vec;status:PuzzleStatus;elapsed:number};
export const COURSE_WIDTH=600,COURSE_HEIGHT=360,BALL_RADIUS=11,CHECKPOINT_RADIUS=23;
export function makeCourse(level:Level,edition=0):CourseState {
  edition=normalizeEdition(edition);
  const d=difficulty(level);
  const flip=(y:number)=>edition%2?COURSE_HEIGHT-y:y;
  const pegs:Peg[]=[
    {x:170,y:110,r:29},{x:170,y:245,r:29},{x:300,y:180,r:35},
    {x:430,y:110,r:29},{x:430,y:245,r:29},
    ...(d>=1?[{x:252,y:70,r:20},{x:350,y:290,r:23}]:[]),
    ...(d>=2?[{x:120,y:180,r:21},{x:480,y:180,r:21},{x:300,y:75,r:16},{x:300,y:285,r:16}]:[]),
  ].map(p=>({...p,y:flip(p.y)}));
  return {level,edition,pos:{x:36,y:180},velocity:{x:0,y:0},pegs,
    checkpoints:[{x:100,y:65},{x:300,y:245},{x:505,y:65}].map(p=>({...p,y:flip(p.y)})),
    checkpoint:0,goal:{x:560,y:180},status:"playing",elapsed:0};
}
function length(v:Vec){return Math.hypot(v.x,v.y);}
function dist(a:Vec,b:Vec){return Math.hypot(a.x-b.x,a.y-b.y);}
function limit(v:Vec,max:number):Vec {const l=length(v);return l>max?{x:v.x*max/l,y:v.y*max/l}:v;}
export function stepCourse(state:CourseState,input:Vec,seconds:number):CourseState {
  if(state.status!=="playing"||!Number.isFinite(seconds)||seconds<=0||!Number.isFinite(input.x)||!Number.isFinite(input.y))return state;
  // Bounded substeps avoid tunnelling through pegs. No random impulses.
  const dt=Math.min(seconds,.1),steps=Math.max(1,Math.ceil(dt/(1/120))),t=dt/steps;
  const force=limit(input,1),acc=[560,660,780][difficulty(state.level)],maxSpeed=[175,205,235][difficulty(state.level)];
  let p={...state.pos},v={...state.velocity},checkpoint=state.checkpoint,status:PuzzleStatus=state.status;
  for(let k=0;k<steps;k++){
    const friction=Math.exp(-3.4*t);
    v=limit({x:(v.x+force.x*acc*t)*friction,y:(v.y+force.y*acc*t)*friction},maxSpeed);
    p={x:p.x+v.x*t,y:p.y+v.y*t};
    // Reflect at walls and push out of overlapping circular obstacles.
    for(let pass=0;pass<3;pass++){
      for(const peg of state.pegs){
        let dx=p.x-peg.x,dy=p.y-peg.y,d=Math.hypot(dx,dy),r=BALL_RADIUS+peg.r;
        if(d>=r)continue;
        if(d<1e-8){dx=1;dy=0;d=1;}
        const nx=dx/d,ny=dy/d;
        p={x:peg.x+nx*(r+.01),y:peg.y+ny*(r+.01)};
        const incoming=v.x*nx+v.y*ny;
        if(incoming<0)v={x:v.x-1.55*incoming*nx,y:v.y-1.55*incoming*ny};
      }
      if(p.x<BALL_RADIUS||p.x>COURSE_WIDTH-BALL_RADIUS){p.x=clamp(p.x,BALL_RADIUS,COURSE_WIDTH-BALL_RADIUS);v.x=-v.x*.45;}
      if(p.y<BALL_RADIUS||p.y>COURSE_HEIGHT-BALL_RADIUS){p.y=clamp(p.y,BALL_RADIUS,COURSE_HEIGHT-BALL_RADIUS);v.y=-v.y*.45;}
    }
    if(checkpoint<state.checkpoints.length&&dist(p,state.checkpoints[checkpoint])<=CHECKPOINT_RADIUS)checkpoint++;
    if(checkpoint===state.checkpoints.length&&dist(p,state.goal)<=CHECKPOINT_RADIUS){status="solved";v={x:0,y:0};break;}
  }
  return {...state,pos:p,velocity:v,checkpoint,status,elapsed:state.elapsed+dt};
}

// SPECTRUM: deduce the secret arrangement from exact-position and misplaced clues.
export const spectrumSymbols=["●","◆","▲","■","✚","✦"] as const;
export const spectrumNames=["Rose circle","Blue diamond","Gold triangle","Violet square","Green cross","Ivory star"] as const;
export type Clue={exact:number;misplaced:number};
export type SpectrumState={level:Level;edition:number;length:number;colors:number;limit:number;secret:number[];guess:number[];attempts:{guess:number[];clue:Clue}[];status:PuzzleStatus};
export function makeSpectrum(level:Level,edition=0):SpectrumState {
  edition=normalizeEdition(edition);
  const d=difficulty(level),length=[3,4,5][d],colors=[4,5,6][d],limit=[8,10,12][d];
  // Seeded fixed puzzle variant, independent of inputs and account state.
  let seed=(Math.imul(edition+7,2654435761)+d*1234567)>>>0;
  const secret=Array.from({length},()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>12)%colors;});
  return {level,edition,length,colors,limit,secret,guess:[],attempts:[],status:"playing"};
}
export function evaluateGuess(secret:number[],guess:number[]):Clue {
  let exact=0;
  const a=new Map<number,number>(),b=new Map<number,number>();
  secret.forEach((v,i)=>{
    if(v===guess[i])exact++;
    else{a.set(v,(a.get(v)??0)+1);b.set(guess[i],(b.get(guess[i])??0)+1);}
  });
  let misplaced=0;
  for(const [v,n] of a)misplaced+=Math.min(n,b.get(v)??0);
  return {exact,misplaced};
}
export function addSymbol(s:SpectrumState,i:number):SpectrumState {
  if(s.status!=="playing"||!validIndex(i,s.colors)||s.guess.length>=s.length)return s;
  return {...s,guess:[...s.guess,i]};
}
export function eraseSymbol(s:SpectrumState):SpectrumState {
  return s.status==="playing"&&s.guess.length?{...s,guess:s.guess.slice(0,-1)}:s;
}
export function submitGuess(s:SpectrumState):SpectrumState {
  if(s.status!=="playing"||s.guess.length!==s.length||s.guess.some(i=>!validIndex(i,s.colors)))return s;
  const clue=evaluateGuess(s.secret,s.guess),attempts=[...s.attempts,{guess:[...s.guess],clue}];
  return {...s,attempts,guess:[],status:clue.exact===s.length?"solved":attempts.length>=s.limit?"ended":"playing"};
}
