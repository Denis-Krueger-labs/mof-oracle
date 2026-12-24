import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCanvas, type Canvas } from '@napi-rs/canvas';
import { paintPortrait, createWorldRenderer } from '../src/game/renderer';
import { SPECIES } from '../src/data/species';
import { Sky } from '../src/game/sky';
import { LANDSCAPE_LAYOUT } from '../src/game/layout';

const browserCanvas = (cv: Canvas) => cv as unknown as HTMLCanvasElement;
const hash = (cv: Canvas)=>{let h=2166136261;for(const byte of cv.toBuffer('image/png') as Uint8Array)h=Math.imul(h^byte,16777619)>>>0;return h.toString(16);};

beforeEach(()=>vi.stubGlobal('document',{createElement:(tag:string)=>{
  if(tag!=='canvas')throw new Error('Unexpected element: '+tag);
  return createCanvas(1,1);
},activeElement:null}));
afterEach(()=>vi.unstubAllGlobals());

describe('actual pixel renderer',()=>{
  it('renders all 40 individually patterned moth portraits',()=>{
    const fingerprints=new Set<string>();
    for(const species of SPECIES){
      const canvas=createCanvas(96,78);
      paintPortrait(browserCanvas(canvas),species.id);
      const rgba=canvas.getContext('2d').getImageData(0,0,96,78).data;
      expect(rgba.some((v,i)=>i%4===3&&v===255)).toBe(true);
      fingerprints.add(hash(canvas));
    }
    expect(fingerprints.size).toBe(40);
  });
  it('draws the sky, animation, and updates the constellation after a catch',()=>{
    const canvas=createCanvas(360,480);
    const renderer=createWorldRenderer(browserCanvas(canvas),false);
    const game=new Sky({},()=>.999999);
    renderer.draw(game,0,null,0,[]);
    const initial=hash(canvas);
    for(let i=0;i<40;i++)game.update(.05);
    renderer.draw(game,1,null,0,[]);
    expect(hash(canvas)).not.toBe(initial);
    const pos=game.position(33);
    renderer.draw(game,1,{id:33,...pos,elapsed:.2},0,[]);
    const inFlight=hash(canvas);
    game.collect(33);
    renderer.draw(game,1,null,0,[]);
    expect(hash(canvas)).not.toBe(inFlight);
    expect(game.found.has(33)).toBe(true);
  });
});

it('renders a genuine panoramic sky and catches a moth at its desktop position',()=>{
  const canvas=createCanvas(900,480);
  const renderer=createWorldRenderer(browserCanvas(canvas),false,LANDSCAPE_LAYOUT);
  const game=new Sky({},()=>.999999);
  renderer.draw(game,1,null,0,[]);
  const initial=hash(canvas);
  const id=game.active()[0];
  const p=game.position(id,LANDSCAPE_LAYOUT);
  expect(game.hit(p.x,p.y,LANDSCAPE_LAYOUT)).toBe(id);
  expect(game.collect(id)).toBe(true);
  renderer.draw(game,1,null,0,[]);
  expect(hash(canvas)).not.toBe(initial);
  const pixels=canvas.getContext('2d').getImageData(850,40,30,30).data;
  expect(pixels.some((v,i)=>i%4!==3&&v>30)).toBe(true);
});

it('renders a detailed, deterministic secret hawkmoth with clear skull and banded wings',async()=>{
  const {paintHackerPortrait,HACKER_WIDTH,HACKER_HEIGHT}=await import('../src/game/death-portrait');
  const cv=createCanvas(HACKER_WIDTH,HACKER_HEIGHT),cv2=createCanvas(HACKER_WIDTH,HACKER_HEIGHT);
  paintHackerPortrait(browserCanvas(cv));paintHackerPortrait(browserCanvas(cv2));
  expect(hash(cv)).toBe(hash(cv2));
  const ctx=cv.getContext('2d'),colors=new Set<string>();
  const pixels=ctx.getImageData(0,0,HACKER_WIDTH,HACKER_HEIGHT).data;
  for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]===255)colors.add(Array.from(pixels.slice(i,i+3)).join(','));
  expect(colors.size).toBeGreaterThan(20);
  expect(Array.from(ctx.getImageData(64,39,1,1).data)).toEqual([228,201,144,255]);
  expect(ctx.getImageData(0,0,HACKER_WIDTH,1).data.every((v,i)=>i%4!==3||v===0)).toBe(true);
});

