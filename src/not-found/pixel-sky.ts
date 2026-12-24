// The 404 backdrop, painted on a low-resolution grid and scaled up without smoothing.
type Ctx = CanvasRenderingContext2D;
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const SKY=['#0e0a19','#150f26','#1d1634','#271c41','#33204e','#3b2450','#2f1f44','#1e152f'];
function rng(seed: number){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
const dot=(c: Ctx,x: number,y: number,w: number,h: number,color: string)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};

export interface SkyStar { x: number; y: number; phase: number; big: boolean; gold: boolean }
export function skyStars(width: number,height: number): SkyStar[]{
  const r=rng(404),count=Math.round(width*height/900);
  return Array.from({length:count},(_,i)=>({x:Math.floor(r()*width),y:Math.floor(r()*height*.82),phase:r()*6.28,big:i%13===0,gold:i%9===0}));
}

/** Everything that stands still: dithered sky, nebula, moon, ridges and pines. */
export function paintScenery(c: Ctx,width: number,height: number,view: number){
  // Ordered dithering between flat colour bands instead of a smooth gradient.
  for(let y=0;y<height;y++){
    const at=y/Math.max(1,height-1)*(SKY.length-1),band=Math.floor(at),mix=at-band;
    for(let x=0;x<width;x++)dot(c,x,y,1,1,SKY[Math.min(SKY.length-1,band+(mix*16>BAYER[(y%4)*4+x%4]?1:0))]);
  }
  const n=rng(761);
  for(let y=0;y<height*.8;y+=2)for(let x=0;x<width;x+=2){
    const middle=width*.82-y*width/height*.75+Math.sin(y*.04)*8,strength=Math.max(0,1-Math.abs(x-middle)/(width*.16));
    if(n()<strength*.3)dot(c,x,y,2,2,n()>.72?'#a276b42a':'#6d507b35');
  }
  // Crescent in discrete pixels, same shape language as the game.
  const radius=Math.max(10,Math.min(17,Math.round(width*.045))),mx=Math.round(width*.84),my=Math.round(view*.15);
  for(let y=-radius;y<=radius;y++)for(let x=-radius;x<=radius;x++){
    const bite=(x-radius*.42)**2+(y+radius*.3)**2<=(radius*.9)**2;
    if(x*x+y*y<=radius*(radius+.6)&&!bite)dot(c,mx+x,my+y,1,1,(x+y)%5===0?'#ead0bd':'#ffe6b4');
  }
  // Ridges are filled one column at a time so their edges stay stepped.
  const horizon=Math.round(Math.min(view*.28,height*.3));
  function ridge(points: number[],base: number,size: number,color: string){
    for(let x=0;x<width;x++){
      const at=x/110,i=Math.floor(at),mix=at-i;
      const level=points[i%points.length]*(1-mix)+points[(i+1)%points.length]*mix+(((x*7)%11)<3?.025:0);
      const top=Math.round(height-base-level*size);
      dot(c,x,top,1,height-top,color);
    }
  }
  ridge([.1,.75,.2,.9,.35,.6,.15,1,.4],horizon*.38,horizon*.62,'#30203c');
  ridge([.5,.1,.65,.2,.8,.3,.55,.05,.7],horizon*.2,horizon*.45,'#1e152b');
  const p=rng(725);
  for(let x=2;x<width;x+=6+Math.floor(p()*10)){
    const tall=Math.round(7+p()*Math.max(6,horizon*.34)),foot=height-Math.round(horizon*.12+p()*5);
    for(let row=0;row<tall;row++){const half=Math.floor(row/3)+(row%3);dot(c,x-half,foot-tall+row,half*2+1,1,'#171025');}
  }
  dot(c,0,height-Math.round(horizon*.13),width,Math.round(horizon*.13)+1,'#171025');
}

export function paintStars(c: Ctx,stars: SkyStar[],time: number){
  for(const s of stars){
    const light=Math.sin(time*1.25+s.phase);
    c.globalAlpha=light>.4?.95:light>-.4?.6:.3;
    const color=s.gold?'#ffdfa8':'#d9c0e4';
    dot(c,s.x,s.y,1,1,color);
    if(s.big&&light>0){dot(c,s.x-1,s.y,3,1,color);dot(c,s.x,s.y-1,1,3,color);}
  }
  c.globalAlpha=1;
}
