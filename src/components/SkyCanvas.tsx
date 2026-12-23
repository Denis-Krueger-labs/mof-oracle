import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { createWorldRenderer, type Flight, type Particle } from '../game/renderer';
import { ORDER, type Sky } from '../game/sky';
import { openness, paintWindow, swing, SWING_START, windowPad } from '../game/window';
import { LANDSCAPE_QUERY, LANDSCAPE_LAYOUT, PORTRAIT_LAYOUT, constellationPoint, screenToWorld } from '../game/layout';

interface Props {
  game: Sky;
  generation: number;
  paused: boolean;
  onCatch: (id: number, already: boolean) => void;
  onDuo:()=>void;
  onFlying: (flying: boolean) => void;
}
interface Runtime { t: number; flight: Flight | null; selected: number; burst: Particle[]; pointer: boolean }
const emptyRuntime = (): Runtime => ({t:0,flight:null,selected:0,burst:[],pointer:false});

export function SkyCanvas({game,generation,paused,onCatch,onDuo,onFlying}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const runtime = useRef<Runtime>(emptyRuntime());
  const windowRef = useRef<HTMLCanvasElement>(null);
  // Lives outside the runtime so that a new sky leaves the window as it is.
  const progress = useRef(SWING_START);
  const [closed,setClosed] = useState(false);
  const closedRef = useRef(closed);
  const pausedRef = useRef(paused);
  const [unavailable, setUnavailable] = useState(false);
  const [wide,setWide] = useState(()=>matchMedia(LANDSCAPE_QUERY).matches);
  const layout=wide?LANDSCAPE_LAYOUT:PORTRAIT_LAYOUT;
  useEffect(()=>{const query=matchMedia(LANDSCAPE_QUERY);const onChange=()=>setWide(query.matches);query.addEventListener?.('change',onChange);return()=>query.removeEventListener?.('change',onChange);},[]);
  const [reduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  pausedRef.current = paused;
  closedRef.current = closed;

  useEffect(() => { runtime.current = emptyRuntime(); onFlying(false); }, [generation,onFlying]);

  function finish(state: Runtime) {
    if (!state.flight) return;
    const id=state.flight.id;
    state.flight=null;
    onFlying(false);
    const already=game.found.has(id);
    if (!game.collect(id)) return;
    state.selected=0;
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
    const state=runtime.current;if(state.flight){const p=game.position(state.flight.id,reduced?0:state.t,layout);state.flight.x=p.x;state.flight.y=p.y;}state.burst=[];
    let last=0, raf=0, painted=-1;
    function frame(now: number) {
      const dt=Math.max(0,Math.min(.05,(now-last)/1000||.016));
      last=now;
      const state=runtime.current;
      state.t+=dt;
      progress.current=swing(progress.current,closedRef.current,dt);
      const open=reduced?(closedRef.current?0:1):openness(progress.current);
      if(open!==painted&&windowRef.current){paintWindow(windowRef.current,layout,open);painted=open;}
      if (!pausedRef.current && state.flight) {
        state.flight.elapsed+=dt;
        if(state.flight.elapsed>=.42) finish(state);
      }
      for(const p of state.burst){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;}
      state.burst=state.burst.filter(p=>p.life>0);
      // The highlight box is a keyboard cursor; mouse and touch users don't need it.
      renderer.draw(game,state.t,state.flight,state.pointer?-1:state.selected,state.burst);
      raf=requestAnimationFrame(frame);
    }
    raf=requestAnimationFrame(frame);
    return ()=>cancelAnimationFrame(raf);
    // Game and callbacks are stable for the lifetime of this view.
  }, [game,reduced,layout,onCatch,onFlying]);

  function begin(id:number) {
    const state=runtime.current;
    if (paused || state.flight || !game.active().includes(id)) return;
    const p=game.position(id,reduced?0:state.t,layout);
    state.flight={id,x:p.x,y:p.y,elapsed:0};
    onFlying(true);
    if (reduced) finish(state);
  }
  function pointerUp(event: PointerEvent<HTMLCanvasElement>) {
    const canvas=event.currentTarget;
    canvas.focus({preventScroll:true});
    const point=screenToWorld(event.clientX,event.clientY,canvas.getBoundingClientRect(),layout);
    if(!point)return;
    if(!paused&&!runtime.current.flight&&game.hitDuo(point.x,point.y,reduced?0:runtime.current.t,layout)){onDuo();return;}
    const id=game.hit(point.x,point.y,reduced?0:runtime.current.t,layout);
    if(id!==null) begin(id);
  }
  function keyboard(event: KeyboardEvent<HTMLCanvasElement>) {
    const state=runtime.current;
    state.pointer=false;
    if(closed||paused||state.flight) return;
    const ids=game.active();
    if(event.key==='6'&&game.duoAvailable){event.preventDefault();onDuo();return;}
    if(/^[1-5]$/.test(event.key)){event.preventDefault();const n=Number(event.key)-1;if(ids[n])begin(ids[n]);}
    else if(['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(event.key)){
      event.preventDefault();
      if(ids.length) state.selected=(state.selected+(['ArrowRight','ArrowDown'].includes(event.key)?1:ids.length-1))%ids.length;
    } else if(event.key===' '||event.key==='Enter'){
      event.preventDefault();if(ids[state.selected])begin(ids[state.selected]);
    }
  }
  const pad=windowPad(layout),outerWidth=layout.width+pad.x*2,outerHeight=layout.height+pad.y*2;
  const percent=(part:number,whole:number)=>part/whole*100+'%';
  return <div className="sky" data-layout={layout.kind} style={{'--ratio':outerWidth/outerHeight} as CSSProperties}>
    {unavailable && <p role="status">Canvas rendering is unavailable in this browser.</p>}
    <canvas id="world" ref={ref} width={layout.width} height={layout.height} data-layout={layout.kind} tabIndex={closed?-1:0} role="application"
      style={{left:percent(pad.x,outerWidth),top:percent(pad.y,outerHeight),width:percent(layout.width,outerWidth),height:percent(layout.height,outerHeight)}}
      aria-label={"Night sky. Tap moving moths to collect their facts. Keyboard: press 1 through 5, or Space to collect the highlighted moth."+(game.duoAvailable?" Press 6 for the special visitor.":"")}
      onPointerDown={()=>{runtime.current.pointer=true;}} onPointerUp={pointerUp} onKeyDown={keyboard}
      onBlur={()=>{runtime.current.pointer=false;}}/>
    <canvas className="window" ref={windowRef} width={outerWidth} height={outerHeight} aria-hidden="true"/>
    {/* The buttons follow the casements: at the sides when open, over the sky when shut. */}
    {(['left','right'] as const).map(side=><button key={side} type="button" className="casement"
      aria-label={closed?'Open window':'Close window'} title={closed?'Open window':'Close window'}
      onClick={()=>setClosed(value=>!value)}
      style={closed
        ?{[side]:percent(pad.x,outerWidth),top:percent(pad.y,outerHeight),width:percent(layout.width/2,outerWidth),height:percent(layout.height,outerHeight)}
        :{[side]:0,top:0,width:percent(pad.x,outerWidth),height:'100%'}}/>)}
  </div>;
}
