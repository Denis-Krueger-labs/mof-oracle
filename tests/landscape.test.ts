import { describe, expect, it } from 'vitest';
import { Sky } from '../src/game/sky';
import { PORTRAIT_LAYOUT, LANDSCAPE_LAYOUT, constellationPoint, screenToWorld, layoutForViewport } from '../src/game/layout';

describe('responsive night sky',()=>{
  it('selects a true landscape scene for desktop, but preserves phones and portrait tablets',()=>{
    expect(layoutForViewport(390,844).width).toBe(360);
    expect(layoutForViewport(768,1024).width).toBe(360);
    expect(layoutForViewport(1440,900).width).toBe(900);
    expect(layoutForViewport(3440,1440).width).toBe(900);
  });
  it('spreads moths across the width, with accurate pointer hitboxes at both sizes',()=>{
    const sky=new Sky({},()=>0);
    for(const layout of [PORTRAIT_LAYOUT,LANDSCAPE_LAYOUT]){
      for(const id of sky.active()){
        const p=sky.position(id,4,layout);
        expect(p.x).toBeGreaterThan(30);expect(p.x).toBeLessThan(layout.width-30);
        expect(sky.hit(p.x,p.y,4,layout)).toBe(id);
      }
    }
    const xs=sky.active().map(id=>sky.position(id,4,LANDSCAPE_LAYOUT).x);
    expect(Math.max(...xs)-Math.min(...xs)).toBeGreaterThan(620);
  });
  it('preserves the shape of the constellation when centered in the panorama',()=>{
    expect(constellationPoint(0,PORTRAIT_LAYOUT)).toEqual([180,91]);
    expect(constellationPoint(0,LANDSCAPE_LAYOUT)).toEqual([450,91]);
    expect(constellationPoint(2,LANDSCAPE_LAYOUT)[0]-constellationPoint(0,LANDSCAPE_LAYOUT)[0]).toBe(-57);
  });
  it('maps CSS-scaled and letterboxed pointer coordinates to the same logical positions',()=>{
    expect(screenToWorld(600,320,{left:0,top:0,width:1200,height:640},LANDSCAPE_LAYOUT)).toEqual({x:450,y:240});
    expect(screenToWorld(180,240,{left:0,top:0,width:360,height:480},PORTRAIT_LAYOUT)).toEqual({x:180,y:240});
    expect(screenToWorld(360,240,{left:0,top:0,width:720,height:480},PORTRAIT_LAYOUT)).toEqual({x:180,y:240});
  });
});
