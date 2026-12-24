import { describe, expect, it } from 'vitest';
import { createCanvas } from '@napi-rs/canvas';
import { FRAMES, paintProp, PROP_SIZE, type Prop } from '../src/game/cottage-art';

const paint=(prop:Prop)=>{
  const [width,height]=PROP_SIZE[prop],frames=FRAMES[prop]??1;
  const canvas=createCanvas(width,height*frames);
  paintProp(canvas as unknown as HTMLCanvasElement,prop);
  return Array.from({length:frames},(_,i)=>canvas.getContext('2d').getImageData(0,i*height,width,height).data as unknown as Uint8ClampedArray);
};

describe('cottage props',()=>{
  it('paints something in every frame of every prop',()=>{
    for(const prop of Object.keys(PROP_SIZE) as Prop[])for(const frame of paint(prop))
      expect(frame.some((value:number,i:number)=>i%4===3&&value>0),prop).toBe(true);
  });
  it('keeps Mori inside her frame, so nothing bleeds into the next one',()=>{
    const width=PROP_SIZE.mori[0];
    for(const frame of paint('mori'))expect(frame.slice(0,width*4).every((value:number)=>value===0)).toBe(true);
  });
  it('really moves: the animated frames differ from one another',()=>{
    for(const prop of ['steam','candle','mori'] as const){
      const frames=paint(prop);
      expect(new Set(frames.map(frame=>frame.join())).size,prop).toBe(frames.length);
    }
  });
});