it('renders every specimen at the larger portrait resolution, centered and detailed',()=>{
  const fingerprints=new Set<string>();
  for(const species of SPECIES){
    const cv=createCanvas(144,116);
    paintPortrait(browserCanvas(cv),species.id);
    const pixels=cv.getContext('2d').getImageData(0,0,144,116).data;
    const colors=new Set<string>();let left=144,right=-1,top=116,bottom=-1;
    for(let y=0;y<116;y++)for(let x=0;x<144;x++){
      const i=(y*144+x)*4;
      if(pixels[i+3]!==255)continue;
      colors.add(Array.from(pixels.slice(i,i+3)).join(','));
      left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
    expect(right-left, species.name+' span').toBeGreaterThan(75);
    expect(left, species.name+' left margin').toBeGreaterThan(1);
    expect(right, species.name+' right margin').toBeLessThan(142);
    expect(Math.abs((left+right)/2-72),species.name+' centered').toBeLessThan(3);
    expect(top, species.name+' top margin').toBeGreaterThan(0);
    expect(bottom,species.name+' bottom margin').toBeLessThan(115);
    expect(colors.size,species.name+' detailed palette').toBeGreaterThan(13);
    fingerprints.add(hash(cv));
  }
  expect(fingerprints.size).toBe(40);
});

it('draws the Clymene cross pattern and pairs the bonus sprites in both layouts',async()=>{
  const {paintClymene,CLYMENE_WIDTH,CLYMENE_HEIGHT}=await import('../src/game/clymene-portrait');
  const {PORTRAIT_LAYOUT,LANDSCAPE_LAYOUT}=await import('../src/game/layout');
  const sprite=createCanvas(CLYMENE_WIDTH,CLYMENE_HEIGHT);
  paintClymene(browserCanvas(sprite));
  const ctx=sprite.getContext('2d');
  expect(ctx.getImageData(48,57,1,1).data[0]).toBeLessThan(110); // dark center
  expect(ctx.getImageData(60,47,1,1).data[0]).toBeGreaterThan(150); // pale wing
  expect(ctx.getImageData(60,66,1,1).data[0]).toBeLessThan(110); // dark crossbar
  for(const layout of [PORTRAIT_LAYOUT,LANDSCAPE_LAYOUT]){
    const cv=createCanvas(layout.width,layout.height),sky=new Sky({},()=>0);
    const renderer=createWorldRenderer(browserCanvas(cv),true,layout);
    const p=sky.duoPosition(0,layout);
    expect(sky.hitDuo(p.x-30,p.y,0,layout)).toBe(true);
    expect(sky.hitDuo(p.x+30,p.y,0,layout)).toBe(true);
    expect(sky.hitDuo(p.x,p.y-65,0,layout)).toBe(false);
    renderer.draw(sky,0,null,0,[]);const before=hash(cv);
    expect(sky.collectDuo()).toBe(true);
    renderer.draw(sky,0,null,0,[]);
    expect(hash(cv)).not.toBe(before);
  }
});

it('haloes only the visitors that are not in the journal yet',()=>{
  const around=(found:number[])=>{
    const cv=createCanvas(360,480),sky=new Sky({found},()=>0);
    createWorldRenderer(browserCanvas(cv),true).draw(sky,0,null,0,[]);
    const p=sky.position(sky.active()[0],undefined,true);
    return cv.getContext('2d').getImageData(Math.round(p.x)-32,Math.round(p.y)-6,8,12).data.reduce((sum,v,i)=>i%4===3?sum:sum+v,0);
  };
  const first=new Sky({},()=>0).active()[0];
  expect(around([])).toBeGreaterThan(around([first]));
});

it('keeps the sky free of perch numbers and rarity labels',()=>{
  const canvas=createCanvas(360,480);
  const ctx=canvas.getContext('2d');
  const written=vi.spyOn(ctx,'fillText');
  const game=new Sky({},()=>.999999);
  createWorldRenderer(browserCanvas(canvas),false).draw(game,1,null,0,[]);
  expect(written.mock.calls.map(call=>call[0])).toEqual(['· THE MOTH CONSTELLATION ·']);
});
