// Original specimen-scale pixel art for Acherontia atropos.
// Markings: marbled charcoal forewings with ivory discal spots,
// golden banded hindwings, a striped abdomen and the thoracic skull.
// Reference: https://butterfly-conservation.org/news-and-blog/meet-the-deaths-head-hawk-moth
// Every opaque mark is an integer pixel (no antialiased vector edges).
type Point = readonly [number,number];
export const HACKER_WIDTH=128;
export const HACKER_HEIGHT=100;
const FRONT:Point[]=[[5,-13],[15,-21],[34,-29],[51,-33],[59,-33],[60,-29],[56,-21],[51,-12],[44,-4],[36,4],[25,10],[14,14],[7,10]];
const HIND:Point[]=[[5,3],[16,-1],[33,4],[44,12],[44,20],[39,28],[30,35],[21,37],[12,32],[6,22]];
function inside(x:number,y:number,pts:Point[]){
  let hit=false;
  for(let i=0,j=pts.length-1;i<pts.length;j=i++){
    const [a,b]=pts[i],[c,d]=pts[j];
    if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit;
  }
  return hit;
}
function hash(x:number,y:number){
  const n=Math.imul(x+109,374761393)^Math.imul(y+271,668265263);
  return ((Math.imul(n^(n>>>13),1274126177)>>>0)%1000)/1000;
}
const DARK='#24202a', EDGE='#342c35', CREAM='#e4c990', GOLD='#b98139';
export function paintHackerPortrait(canvas:HTMLCanvasElement){
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas 2D context unavailable');
  ctx.clearRect(0,0,canvas.width,canvas.height);ctx.imageSmoothingEnabled=false;
  const cx=64,cy=45;
  function px(x:number,y:number,color:string,w=1,h=1){ctx!.fillStyle=color;ctx!.fillRect(cx+x,cy+y,w,h);}
  function wing(pts:Point[],front:boolean,side:number){
    for(let y=-34;y<=38;y++)for(let x=5;x<=60;x++){
      if(!inside(x+.5,y+.5,pts))continue;
      const n=hash(x,y),m=hash(Math.floor(x/3),Math.floor(y/2));
      const edge=!inside(x+1.5,y+.5,pts)||!inside(x-.5,y+.5,pts)||!inside(x+.5,y+1.5,pts)||!inside(x+.5,y-.5,pts);
      let c:string;
      if(front){
        const band=x+.52*y+2.7*Math.sin(y*.19)+1.4*Math.sin(y*.5);
        // Jagged transverse bands, broad mottled fields and fine scale clusters.
        if(band<10)c=m<.32?'#51443e':'#625044';
        else if(band<14)c=m<.45?'#28242b':'#392f34';
        else if(band<16)c=m<.45?'#b59a79':'#927865';
        else if(band<24)c=m<.25?'#51434a':m<.6?'#796151':'#93785d';
        else if(band<29)c=m<.4?'#302937':'#443843';
        else if(band<31)c=m<.45?'#c3a78a':'#967d73';
        else if(band<39)c=m<.3?'#594747':m<.65?'#786258':'#91765f';
        else if(band<43)c=m<.38?'#302a34':'#493b40';
        else c=m<.3?'#5c4c51':'#7b695d';
        if(n<.10)c='#ab957f';else if(n>.89)c='#3b3038';
        // Fine longitudinal veins and the characteristic pale discal spot.
        if(Math.abs(y-(-.28*x-5+2*Math.sin(x*.13)))<.46&&x<50)c='#4e3c3b';
        if((x-30)**2+(y+12)**2<3.6)c=n>.3?'#f0e2c8':'#c7af8d';
        if(edge)c=(x+y)%4===0?'#ab9684':EDGE;
      }else{
        const arc=y+5*Math.sin(x*.064)-x*.18;
        if(arc>25||Math.abs(arc-13)<2.7)c=n>.12?DARK:'#4d3e36';
        else if(arc>19)c=m<.4?'#ae742e':'#cb953c';
        else c=m<.4?'#d89f3d':'#eec45d';
        if(n<.065)c='#f1d484';
        if(edge)c=EDGE;
      }
      px(side===1?x:-x-1,y,c);
    }
  }
  for(const side of [-1,1])wing(HIND,false,side);
  for(const side of [-1,1])wing(FRONT,true,side);
  // Tapered amber abdomen, dark bars and dorsal seam.
  for(let y=2;y<=46;y++){
    const width=Math.max(1,Math.floor(10*Math.sqrt(Math.max(0,1-((y-15)/33)**2))));
    for(let x=-width;x<=width;x++){
      const n=hash(x,y),stripe=(y+Math.floor(Math.abs(x)*.27))%8;
      let c=stripe<3?DARK:Math.abs(x)>width-2?'#7a502e':n<.2?'#e4b858':GOLD;
      if(Math.abs(x)<2)c=stripe<3?'#40343a':'#a5723e';
      if(n>.98)c='#f0c77a';
      px(x,y,c);
    }
  }
  // Fuzzy shoulders, visible head, dark eyes and hooked antennae.
  for(let y=-23;y<=10;y++)for(let x=-16;x<=16;x++){
    const d=(x/13.8)**2+((y+6)/16.7)**2,n=hash(x,y);
    if(d>1.10||(d>1&&n<.52))continue;
    let c=d>.80?(n>.5?'#5a4940':'#43363a'):n>.87?'#a78d72':n>.55?'#7a6050':'#54413d';
    if(Math.abs(x)>10&&n>.44)c='#957e66';
    px(x,y,c);
  }
  for(let y=-26;y<=-17;y++)for(let x=-8;x<=8;x++){
    if((x/8.5)**2+((y+21)/6)**2>1)continue;
    px(x,y,hash(x,y)>.4?'#806b56':'#55443e');
  }
  for(const side of [-1,1]){
    for(let i=0;i<17;i++){
      const x=side*Math.round(6+i*.70),y=-24-i;
      px(x,y,i%4===0?'#a58a69':'#796350');
      if(i<10)px(x+side,y,'#50413e');
    }
    px(side*6-1,-23,DARK,3,4);px(side*6,-23,'#b09a84');
  }
  // Skull marking is on the thorax (not the moth's face).
  const skull=[
    '.....ooo.....',
    '...oOOOOOo...',
    '..oOOOOOOOo..',
    '.oOOOOOOOOOo.',
    '.OOooOOOooOO.',
    '.OoddoOoddoO.',
    '.OoddoOoddoO.',
    '..OOOodOOO...',
    '..OOOOOOOOO..',
    '...oOdOdOo...',
    '...oOdOdOo...',
    '....ooooo....',
  ];
  skull.forEach((row,i)=>[...row].forEach((v,j)=>{
    if(v!=='.')px(j-6,i-9,v==='O'?CREAM:v==='o'?'#ad8d60':'#3b2d32');
  }));
}
