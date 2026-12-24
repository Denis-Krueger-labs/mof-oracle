import { expect, it } from 'vitest';
import { createCanvas } from '@napi-rs/canvas';
import { openness, paintWindow, swing, SWING_START, windowPad } from '../src/game/window';
import { LANDSCAPE_LAYOUT, PORTRAIT_LAYOUT } from '../src/game/layout';

it('covers the sky when shut and clears it, without clipping, when open',()=>{
  for(const layout of [PORTRAIT_LAYOUT,LANDSCAPE_LAYOUT]){
    const pad=windowPad(layout),width=layout.width+pad.x*2,height=layout.height+pad.y*2;
    const cv=createCanvas(width,height);
    const alpha=(open:number)=>{
      paintWindow(cv as unknown as HTMLCanvasElement,layout,open);
      const data=cv.getContext('2d').getImageData(0,0,width,height).data;
      return (x:number,y:number)=>data[(y*width+x)*4+3];
    };
    const middle=Math.floor(width/2),row=pad.y+100;
    const shut=alpha(0);
    expect(shut(middle,row)).toBe(255);
    expect(shut(middle-40,row)).toBeGreaterThan(0);
    expect(shut(middle-40,row)).toBeLessThan(255);
    const wide=alpha(1);
    for(let x=pad.x+4;x<width-pad.x-4;x++)expect(wide(x,row)).toBe(0);
    // One casement shut, the other open: they move on their own.
    paintWindow(cv as unknown as HTMLCanvasElement,layout,0,1);
    const half=cv.getContext('2d').getImageData(0,0,width,height).data;
    expect(half[(row*width+middle-40)*4+3]).toBeGreaterThan(0);
    expect(half[(row*width+middle+40)*4+3]).toBe(0);
    paintWindow(cv as unknown as HTMLCanvasElement,layout,1);
    for(let y=0;y<height;y++){expect(wide(0,y)).toBe(0);expect(wide(width-1,y)).toBe(0);}
    for(let x=0;x<width;x++){expect(wide(x,0)).toBe(0);expect(wide(x,height-1)).toBe(0);}
    expect(wide(5,row)).toBe(255);
  }
  expect(openness(SWING_START)).toBe(0);
  expect(openness(swing(SWING_START,false,10))).toBe(1);
  expect(swing(1,true,10)).toBe(0);
  expect(swing(swing(0,false,.9),true,.45)).toBeCloseTo(.25);
});
