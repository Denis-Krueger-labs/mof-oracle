import { SPECIES, type Species, type Shape } from '../data/species';
import { type Point, type Sky, ORDER, POSITIONS, tierOf } from './sky';
import { type Layout, PORTRAIT_LAYOUT, constellationPoint } from './layout';
import { CLYMENE_WIDTH,CLYMENE_HEIGHT,paintClymene } from './clymene-portrait';
import { HACKER_WIDTH,HACKER_HEIGHT,paintHackerPortrait } from './death-portrait';

type Ctx = CanvasRenderingContext2D;
export interface Flight { id: number; x: number; y: number; elapsed: number }
export interface Particle { x: number; y: number; vx: number; vy: number; life: number }
function context2d(canvas: HTMLCanvasElement, alpha=true): Ctx {
  const ctx=canvas.getContext('2d',{alpha});
  if(!ctx) throw new Error('Canvas 2D context is unavailable');
  return ctx;
}
const palettes=SPECIES.map(s=>s.colors);
function rng(seed: number){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
function rect(ctx: Ctx,x: number,y: number,w: number,h: number,col: string){ctx.fillStyle=col;ctx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));}
function glow(ctx: Ctx,x: number,y: number,r: number,col: string,a: number){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'#00000000');ctx.globalAlpha=a;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.globalAlpha=1;}
// Visitors missing from the journal breathe slowly (about 3s); steady with reduced motion.
function beacon(ctx: Ctx,x: number,y: number,beat: number,reduced: boolean){const pulse=reduced?.6:.5+.5*Math.sin(beat);glow(ctx,x,y,32+pulse*12,'#fff1c8',.08+pulse*.4);}
function poly(ctx: Ctx,points: Point[],color: string){ctx.fillStyle=color;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();}
function star(ctx: Ctx,x: number,y: number,col: string,scale=1){rect(ctx,x,y-3*scale,scale,7*scale,col);rect(ctx,x-3*scale,y,7*scale,scale,col);rect(ctx,x-scale,y-scale,3*scale,3*scale,col);}

