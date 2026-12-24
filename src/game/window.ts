import { type Layout } from './layout';

// A pixel-art casement window on the same pixel grid as the sky. Each casement is half
// the opening wide, so shut they cover the sky exactly, and they swing into the room.
export function windowPad(layout: Layout){return {x:layout.kind==='landscape'?52:34,y:24};}
export const SWING_SECONDS=1.8;
// Below zero is the short wait before the window first opens.
export const SWING_START=-.25;
/** Moves the casements towards open or shut; reversing midway carries on from where they are. */
export function swing(progress: number,closed: boolean,seconds: number){const step=seconds/SWING_SECONDS;return closed?Math.max(0,progress-step):Math.min(1,progress+step);}
export function openness(progress: number){const q=Math.min(1,Math.max(0,progress));return q*q*(3-2*q);}

type RGBA=readonly [number,number,number,number];
const OUTLINE: RGBA=[36,21,31,255],DARK: RGBA=[84,53,58,255],WOOD: RGBA=[118,80,63,255],LIGHT: RGBA=[154,106,79,255],SHINE: RGBA=[195,147,111,255],BRASS: RGBA=[255,218,153,255];
const hash=(x: number,y: number)=>((Math.imul(x+131,374761393)^Math.imul(y+271,668265263))>>>0)%17;
const grain=(along: number,across: number): RGBA=>{const n=hash(across,Math.floor(along/5));return n<2?DARK:n>14?LIGHT:WOOD;};

function blend(data: Uint8ClampedArray,width: number,x: number,y: number,[r,g,b,a]: RGBA){
  const i=(y*width+x)*4;
  if(x<0||x>=width||i<0||i>=data.length)return;
  const s=a/255,d=data[i+3]/255,out=s+d*(1-s);
  if(!out)return;
  data[i]=(r*s+data[i]*d*(1-s))/out;data[i+1]=(g*s+data[i+1]*d*(1-s))/out;data[i+2]=(b*s+data[i+2]*d*(1-s))/out;data[i+3]=out*255;
}

// u runs from the hinge to the free edge, v from top to bottom.
function paneColor(u: number,v: number,w: number,h: number,handle: boolean): RGBA{
  const rail=9;
  if(u<1||u>=w-1||v<1||v>=h-1)return OUTLINE;
  if(handle&&u>=w-7&&u<w-3&&Math.abs(v-h/2)<13)return v<h/2-10||u>=w-4?SHINE:BRASS;
  if(u<rail||u>=w-rail)return u===2||u===w-rail+1?SHINE:u===rail-1||u===w-rail?OUTLINE:grain(v,u);
  if(v<rail||v>=h-rail)return v===2||v===h-rail+1?SHINE:v===rail-1||v===h-rail?OUTLINE:grain(u,v);
  for(const bar of [Math.round(h/3),Math.round(h*2/3)]){const d=v-bar;if(Math.abs(d)<=2)return d===-2?SHINE:d===2?OUTLINE:grain(u,d+40);}
  const band=(u+Math.floor(v*.6))%157;
  if(band>34&&band<50)return [223,230,255,(u+v)%2?46:26];
  if(band>58&&band<63)return [223,230,255,30];
  return [120,105,200,22];
}

function paintFrame(data: Uint8ClampedArray,width: number,layout: Layout){
  const {x:px,y:py}=windowPad(layout),W=layout.width,H=layout.height,f=11;
  for(let y=py-f;y<py+H+f;y++)for(let x=px-f;x<px+W+f;x++){
    const dx=Math.max(px-x,x-(px+W-1)),dy=Math.max(py-y,y-(py+H-1)),d=Math.max(dx,dy);
    if(d<=0){const edge=Math.min(x-px,px+W-1-x,y-py,py+H-1-y);if(edge<3)blend(data,width,x,y,[12,6,18,150-edge*45]);continue;}
    const side=dx>dy;
    blend(data,width,x,y,d===1||d===f?OUTLINE:d===2?DARK:d===f-1?(x<px||y<py?SHINE:DARK):grain(side?y:x,d));
  }
  // The sill sticks out a little further than the frame.
  const top=py+H+f-3,over=f+8;
  for(let y=top;y<top+12;y++)for(let x=px-over;x<px+W+over;x++){
    const row=y-top,end=x===px-over||x===px+W+over-1;
    blend(data,width,x,y,end||row===0||row===11?OUTLINE:row===1?SHINE:row<5?LIGHT:row===5?OUTLINE:row<9?grain(x,row):DARK);
  }
}

const frames=new Map<Layout['kind'],Uint8ClampedArray>();
/** For each casement, 0 is shut and 1 is fully open. They move independently. */
export function paintWindow(canvas: HTMLCanvasElement,layout: Layout,left: number,right: number=left){
  const ctx=canvas.getContext('2d');if(!ctx)return;
  const {x:px,y:py}=windowPad(layout),W=layout.width,H=layout.height;
  const width=W+px*2,height=H+py*2,w=W/2,eye=w*13,cx=px+w,cy=py+H/2;
  const image=ctx.createImageData(width,height),data=image.data;
  let frame=frames.get(layout.kind);
  if(!frame){frame=new Uint8ClampedArray(data.length);paintFrame(frame,width,layout);frames.set(layout.kind,frame);}
  data.set(frame);
  // Swing just far enough past square-on that the casement ends inside the margin.
  const project=(a: number)=>(-w+w*Math.cos(a))*eye/(eye-w*Math.sin(a));
  let low=Math.PI/2,high=Math.PI*.6;
  for(let i=0;i<24;i++){const mid=(low+high)/2;if(project(mid)<-(w+px-3))high=mid;else low=mid;}
  for(const mirrored of [false,true]){
    const open=mirrored?right:left,angle=low*open,C=Math.cos(angle),S=Math.sin(angle);
    const free=cx+project(angle),hinge=px;
    const from=Math.floor(Math.min(free,hinge)),to=Math.ceil(Math.max(free,hinge));
    const put=(x: number,y: number,c: RGBA)=>blend(data,width,mirrored?width-1-x:x,y,c);
    for(let x=from;x<to;x++){
      const q=x+.5-cx,u=eye*(q+w)/(C*eye+q*S);
      if(!(u>=0&&u<w))continue;
      const scale=eye/(eye-u*S),first=Math.floor(cy-H/2*scale),last=Math.ceil(cy+H/2*scale);
      for(let y=first;y<last;y++){
        const v=Math.floor((y+.5-cy)/scale+H/2);
        if(v>=0&&v<H)put(x,y,paneColor(Math.floor(u),v,w,H,mirrored));
      }
    }
    // The casement's thickness, so it never vanishes when seen edge-on.
    if(open>0){
      const scale=eye/(eye-w*S),first=Math.floor(cy-H/2*scale),last=Math.ceil(cy+H/2*scale),x=Math.round(free);
      for(let y=first;y<last;y++){const end=y===first||y===last-1;put(x-1,y,OUTLINE);put(x,y,end?OUTLINE:LIGHT);put(x+1,y,end?OUTLINE:DARK);put(x+2,y,OUTLINE);}
    }
  }
  ctx.putImageData(image,0,0);
}
