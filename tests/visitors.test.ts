import { describe, expect, it } from 'vitest';
import { Sky } from '../src/game/sky';
import { VISITS, visitorPosition } from '../src/game/visitors';
import { createKnock } from '../src/game/moon';
import { LANDSCAPE_LAYOUT, PORTRAIT_LAYOUT } from '../src/game/layout';

function seeded(seed=418){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};}
const STEP=.1;
/** Run the sky and report every arrival and departure with its time. */
function watch(sky:Sky,seconds:number,each?:(t:number)=>void){
  const events:{kind:'in'|'out';id:number;t:number;slot:number}[]=[];
  let before=new Map(sky.visitors().map(v=>[v.id+':'+v.slot,v]));
  for(let t=0;t<seconds;t+=STEP){
    sky.update(STEP);
    const now=new Map(sky.visitors().map(v=>[v.id+':'+v.slot,v]));
    for(const [key,v] of now)if(before.get(key)!==v)events.push({kind:'in',id:v.id,t,slot:v.slot});
    for(const [key,v] of before)if(now.get(key)!==v)events.push({kind:'out',id:v.id,t,slot:v.slot});
    before=now;each?.(t);
  }
  return events;
}

describe('visitors come and go',()=>{
  it('keeps at most five moths, never two of one species, across an hour',()=>{
    const sky=new Sky({},seeded());
    const events=watch(sky,3600,()=>{
      expect(sky.visitors().length).toBeLessThanOrEqual(VISITS.maxVisitors);
      expect(new Set(sky.active()).size).toBe(sky.active().length);
    });
    expect(events.filter(e=>e.kind==='in').length).toBeGreaterThan(150);
  });
  it('gives each visitor its own lifetime and replaces them one at a time, after 2 to 8 seconds',()=>{
    const sky=new Sky({},seeded(7));
    expect(new Set(sky.visitors().map(v=>v.stay)).size).toBe(5);
    for(const v of sky.visitors()){expect(v.stay).toBeGreaterThanOrEqual(30);expect(v.stay).toBeLessThanOrEqual(90);}
    const events=watch(sky,900),gone=new Map<number,number>();
    for(const e of events){
      if(e.kind==='out')gone.set(e.slot,e.t);
      else {const wait=e.t-gone.get(e.slot)!;expect(wait).toBeGreaterThanOrEqual(2-STEP);expect(wait).toBeLessThanOrEqual(8+STEP);}
    }
    const arrivals=events.filter(e=>e.kind==='in').map(e=>e.t.toFixed(1));
    expect(new Set(arrivals).size).toBeGreaterThan(arrivals.length*.9);
  });
  it('keeps a targeted moth for at least the grace period, even one already leaving',()=>{
    const sky=new Sky({},seeded(3)),moth=sky.visitors()[0];
    moth.stay=1;
    for(let i=0;i<20;i++)sky.update(.1);
    expect(moth.leaving).toBe(true);
    sky.keep(moth.id);
    expect(moth.leaving).toBe(false);
    for(let i=0;i<49;i++)sky.update(.1);
    expect(sky.visitor(moth.id)).toBe(moth);
    for(let i=0;i<80;i++)sky.update(.1);
    expect(sky.visitor(moth.id)).not.toBe(moth);
  });
  it('can still be caught while it is leaving',()=>{
    const sky=new Sky({},seeded(3)),moth=sky.visitors()[0];
    moth.stay=0;sky.update(.1);
    expect(moth.leaving).toBe(true);
    expect(sky.collect(moth.id)).toBe(true);
  });
  it('flies smoothly: no jumps, stays reachable, and does not keep piling up',()=>{
    for(const layout of [PORTRAIT_LAYOUT,LANDSCAPE_LAYOUT]){
      const sky=new Sky({},seeded(11)),last=new Map<object,{x:number;y:number}>();
      let pairs=0,close=0;
      // Track the extremes and assert once: one expect per moth per frame is very slow.
      let jump=0,left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
      for(let t=0;t<600;t+=.05){
        sky.update(.05,layout);
        const moths=sky.visitors().filter(v=>v.presence===1&&!v.leaving&&v.u>=0&&v.u<=1);
        for(const v of sky.visitors()){
          const p=visitorPosition(v,layout),q=last.get(v);
          if(q)jump=Math.max(jump,Math.hypot(p.x-q.x,p.y-q.y));
          last.set(v,p);
        }
        for(const v of moths){
          const p=visitorPosition(v,layout);
          left=Math.min(left,p.x);right=Math.max(right,p.x);top=Math.min(top,p.y);bottom=Math.max(bottom,p.y);
          for(const w of moths)if(w.id>v.id){const o=visitorPosition(w,layout);pairs++;if(Math.hypot(p.x-o.x,p.y-o.y)<36)close++;}
        }
      }
      expect(jump).toBeLessThan(5);
      expect(left).toBeGreaterThan(30);expect(right).toBeLessThan(layout.width-30);
      expect(top).toBeGreaterThan(195);expect(bottom).toBeLessThan(380);
      expect(close/pairs).toBeLessThan(.04);
    }
  });
  it('appears and disappears without flight when motion is reduced',()=>{
    const sky=new Sky({},seeded(5)),moth=sky.visitors()[0];
    const at=sky.position(moth.id,undefined,true);
    for(let i=0;i<50;i++)sky.update(.1,PORTRAIT_LAYOUT,true);
    expect(sky.position(moth.id,undefined,true)).toEqual(at);
    moth.stay=0;sky.update(.1,PORTRAIT_LAYOUT,true);
    expect(sky.visitor(moth.id)).toBeUndefined();
    for(let i=0;i<90;i++)sky.update(.1,PORTRAIT_LAYOUT,true);
    for(const v of sky.visitors())expect(v.presence).toBe(1);
  });
});