// Original pixel silhouettes and each species' dorsal wing pattern, reduced to game scale.
const SHAPES: Record<Shape, {f: Point[]; h: Point[]; body: Point}> = {
 noctuid:{f:[[2,-5],[6,-10],[15,-12],[21,-8],[20,-2],[16,5],[8,7],[2,4]],h:[[2,1],[9,0],[16,5],[15,11],[10,14],[4,12],[2,7]],body:[4,13]},
 hawk:{f:[[2,-6],[8,-10],[22,-14],[24,-10],[20,-2],[15,5],[7,7],[2,4]],h:[[2,2],[8,0],[15,4],[16,9],[10,13],[4,11],[2,7]],body:[4,18]},
 tiger:{f:[[2,-5],[6,-10],[15,-12],[21,-9],[21,-3],[17,5],[8,9],[2,5]],h:[[2,1],[8,0],[16,4],[17,10],[11,15],[4,13],[2,7]],body:[4,14]},
 geom:{f:[[2,-3],[7,-9],[16,-11],[22,-7],[20,0],[15,5],[7,8],[2,4]],h:[[2,1],[8,0],[17,4],[20,9],[16,14],[9,16],[3,12]],body:[2,12]},
 saturn:{f:[[2,-6],[7,-12],[16,-15],[23,-11],[24,-6],[21,1],[15,5],[7,8],[2,5]],h:[[2,1],[10,-1],[19,3],[22,9],[18,15],[11,18],[4,14],[2,8]],body:[5,16]},
 silk:{f:[[2,-5],[6,-10],[13,-11],[19,-7],[18,-1],[14,6],[8,8],[2,5]],h:[[2,1],[8,0],[14,4],[15,9],[10,13],[4,12],[2,7]],body:[6,19]},
 moon:{f:[[2,-6],[8,-13],[19,-15],[25,-10],[22,-2],[16,5],[8,8],[2,5]],h:[[2,1],[10,-1],[20,4],[22,11],[17,15],[14,25],[10,29],[10,22],[12,16],[6,16],[3,11]],body:[4,15]},
 comet:{f:[[2,-7],[8,-14],[20,-16],[26,-11],[23,-3],[17,5],[8,8],[2,5]],h:[[2,1],[10,-1],[21,4],[23,11],[18,15],[15,26],[13,35],[10,35],[10,32],[12,24],[13,15],[6,16],[3,11]],body:[4,15]},
 atlas:{f:[[2,-6],[8,-14],[19,-17],[29,-17],[30,-12],[27,-5],[21,1],[13,7],[3,8]],h:[[2,1],[10,-1],[22,4],[25,10],[20,17],[12,19],[4,15],[2,8]],body:[5,17]},
 witch:{f:[[2,-5],[10,-12],[22,-14],[30,-10],[27,-4],[29,0],[23,4],[24,8],[17,11],[3,7]],h:[[2,1],[11,-1],[24,4],[26,10],[22,14],[17,13],[14,18],[9,17],[4,12],[2,8]],body:[3,17]},
 swallow:{f:[[2,-5],[7,-12],[19,-15],[26,-9],[24,-3],[17,5],[7,8],[2,5]],h:[[2,1],[10,-1],[20,3],[23,10],[19,15],[20,20],[15,16],[13,22],[10,17],[6,16],[3,10]],body:[3,15]},
 leaf:{f:[[2,-6],[8,-10],[25,-13],[22,-5],[18,1],[18,6],[11,9],[7,7],[3,8]],h:[[2,1],[8,0],[15,5],[15,10],[10,13],[4,11],[2,7]],body:[3,16]},
 micro:{f:[[2,-3],[7,-7],[14,-7],[19,-4],[17,1],[11,6],[4,6],[2,3]],h:[[2,1],[8,0],[12,4],[12,8],[7,10],[3,7]],body:[2,13]},
 burnet:{f:[[2,-4],[8,-9],[20,-12],[24,-8],[21,-2],[14,3],[6,6],[2,4]],h:[[2,0],[9,0],[16,3],[16,8],[11,12],[4,10],[2,6]],body:[3,16]}
};
function inside(x: number,y: number,pts: Point[]){let hit=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;}
const ring=(x: number,y: number,cx: number,cy: number,r?: number)=>Math.hypot(x-cx,y-cy);
const spot=(x: number,y: number,pts: Point[],r=1.6)=>pts.some(([a,b])=>ring(x,y,a,b)<r);
function wingColor(s: Species,x: number,y: number,front: boolean,edge: boolean){
 const [dark,base,light,accent]=s.colors,k=s.pattern,hash=(Math.imul(x+41,374761393)^Math.imul(y+63,668265263))>>>0,noise=((Math.imul(hash^(hash>>>13),1274126177)>>>0)%11);
 let col=edge?dark:base,diag=y+x*.42,zag=y+Math.abs(x-12)*.55;
 const oc=(cx: number,cy: number,r: number,inner: string,outer=dark)=>{let d=ring(x,y,cx,cy);return d<r?(d<r*.35?light:d<r*.75?inner:outer):null;};
 const speck: Point[] = [[6,-4],[10,-7],[15,-7],[17,-3],[11,1],[6,4],[14,5],[12,10],[7,10],[19,0]];
 switch(k){
 case 'angle': col=front?(Math.abs(zag+2)<2||Math.abs(zag-3)<1.3?light:Math.abs(zag-.2)<2.5?dark:base):light;break;
 case 'luna': col=edge?((front&&y<-8)?accent:dark):(front&&y<-10)?accent:base;col=oc(front?13:14,front?-6:7,front?2.7:3.1,'#a4a568',accent)||col;break;
 case 'bertholdia':col=front?(x>11&&y<-3?(noise<2?dark:light):spot(x,y,[[7,1],[9,3]],1.5)?light:base):(x<7?accent:'#e9e2d6');break;
 case 'darwin':col=front?(Math.abs(diag+1)<1.4||Math.abs(diag-5)<1?dark:noise<2?light:base):(edge?dark:accent);break;
 case 'garden':col=front?(spot(x,y,[[6,-6],[13,-7],[19,-5],[10,1],[17,2],[5,4]],3.4)?dark:light):(spot(x,y,[[7,5],[12,9],[7,12]],2.3)?dark:accent);break;
 case 'rosy':col=front?((y<-8||x>17||diag>4)?accent:light):((x>13||y>11)?accent:light);if(edge)col=accent;break;
 case 'ermine':col=spot(x,y,speck,1.15)?dark:light;break;
 case 'gothic':col=front?(Math.abs(diag+1)<.9||Math.abs(diag-5)<.8||Math.abs(x-7)<.7||Math.abs(y-(x*.5-6))<.8||Math.abs(y-(x*.85-15))<.75?light:noise<3?dark:base):base;if(edge)col=dark;break;
 case 'silk':col=(front&&(Math.abs(zag-1)<.7||Math.abs(zag-5)<.7))?accent:(edge?base:light);break;
 case 'elephant':col=front?(Math.abs(diag+2)<2||diag>5||y<-10?accent:base):((x>9)?accent:dark);break;
 case 'humming':col=front?(Math.abs(diag-1)<1.1||noise<2?dark:base):(edge?dark:accent);break;
 case 'atlas':{col=(Math.abs(diag-5)<2||Math.abs(zag-5)<1.5)?light:(edge?dark:base);const w: Point[]=front?[[10,-4],[20,-8],[14,2]]:[[10,5],[18,10],[10,13]],inner: Point[]=front?[[12,-4],[18,-7],[14,0]]:[[11,7],[16,10],[11,11]];if(inside(x,y,w))col=inside(x,y,inner)?'#e5decb':dark;break;}
 case 'magpie':col=spot(x,y,speck,2)?dark:(Math.abs(diag-2)<1.8?accent:light);break;
 case 'witch':col=(Math.abs(Math.sin(diag*.7))<.22?light:noise<3?dark:base);if(front)col=oc(17,-4,3,accent)||col;break;
 case 'death':col=front?(noise<3||Math.abs(diag-2)<1.2?dark:noise===4?light:base):(edge||Math.abs(y-6)<1||Math.abs(y-10)<.8?dark:accent);break;
 case 'clothes':col=edge?base:noise===2?light:base;break;
 case 'emperor':col=front?base:accent;col=oc(front?14:13,front?-4:9,4.2,'#785b88')||col;if(Math.abs(diag-9)<1.2)col=light;break;
 case 'sunset':col=front?(Math.abs(Math.sin(diag*.8))<.55?dark:(x>15?light:base)):(y<7?'#329c95':y<11?'#e7b65f':y<15?'#e7764d':'#925aac');if(edge)col=light;break;
 case 'pepper':col=noise<4?dark:light;break;
 case 'bogong':col=front?(spot(x,y,[[9,-4],[15,-3]],2)||Math.abs(diag-3)<.8?dark:base):light;break;
 case 'eyed':col=front?(noise<3||Math.abs(diag-2)<1.6?dark:base):accent;if(!front)col=oc(11,7,5,'#527ba8')||col;break;
 case 'silvery':{col=noise<3?dark:base;if(front&&x>=9&&x<=14&&(Math.abs(y-(-4+(x-12)*.9))<.8||Math.abs(y-(-4-(x-12)*.8))<.8&&x<12||Math.abs(x-12)<.8&&y>-4&&y<1))col=light;break;}
 case 'vampire':col=front?(Math.abs(diag-1)<1.1||Math.abs(diag-6)<.9?dark:base):accent;break;
 case 'yucca':col=front?light:base;if(edge)col=base;break;
 case 'cinnabar':col=front?(Math.abs(y-(-10+x*.39))<1.6||spot(x,y,[[16,0],[12,3]],1.9)?accent:dark):accent;break;
 case 'burnet':col=front?(spot(x,y,[[7,-5],[8,-1],[12,-7],[13,-3],[17,-8],[17,-4]],1.8)?light:dark):accent;break;
 case 'polyphemus':col=front?base:base;col=oc(front?14:13,front?-5:9,front?2.8:5.8,'#73779f')||col;if(Math.abs(diag-11)<1.3)col=accent;break;
 case 'io':col=base;if(!front)col=oc(13,8,6,'#728fae')||col;if(front&&Math.abs(zag-3)<.9)col=accent;break;
 case 'oleander':col=Math.sin(x*.52+y*.32)>.25?dark:Math.sin(y*.62-x*.31)>.55?accent:noise<2?light:base;break;
 case 'spanish':col=edge?dark:((Math.abs(diag+1)<.8||Math.abs(x-9)<.6||Math.abs(y-x*.6+8)<.7)?dark:light);col=oc(front?13:14,front?-5:7,2.8,accent,dark)||col;break;
 case 'cecropia':col=(Math.abs(diag-9)<2.6?accent:Math.abs(diag-12)<1.8?light:base);col=oc(15,front?-4:8,3,light)??col;break;
 case 'leopard':{const d=Math.min(...speck.map(([a,b])=>ring(x,y,a,b)));col=d<2.3&&d>1.1?dark:d<.8?base:light;break;}
 case 'comet':col=y>20?(y>30?dark:accent):(edge?accent:base);col=oc(front?15:15,front?-5:8,4,accent,dark)||col;break;
 case 'wax':col=noise<3?dark:(x>13?light:base);break;
 case 'bella':col=front?(spot(x,y,speck,1.3)?dark:(Math.abs(Math.sin(diag*.6))<.4?light:base)):accent;break;
 case 'bean':col=Math.abs(diag-4)<1.4?light:(x>13?accent:base);break;
 case 'sloth':col=noise<4?accent:(edge?dark:base);break;
 case 'arctic':col=Math.abs(Math.sin(zag*.7))<.3?dark:(front?base:light);break;
 case 'viper':col=Math.abs(diag-3)<2?light:(edge?dark:base);if(!front&&x<10)col=accent;break;
 case 'tear':col=front?base:light;col=oc(12,front?-5:8,3,accent)??col;break;
 }
 return col;
}
function drawSpecies(ctx: Ctx,id: number,x: number,y: number,time: number,reduced: boolean,scale=1){
 const s=SPECIES[id-1],sh=SHAPES[s.shape],p=s.colors,wave=reduced?1:.86+.14*Math.cos(time*10+id*.53);const lean=Math.sin(time*.9+id)*.065;
 ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(scale,scale);
 const cell=(x: number,y: number,w: number,h: number,color: string)=>rect(ctx,x,y,w,h,color);
 const drawWing=(poly: Point[],front: boolean,side: number)=>{const maxY=Math.max(...poly.map(v=>v[1])),minY=Math.min(...poly.map(v=>v[1])),maxX=Math.max(...poly.map(v=>v[0]));
 for(let yy=minY;yy<=maxY;yy++)for(let xx=1;xx<=maxX;xx++){if(!inside(xx+.5,yy+.5,poly))continue;const edge=!inside(xx+1.5,yy+.5,poly)||!inside(xx+.5,yy+1.5,poly);cell(side*xx*wave-(side<0?1:0),yy,Math.max(1,wave+.3),1,wingColor(s,xx,yy,front,edge));}};
 for(let side of [-1,1])drawWing(sh.h,false,side);for(let side of [-1,1])drawWing(sh.f,true,side);
 const [bw,bh]=sh.body,body=s.pattern==='death'?p[3]:s.pattern==='rosy'?p[2]:s.pattern==='silk'?p[2]:s.pattern==='garden'?p[3]:s.pattern==='leopard'?p[3]:p[1];
 for(let yy=-8;yy<bh-6;yy++){const extent=Math.max(1,Math.round(bw*(1-Math.max(0,yy-5)/Math.max(4,bh-3))));cell(-extent,yy,extent*2+1,1,(s.pattern==='death'&&yy>=2&&yy%3===0)||(s.pattern==='humming'&&yy>6&&yy%3===1)?p[0]:body);if(yy%5===0)cell(-extent,yy,1,1,p[0]);}
 if(s.pattern==='death'){cell(-2,-9,5,1,p[2]);cell(-3,-8,7,5,p[2]);cell(-2,-3,5,3,p[2]);cell(-2,-7,2,2,p[0]);cell(1,-7,2,2,p[0]);cell(0,-4,1,1,p[0]);cell(-2,-2,1,2,p[0]);cell(0,-2,1,2,p[0]);cell(2,-2,1,2,p[0]);}
 else if(s.pattern==='silk'){cell(-5,-9,11,7,p[2]);cell(-4,-10,9,2,p[1]);cell(-6,-6,2,5,p[1]);cell(5,-6,2,5,p[1]);}
 else cell(-2,-9,5,3,p[1]);
 for(let side of [-1,1]){for(let a=1;a<8;a++){cell(side*(2+a*.7),-8-a,1,1,p[0]);if(['silk','saturn','moon','atlas','comet'].includes(s.shape)&&a<7){cell(side*(3+a*.7),-7-a,2,1,p[2]);cell(side*(4+a*.7),-8-a,1,1,p[1]);}}}
 cell(-2,-8,1,1,'#16111b');cell(2,-8,1,1,'#16111b');ctx.restore();
}

