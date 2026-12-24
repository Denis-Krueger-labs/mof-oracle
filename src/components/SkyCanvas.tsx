import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { createWorldRenderer, type Flight, type Particle } from '../game/renderer';
import { ORDER, tierOf, type Sky } from '../game/sky';
import { moonAt } from '../game/moon';
import { openness, paintWindow, swing, SWING_START, windowPad } from '../game/window';
import { LANDSCAPE_QUERY, LANDSCAPE_LAYOUT, PORTRAIT_LAYOUT, constellationPoint, screenToWorld } from '../game/layout';

interface Props {
  game: Sky;
  generation: number;
  paused: boolean;
  onCatch: (id: number, already: boolean) => void;
  onDuo:()=>void;
  onFlying: (flying: boolean) => void;
  onMoon: () => void;
}
interface Runtime { t: number; flight: Flight | null; selected: number; burst: Particle[]; pointer: boolean; hover: {x: number; y: number} | null }
const emptyRuntime = (): Runtime => ({t:0,flight:null,selected:0,burst:[],pointer:false,hover:null});
const SIDES = ['left','right'] as const;
type Side = typeof SIDES[number];

export function SkyCanvas({game,generation,paused,onCatch,onDuo,onFlying,onMoon}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const runtime = useRef<Runtime>(emptyRuntime());
  const windowRef = useRef<HTMLCanvasElement>(null);
  const progress = useRef({left:SWING_START,right:SWING_START});
  const [closed,setClosed] = useState({left:false,right:false});
  const closedRef = useRef(closed);
  const pausedRef = useRef(paused);
  const [unavailable, setUnavailable] = useState(false);
  const [spoken,setSpoken] = useState('');
  const [wide,setWide] = useState(()=>matchMedia(LANDSCAPE_QUERY).matches);
  const layout=wide?LANDSCAPE_LAYOUT:PORTRAIT_LAYOUT;
  useEffect(()=>{const query=matchMedia(LANDSCAPE_QUERY);const onChange=()=>setWide(query.matches);query.addEventListener?.('change',onChange);return()=>query.removeEventListener?.('change',onChange);},[]);
  const [reduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  pausedRef.current = paused;
  closedRef.current = closed;

  useEffect(() => { runtime.current = emptyRuntime(); onFlying(false); }, [generation,onFlying]);

  /** Nothing can be caught through a shut casement. */
  const behindGlass=(x:number)=>closedRef.current[x<layout.width/2?'left':'right'];

  function finish(state: Runtime) {
    if (!state.flight) return;
    const id=state.flight.id;
    state.flight=null;
    onFlying(false);
    const already=game.found.has(id);
    if (!game.collect(id)) return;
    const [x,y]=constellationPoint(ORDER.indexOf(id),layout);
    if (!reduced) for(let i=0;i<18;i++){
      const a=i/18*Math.PI*2;
      state.burst.push({x,y,vx:Math.cos(a)*32,vy:Math.sin(a)*32,life:1.1});
    }
    onCatch(id,already);
  }

  useEffect(() => {
    const canvas=ref.current;
    if (!canvas) return;
    let renderer: ReturnType<typeof createWorldRenderer>;
    try {renderer=createWorldRenderer(canvas,reduced,layout);}
    catch {setUnavailable(true); return;}
    runtime.current.burst=[];
    let last=0, raf=0, painted='', couple=false;
    function frame(now: number) {
      const dt=Math.max(0,Math.min(.05,(now-last)/1000||.016));
      last=now;
      const state=runtime.current;
      state.t+=dt;
      const at=progress.current, shut=closedRef.current;
      for(const side of SIDES)at[side]=swing(at[side],shut[side],dt);
      const left=reduced?(shut.left?0:1):openness(at.left), right=reduced?(shut.right?0:1):openness(at.right);
      if(painted!==left+':'+right&&windowRef.current){paintWindow(windowRef.current,layout,left,right);painted=left+':'+right;}
      if (!pausedRef.current) {
        // Whatever is pointed at or selected stays a while longer.
        if(state.hover){
          const id=game.hit(state.hover.x,state.hover.y,layout,reduced);
          if(id!==null)game.keep(id);
          if(game.hitDuo(state.hover.x,state.hover.y,reduced?0:state.t,layout))game.keepDuo();
        }
        if(!state.pointer&&document.activeElement===canvas){
          const chosen=game.perches[state.selected]?.visitor;
          if(chosen)game.keep(chosen.id);
        }
        if(state.flight)game.keep(state.flight.id);
        game.update(dt,layout,reduced);
        if(state.flight){
          state.flight.elapsed+=dt;
          if(state.flight.elapsed>=.42) finish(state);
        }
      }
      if(game.duoAvailable!==couple){couple=game.duoAvailable;if(couple)setSpoken('Two special visitors are at the window. Press 6 in the night sky to meet them.');}
      for(const p of state.burst){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;}
      state.burst=state.burst.filter(p=>p.life>0);
      // The highlight box is a keyboard cursor; mouse and touch users don't need it.
      renderer.draw(game,state.t,state.flight,state.pointer?-1:state.selected,state.burst);
      raf=requestAnimationFrame(frame);
    }
    // Hidden page: stop the loop entirely, and pick up without a time jump.
    function visibility(){
      cancelAnimationFrame(raf);raf=0;last=0;
      if(!document.hidden)raf=requestAnimationFrame(frame);
    }
    document.addEventListener('visibilitychange',visibility);
    visibility();
    return ()=>{cancelAnimationFrame(raf);document.removeEventListener('visibilitychange',visibility);};
    // Game and callbacks are stable for the lifetime of this view.
  }, [game,reduced,layout,onCatch,onFlying]);

  function begin(id:number) {
    const state=runtime.current;
    if (paused || state.flight || !game.visitor(id)) return;
    const p=game.position(id,layout,reduced);
    if(behindGlass(p.x))return;
    game.keep(id);
    state.flight={id,x:p.x,y:p.y,elapsed:0};
    onFlying(true);
    if (reduced) finish(state);
  }
  function worldPoint(event: PointerEvent<HTMLCanvasElement>) {
    return screenToWorld(event.clientX,event.clientY,event.currentTarget.getBoundingClientRect(),layout);
  }
  function pointerUp(event: PointerEvent<HTMLCanvasElement>) {
    event.currentTarget.focus({preventScroll:true});
    const point=worldPoint(event);
    if(event.pointerType!=='mouse')runtime.current.hover=null;
    if(!point||behindGlass(point.x))return;
    if(!paused&&!runtime.current.flight&&game.hitDuo(point.x,point.y,reduced?0:runtime.current.t,layout)){onDuo();return;}
    const id=game.hit(point.x,point.y,layout,reduced);
    if(id!==null) begin(id);
  }
  function keyboard(event: KeyboardEvent<HTMLCanvasElement>) {
    const state=runtime.current;
    state.pointer=false;
    if(paused||state.flight) return;
    if(event.key==='6'&&game.duoAvailable){
      event.preventDefault();
      if(!behindGlass(layout.width/2-1)&&!behindGlass(layout.width/2))onDuo();
      return;
    }
    if(/^[1-5]$/.test(event.key)){event.preventDefault();const moth=game.perches[Number(event.key)-1]?.visitor;if(moth)begin(moth.id);}
    else if(['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(event.key)){
      event.preventDefault();
      const step=['ArrowRight','ArrowDown'].includes(event.key)?1:-1,count=game.perches.length;
      for(let i=1;i<=count;i++){
        const slot=(state.selected+step*i+count*count)%count,moth=game.perches[slot]?.visitor;
        if(!moth)continue;
        state.selected=slot;
        setSpoken(`Visitor ${slot+1}: ${tierOf(moth.id).name}${game.found.has(moth.id)?', already in your journal':', not yet in your journal'}`);
        break;
      }
    } else if(event.key===' '||event.key==='Enter'){
      event.preventDefault();const moth=game.perches[state.selected]?.visitor;if(moth)begin(moth.id);
    }
  }
  const pad=windowPad(layout),outerWidth=layout.width+pad.x*2,outerHeight=layout.height+pad.y*2;
  const across=(x:number)=>x/outerWidth*100+'%',down=(y:number)=>y/outerHeight*100+'%';
  const moon=moonAt(layout.width);
  return <div className="sky" data-layout={layout.kind} style={{'--ratio':outerWidth/outerHeight} as CSSProperties}>
    {unavailable && <p role="status">Canvas rendering is unavailable in this browser.</p>}
    <canvas id="world" ref={ref} width={layout.width} height={layout.height} data-layout={layout.kind} tabIndex={closed.left&&closed.right?-1:0} role="application"
      style={{left:across(pad.x),top:down(pad.y),width:across(layout.width),height:down(layout.height)}}
      aria-label="Night sky outside the window. Tap a moth to greet it. Keyboard: press 1 through 5, or choose with the arrow keys and press Space. Press 6 when two special visitors are there."
      onPointerDown={e=>{runtime.current.pointer=true;runtime.current.hover=worldPoint(e);}}
      onPointerMove={e=>{
        const point=worldPoint(e);runtime.current.hover=point;
        const over=point&&!behindGlass(point.x)&&(game.hit(point.x,point.y,layout,reduced)!==null||game.hitDuo(point.x,point.y,reduced?0:runtime.current.t,layout));
        e.currentTarget.style.cursor=over?'pointer':'default';
      }}
      onPointerLeave={()=>{runtime.current.hover=null;}}
      onPointerUp={pointerUp} onKeyDown={keyboard}
      onBlur={()=>{runtime.current.pointer=false;}}/>
    <canvas className="window" ref={windowRef} width={outerWidth} height={outerHeight} aria-hidden="true"/>
    {/* Each button follows its casement: at the side when open, over its half of the sky when shut. */}
    {SIDES.map((side:Side)=>{
      const label=(closed[side]?'Open the ':'Close the ')+side+' window pane';
      return <button key={side} type="button" className="casement" aria-label={label} title={label}
        onClick={()=>setClosed(value=>({...value,[side]:!value[side]}))}
        style={closed[side]
          ?{[side]:across(pad.x),top:down(pad.y),width:across(layout.width/2),height:down(layout.height)}
          :{[side]:0,top:0,width:across(pad.x),height:'100%'}}/>;
    })}
    {!closed.right&&<button type="button" className="moon" aria-label="The moon" aria-describedby="moon-secret" onClick={onMoon}
      style={{left:across(pad.x+moon.x-moon.size/2),top:down(pad.y+moon.y-moon.size/2),width:across(moon.size),height:down(moon.size)}}/>}
    <span id="moon-secret" className="sr">Knock three times to ask the moon to forget your collection. It will ask you to confirm.</span>
    <span className="sr" aria-live="polite">{spoken}</span>
  </div>;
}