describe('the secret date in a continuous sky',()=>{
  it('keeps the old rate: 3% on opening and 3% spread over five arrivals',()=>{
    expect(VISITS.duoOnLoad).toBe(.03);
    expect(1-(1-VISITS.duoPerArrival)**5).toBeCloseTo(.03,10);
    const random=seeded(99);let onLoad=0;
    for(let i=0;i<20000;i++)if(new Sky({},random).duoAvailable)onLoad++;
    expect(Math.abs(onLoad/20000-.03)).toBeLessThan(.005);
  });
  it('leaves after a while and then stays away for the cooldown',()=>{
    const sky=new Sky({},()=>0);
    expect(sky.duoAvailable).toBe(true);
    for(let t=0;t<61;t++)sky.update(1);
    expect(sky.duoAvailable).toBe(false);
    for(let t=0;t<VISITS.duoCooldown-5;t++)sky.update(1);
    expect(sky.duoAvailable).toBe(false);
  });
  it('unlocks once, persists separately and keeps regular stars untouched',()=>{
    const game=new Sky({found:[6]},()=>0);
    expect(game.collectDuo()).toBe(true);
    expect(game.collectDuo()).toBe(false);
    expect(game.snapshot()).toEqual({found:[6],duo:true});
    expect(game.duoCooldown).toBe(VISITS.duoCooldown);
    game.reset();expect(game.duoDiscovered).toBe(false);
  });
  it('lets a lone rosy maple leave to join her date',()=>{
    const sky=new Sky({},()=>.55); // not a date on opening
    const rosy=sky.visitors()[0];rosy.id=6;
    sky['inviteDuo']();
    sky.update(.1);
    expect(rosy.leaving).toBe(true);
  });
});

it('counts three knocks inside three seconds',()=>{
  const knock=createKnock();
  expect([knock(0),knock(1000),knock(2900)]).toEqual([false,false,true]);
  expect([knock(3000),knock(5000),knock(6500),knock(6600)]).toEqual([false,false,false,true]);
});