function makeSpriteRenderer(reduced: boolean){
const cache = new Map<string, HTMLCanvasElement>();
function moth(ctx: Ctx,id: number,x: number,y: number,time: number,scale=1){
 const phase=reduced?0:((Math.floor((time*10+id*.53)/(Math.PI/2))%4)+4)%4,key=id+':'+phase;
 if(!cache.has(key)){const cv=document.createElement('canvas');cv.width=68;cv.height=62;const p=context2d(cv);p.imageSmoothingEnabled=false;drawSpecies(p,id,34,20,(phase*Math.PI/2-id*.53)/10,reduced,1);cache.set(key,cv);}
 const sprite=cache.get(key)!;ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.imageSmoothingEnabled=false;ctx.drawImage(sprite,-34*scale,-20*scale,68*scale,62*scale);ctx.restore();
}
return moth;
}
export const PORTRAIT_WIDTH=144;
export const PORTRAIT_HEIGHT=116;

// Detailed, static collection sprites. The game's animated sprites retain their
// existing smaller raster/cached animation and hitboxes. These use the same
// species templates at a finer pixel pitch, with layered scale tones, veins,
// fringe, a shaped thorax/abdomen and family-appropriate antennae.
function portraitHash(x:number,y:number,id:number){
  const n=Math.imul(x+131,374761393)^Math.imul(y+271,668265263)^Math.imul(id,1597334677);
  return ((Math.imul(n^(n>>>13),1274126177)>>>0)%1000)/1000;
}
const toneCache=new Map<string,string>();
function tone(c:string,level:number){
  const key=c+':'+level;
  const prev=toneCache.get(key);if(prev)return prev;
  const n=parseInt(c.slice(1),16),v=[n>>16,(n>>8)&255,n&255];
  const col='#'+v.map(x=>Math.max(0,Math.min(255,Math.round(level<0?x*(1+level*.105):x+(255-x)*level*.11))).toString(16).padStart(2,'0')).join('');
  toneCache.set(key,col);return col;
}
function drawDetailedSpecimen(ctx:Ctx,id:number){
  const s=SPECIES[id-1],sh=SHAPES[s.shape],p=s.colors;
  const maxX=Math.max(...sh.f.map(v=>v[0]),...sh.h.map(v=>v[0]));
  const bottom=Math.max(...sh.h.map(v=>v[1]),sh.body[1]-3),top=Math.min(-18,...sh.f.map(v=>v[1]));
  const scale=Math.min(3.0,65/(maxX+1),102/(bottom-top+1));
  const cx=72,cy=Math.round(58-(bottom+top)*scale/2);
  const px=(x:number,y:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(cx+x,cy+y,1,1);};
  const fh=(s.shape==='saturn'||s.shape==='silk'||s.shape==='moon'||s.shape==='comet'||s.shape==='atlas');
  const patternedTexture=['angle','darwin','gothic','witch','pepper','bogong','silvery','wax','sloth','vampire','viper','arctic','tear','bean','bertholdia'];
  const soft=['rosy','silk','luna','spanish','comet','clothes','yucca'];
  const wing=(pts:Point[],front:boolean,side:number)=>{
    const xMax=Math.ceil(Math.max(...pts.map(v=>v[0]))*scale),yMin=Math.floor(Math.min(...pts.map(v=>v[1]))*scale),yMax=Math.ceil(Math.max(...pts.map(v=>v[1]))*scale);
    for(let j=yMin;j<=yMax;j++)for(let i=1;i<=xMax;i++){
      const x=(i+.5)/scale,y=(j+.5)/scale;
      if(!inside(x,y,pts))continue;
      const edge=!inside(x+1/scale,y,pts)||!inside(x-1/scale,y,pts)||!inside(x,y+1/scale,pts)||!inside(x,y-1/scale,pts);
      const n=portraitHash(i,j,id),cluster=portraitHash(Math.floor(i/3),Math.floor(j/2),id);
      let c=wingColor(s,x,y,front,edge);
      if(s.pattern==='silk'){
        // Bombyx mori: creamy scales, softly traced pale brown lines.
        c=edge?p[1]:c===p[3]?'#c9b9a7':p[2];
      }
      // Subtle shadow at the wing root and scalloped lit fringes.
      let shade=edge?-2:x<5?-1:y<-6?1:0;
      if(edge&&n>.66)shade=1;
      else if(n<.07)shade-=2;
      else if(n>.93)shade+=2;
      else if(cluster<.26)shade-=1;
      else if(cluster>.73)shade+=1;
      if(soft.includes(s.pattern))shade=Math.max(-2,Math.min(2,shade));
      // Sparse longitudinal veins, mainly visible on broad and patterned wings.
      // Keep high-contrast species spots/eyespots and band patterns intact.
      const root=front?-4:4,veins=front?[-.47,-.28,-.04,.23,.47]:[-.09,.22,.46,.74];
      if(!edge&&x>5&&x<maxX-1&&veins.some(k=>Math.abs(y-root-k*(x-3)-Math.sin(x*.17)*.6)<.15)){
        if(fh||patternedTexture.includes(s.pattern))shade-=1;
      }
      px(side===1?i:-i,j,tone(c,Math.max(-3,Math.min(3,shade))));
    }
  };
  for(const side of [-1,1])wing(sh.h,false,side);
  for(const side of [-1,1])wing(sh.f,true,side);
  // Tapered, segmented abdomen and a rounded furry thorax.
  const [bw,bh]=sh.body;
  let body=s.pattern==='rosy'||s.pattern==='silk'?p[2]:s.pattern==='garden'||s.pattern==='leopard'||s.pattern==='emperor'||s.pattern==='comet'?p[3]:p[1];
  for(let j=Math.round(1.5*scale);j<=Math.round((bh-2)*scale);j++){
    const y=j/scale,r=Math.max(.65,bw*(1-Math.max(0,y-3)/(bh+1))*.83);
    for(let i=-Math.floor(r*scale);i<=Math.floor(r*scale);i++){
      const x=i/scale,n=portraitHash(i,j,id);
      const segment=Math.floor(y*1.1)%3===0,striped=['humming','garden','magpie','leopard','cecropia','cinnabar','burnet','ermine'].includes(s.pattern);
      const col=striped&&segment?p[0]:body;
      let shade=Math.abs(x)>r*.72?-2:Math.abs(x)<.8?1:0;
      if(segment)shade--;if(n>.9)shade+=1;
      px(i,j,tone(col,Math.max(-3,Math.min(3,shade))));
    }
  }
  const thoraxWidth=(s.shape==='silk'?6.1:bw+1),thoraxLength=s.shape==='silk'?6.6:6.1;
  for(let j=Math.floor(-11*scale);j<=Math.ceil(5*scale);j++)for(let i=-Math.ceil(thoraxWidth*scale);i<=Math.ceil(thoraxWidth*scale);i++){
    const x=i/scale,y=j/scale,n=portraitHash(i,j,id);
    const d=(x/thoraxWidth)**2+((y+3.5)/thoraxLength)**2;
    if(d>1.08||(d>1&&n<.52))continue;
    let shade=d>.80?-2:n>.82?2:n>.59?1:n<.20?-1:0;
    if(y<-4&&Math.abs(x)<thoraxWidth*.65)shade++;
    px(i,j,tone(body,Math.max(-3,Math.min(3,shade))));
  }
  // Distinct head, small dark eyes, slender or feathered antennae.
  const headWidth=Math.max(2.2,bw*.68);
  for(let j=Math.round(-12*scale);j<=Math.round(-7*scale);j++)for(let i=-Math.ceil(headWidth*scale);i<=Math.ceil(headWidth*scale);i++){
    const x=i/scale,y=j/scale;
    if((x/headWidth)**2+((y+9.5)/2.8)**2<=1)px(i,j,tone(body,portraitHash(i,j,id)>.6?1:-1));
  }
  for(const side of [-1,1]){
    const len=Math.round((fh?8:9)*scale);
    for(let k=0;k<len;k++){
      const t=k/scale,y=Math.round(-10.4*scale-k*.77),x=side*Math.round((headWidth*.55+t*.60+t*t*.023)*scale);
      px(x,y,tone(p[0],1));if(k<scale*4)px(x+side,y,p[0]);
      if(fh&&k>2&&k<len-3&&k%2===0){
        const feathers=Math.max(1,Math.round(scale*((s.shape==='silk'?2.4:1.75)-Math.abs(t-4)*.24)));
        for(let l=1;l<=feathers;l++){
          px(x+side*l,y-Math.round(l*.48),tone(p[1],-1));
          px(x-side*l,y+Math.round(l*.34),tone(p[2],-1));
        }
      }
    }
    const ex=Math.round(headWidth*.7*scale)*side,ey=Math.round(-10*scale);
    px(ex,ey,'#211923');px(ex,ey+1,'#211923');px(ex-side,ey,'#53424e');
  }
}
export function paintPortrait(canvas:HTMLCanvasElement,id:number):void{
  const ctx=context2d(canvas);
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.imageSmoothingEnabled=false;
  const native=document.createElement('canvas');native.width=PORTRAIT_WIDTH;native.height=PORTRAIT_HEIGHT;
  const nctx=context2d(native);
  // Reuse the hand-authored specialist portrait for this species.
  if(SPECIES[id-1].pattern==='death'){
    const death=document.createElement('canvas');death.width=HACKER_WIDTH;death.height=HACKER_HEIGHT;
    paintHackerPortrait(death);nctx.drawImage(death,8,8);
  }else drawDetailedSpecimen(nctx,id);
  const scale=Math.min(canvas.width/PORTRAIT_WIDTH,canvas.height/PORTRAIT_HEIGHT);
  const w=Math.round(PORTRAIT_WIDTH*scale),h=Math.round(PORTRAIT_HEIGHT*scale);
  ctx.drawImage(native,Math.floor((canvas.width-w)/2),Math.floor((canvas.height-h)/2),w,h);
}

