// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { SkyCanvas } from '../src/components/SkyCanvas';
import { Sky } from '../src/game/sky';

vi.mock('../src/game/renderer',()=>({createWorldRenderer:()=>({draw:()=>{}})}));
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals();});

function setup(){
  const frames=new Map<number,FrameRequestCallback>();let next=0;
  vi.stubGlobal('requestAnimationFrame',(f:FrameRequestCallback)=>{frames.set(++next,f);return next;});
  vi.stubGlobal('cancelAnimationFrame',(id:number)=>{frames.delete(id);});
  const media={matches:false,addEventListener:vi.fn(),removeEventListener:vi.fn()};
  vi.stubGlobal('matchMedia',()=>media);
  HTMLCanvasElement.prototype.getContext=(()=>null) as typeof HTMLCanvasElement.prototype.getContext;
  let now=0;
  const run=(seconds:number)=>act(()=>{for(let i=0;i<seconds*20;i++){const [id,f]=[...frames][0]??[];if(!f)return;frames.delete(id!);f(now+=50);}});
  return {frames,media,run};
}
const view=(game:Sky,paused:boolean)=><SkyCanvas game={game} generation={0} paused={paused} onCatch={()=>{}} onDuo={()=>{}} onFlying={()=>{}} onMoon={()=>{}}/>;
const ages=(game:Sky)=>game.visitors().map(v=>v.age.toFixed(2)).join();

it('freezes arrivals and departures while something is being read',()=>{
  const {run}=setup(),game=new Sky({},()=>.5);
  const screen=render(view(game,false));
  run(1);const running=ages(game);
  expect(game.visitors()[0].age).toBeGreaterThan(.9);
  screen.rerender(view(game,true));
  run(200);
  expect(ages(game)).toBe(running);
});

it('runs one animation loop, stops it when hidden, and leaves nothing behind',()=>{
  const {frames,media}=setup();
  const add=vi.spyOn(document,'addEventListener'),remove=vi.spyOn(document,'removeEventListener');
  const screen=render(view(new Sky(),false));
  expect(frames.size).toBe(1);
  const hidden=vi.spyOn(document,'hidden','get').mockReturnValue(true);
  document.dispatchEvent(new Event('visibilitychange'));
  expect(frames.size).toBe(0);
  hidden.mockReturnValue(false);
  document.dispatchEvent(new Event('visibilitychange'));
  document.dispatchEvent(new Event('visibilitychange'));
  expect(frames.size).toBe(1);
  screen.unmount();
  expect(frames.size).toBe(0);
  const listener=add.mock.calls.find(c=>c[0]==='visibilitychange')![1];
  expect(remove).toHaveBeenCalledWith('visibilitychange',listener);
  expect(media.removeEventListener).toHaveBeenCalledTimes(media.addEventListener.mock.calls.length);
});

it('disconnects the room observer when the cottage goes away',async()=>{
  const {Cottage}=await import('../src/components/Cottage');
  const disconnect=vi.fn(),observe=vi.fn();
  vi.stubGlobal('ResizeObserver',class{observe=observe;disconnect=disconnect;});
  HTMLCanvasElement.prototype.getContext=(()=>null) as typeof HTMLCanvasElement.prototype.getContext;
  const screen=render(<Cottage progress="0 of 40" disabled={false} onJournal={()=>{}} onNote={()=>{}}>{null}</Cottage>);
  expect(observe).toHaveBeenCalledTimes(1);
  screen.unmount();
  expect(disconnect).toHaveBeenCalledTimes(1);
});