export function createWorldRenderer(canvas: HTMLCanvasElement,reduced:boolean,layout:Layout=PORTRAIT_LAYOUT){
  const c=context2d(canvas,false);
  const moth=makeSpriteRenderer(reduced);
  let clymene:HTMLCanvasElement|null=null;
  const {width,height}=layout,center=width/2,wide=layout.kind==='landscape';
const r=rng(418),stars=Array.from({length:Math.round(240*width/360)},()=>({x:Math.floor(r()*width),y:Math.floor(r()*407),v:r(),phase:r()*6.28,shade:r()}));
const background=document.createElement('canvas');background.width=width;background.height=height;const b=context2d(background);
const grad=b.createLinearGradient(0,0,0,480);grad.addColorStop(0,'#100d24');grad.addColorStop(.42,'#221b40');grad.addColorStop(.78,'#43234d');grad.addColorStop(1,'#1b102d');b.fillStyle=grad;b.fillRect(0,0,width,height);
// A gently dithered nebula, painted in two-pixel blocks.
const rn=rng(761);for(let y=0;y<385;y+=2)for(let x=0;x<width;x+=2){const nebula=(212+Math.sin(y*.013)*90-y*.44)*(width/360),d=Math.abs(x-nebula),strength=Math.max(0,1-d/(wide?126:61));if(rn()<strength*.28){b.fillStyle=rn()>.72?'#a276b42a':'#6d507b35';b.fillRect(x,y,2,2);}}
for(const s of stars){if(s.v<.83)rect(b,s.x,s.y,s.v>.76?2:1,1,s.shade>.7?'#d9b8cb':s.shade>.4?'#a18bbf':'#6f709d');}
// Crescent rendered as discrete pixels, not a smooth icon.
const mx=width-58,my=62;glow(b,mx,my,41,'#ffe0a2',.14);
for(let y=-23;y<=23;y++)for(let x=-23;x<=23;x++){if(x*x+y*y<=22*22&&(x-9)*(x-9)+(y+6)*(y+6)>20*20)rect(b,mx+x,my+y,1,1,(x+y)%5===0?'#ead0bd':'#ffe6b4');}
// Layered distant ridges and pines create a tiny horizon rather than a dashboard.
function ridge(points: Point[],color: string){poly(b,[[0,height],...points,[width,height]],color);}
ridge(wide?[[0,399],[43,383],[87,392],[133,355],[175,371],[220,394],[265,364],[310,383],[352,343],[397,366],[443,391],[482,379],[530,395],[576,359],[616,385],[663,366],[710,349],[751,377],[806,359],[855,387],[900,375]]:[[0,391],[38,374],[58,384],[97,351],[135,389],[163,375],[202,390],[238,358],[274,384],[311,365],[360,395]],'#35233f');
ridge(wide?[[0,424],[36,411],[79,423],[132,395],[190,415],[240,402],[292,423],[337,409],[385,425],[435,416],[488,402],[536,419],[588,409],[630,396],[681,419],[738,406],[785,422],[837,401],[900,416]]:[[0,424],[35,406],[76,418],[107,400],[148,421],[195,396],[230,419],[275,402],[312,417],[360,399]],'#231831');
function pine(x: number,y: number,h: number,col: string){rect(b,x-1,y-h,3,h,col);for(let k=0;k<4;k++){const yy=y-h+k*h*.21,w=3+k*h*.15;poly(b,[[x,yy-3],[x-w,yy+h*.34],[x+w,yy+h*.34]],col);}}
const rb=rng(725);for(let x=3;x<width;x+=8+Math.floor(rb()*12))pine(x,443+rb()*20,20+rb()*45,'#1a1229');
ridge(wide?[[0,458],[60,448],[122,463],[176,452],[245,467],[307,455],[374,465],[438,453],[498,464],[567,455],[634,465],[703,450],[770,462],[834,452],[900,458]]:[[0,458],[37,448],[72,463],[107,452],[161,467],[207,455],[269,465],[312,452],[360,459]],'#110d1f');
for(let i=0;i<Math.round(55*width/360);i++){const x=Math.floor(rb()*width),y=450+rb()*30;rect(b,x,y,1,1,rb()>.8?'#a07e9b':'#392741');}
const edges=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,13],[13,12],[12,11],[11,10],[10,9],[9,8],[8,7],[7,0],[0,13],[1,6],[7,12],[2,14],[14,15],[15,16],[16,18],[18,19],[19,6],[14,17],[17,18],[8,20],[20,21],[21,22],[22,24],[24,25],[25,12],[20,23],[23,24],[0,26],[26,27],[27,28],[28,13],[1,29],[29,31],[31,30],[30,7],[13,32],[31,39],[39,33],[33,34],[34,35],[39,36],[36,37],[37,38]];
function draw(sky: Sky,t: number,flight: Flight | null,selected: number,burst: Particle[]){
 c.drawImage(background,0,0);const phase=reduced?0:t;
 for(const s of stars){if(s.v>.83){const a=.35+.55*(.5+.5*Math.sin(phase*1.2+s.phase));c.globalAlpha=a;star(c,s.x,s.y,s.shade>.5?'#f5e2ce':'#c6a9e3',s.v>.975?1:.5);c.globalAlpha=1;}}
 for(const [a,d] of edges){const A=constellationPoint(a,layout),D=constellationPoint(d,layout),lit=sky.found.has(ORDER[a])&&sky.found.has(ORDER[d]);c.beginPath();c.moveTo(...A);c.lineTo(...D);c.strokeStyle=lit?'#f2cfa087':'#9d79c32d';c.lineWidth=lit?1:.6;c.stroke();}
 POSITIONS.forEach((_,i)=>{const [x,y]=constellationPoint(i,layout);const lit=sky.found.has(ORDER[i]);if(lit){glow(c,x,y,12,'#ffd991',.28);star(c,x,y,'#ffe4b2',1);rect(c,x,y,1,1,'#fff9e4');}else{rect(c,x,y,2,2,'#947ca3');}});
 c.font=(wide?'11px':'9px')+' monospace';c.textAlign='center';c.fillStyle='#b49ac7';c.fillText(sky.finished()?'✧ THE MOTH CONSTELLATION ✧':'· THE MOTH CONSTELLATION ·',center,177);
 const active=sky.active();active.forEach((id,index)=>{if(flight?.id===id)return;const p=sky.position(id,phase,layout),x=Math.round(p.x),y=Math.round(p.y),tier=tierOf(id);
 glow(c,x,y,37,tier.color,tier.name==='Legendary'?.68:tier.name==='Ultra rare'?.47:tier.name==='Rare'?.34:.17);
 if(!sky.found.has(id))beacon(c,x,y,phase*2+id,reduced);
 for(let i=0;i<3;i++){const a=phase*.8+i*2.1+id;rect(c,x+Math.cos(a)*23,y+Math.sin(a)*19,1,1,palettes[id-1][3]);}
 moth(c,id,x,y,phase,(['atlas','witch','comet'].includes(SPECIES[id-1].shape)?1.05:1.2)*(wide?1.18:1));
 if(document.activeElement===canvas&&selected===index){c.strokeStyle='#e7c7a466';c.strokeRect(x-layout.hitRadius+.5,y-layout.hitRadius+.5,layout.hitRadius*2-1,layout.hitRadius*2-1);}
 c.font=(wide?'11px':'9px')+' monospace';c.fillStyle=tier.color;c.fillText(String(index+1)+' · '+tier.name.toUpperCase(),x,y+(id===33?50:34));
 });
 if(sky.duoAvailable){
   const {x,y}=sky.duoPosition(phase,layout);
   const flutter=reduced?0:Math.sin(phase*5)*2;
   glow(c,x,y,53,'#e499b9',.23);
   if(!sky.duoDiscovered)beacon(c,x,y,phase*2,reduced);
   moth(c,6,x-33,y+flutter,phase,.89);
   if(!clymene){clymene=document.createElement('canvas');clymene.width=CLYMENE_WIDTH;clymene.height=CLYMENE_HEIGHT;paintClymene(clymene);}
   c.save();c.imageSmoothingEnabled=false;c.drawImage(clymene,Math.round(x+12),Math.round(y-23-flutter),45,49);c.restore();
   // A tiny 7x6 pixel heart, gently rising between the two visitors.
   const rows=['.##.##.','#######','#######','.#####.','..###..','...#...'];
   rows.forEach((row,j)=>[...row].forEach((v,i)=>{if(v==='#')rect(c,x-7+i*2,y-17+j*2-flutter,2,2,j<2?'#ffd4eb':'#f18ab6');}));
   c.font='10px monospace';c.textAlign='center';c.fillStyle='#ffb7d8';c.fillText('6 · SECRET VISITOR',x,y+34);
 }
 if(flight){const q=Math.min(1,flight.elapsed/.42),ease=q*q*(3-2*q);const x=flight.x+(center-flight.x)*ease,y=flight.y+(245-flight.y)*ease;glow(c,x,y,65,palettes[flight.id-1][1],.3);moth(c,flight.id,x,y,phase,1.25+ease*1.3);}
 for(const p of burst){c.globalAlpha=Math.min(1,p.life);rect(c,p.x,p.y,2,2,'#ffdfaa');}c.globalAlpha=1;
 if(sky.visitFinished()){c.font='15px Georgia';c.fillStyle='#f3d9ac';c.fillText(sky.finished()?'All lamps are friends.':'Five moths, ten little wonders.',center,278);c.font='10px monospace';c.fillStyle='#cfb4e1';c.fillText('A NEW SKY AWAITS',center,298);}
 c.strokeStyle='#ad81be4a';c.strokeRect(4.5,4.5,width-9,height-9);
}

  return {draw};
}
