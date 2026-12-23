// Original portrait of Haploa clymene in its characteristic resting posture.
// Cream forewings with a dark central cross, dark margins, and golden collar.
// Species reference: https://mothphotographersgroup.msstate.edu/species.php?hodges=8107
export const CLYMENE_WIDTH=96;
export const CLYMENE_HEIGHT=104;
type Point=readonly [number,number];
const wing:Point[]=[[0,21],[8,23],[16,34],[26,52],[36,74],[39,86],[37,93],[31,96],[19,96],[10,91],[4,87],[0,85]];
function inside(x:number,y:number){let hit=false;for(let i=0,j=wing.length-1;i<wing.length;j=i++){const [a,b]=wing[i],[c,d]=wing[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit;}return hit;}
function noise(x:number,y:number){return ((Math.imul(Math.imul(x+99,374761393)^Math.imul(y+271,668265263),1274126177)>>>0)%1000)/1000;}
export function paintClymene(canvas:HTMLCanvasElement){
 const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas 2D context unavailable');
 ctx.clearRect(0,0,canvas.width,canvas.height);ctx.imageSmoothingEnabled=false;
 const pixel=(x:number,y:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(48+x,y,1,1);};
 for(const side of [-1,1])for(let y=21;y<=96;y++)for(let x=0;x<=39;x++){
   if(!inside(x+.5,y+.5))continue;
   const n=noise(x,y);
   const outer=!inside(x+3.5,y+.5)||!inside(x+1.5,y+2.5);
   const fringe=y>84&&y>89-Math.abs(x-15)*.27+Math.sin(x*.67)*2.1;
   const spine=x<5.5+Math.max(0,y-35)*.045;
   const cross=x<19.5+Math.sin(y*.34)*1.3&&y>=61+Math.sin(x*.41)*2&&y<=72+Math.sin(x*.24)*2;
   let c=spine||cross||outer||fringe?(n<.22?'#44373b':n>.91?'#67504a':'#2c252c'):(n<.06?'#a69882':n<.26?'#cfc2a7':n>.87?'#f4e9d1':'#e5d7b9');
   if(x>9&&Math.abs(x-(y-24)*.39)<.6&&!spine&&!cross&&!outer&&!fringe)c='#c0b59b';
   pixel(side===1?x:-x-1,y,c);
 }
 // Golden collar, cream shoulder fluff, dark eyes and slender antennae.
 for(let y=13;y<=29;y++)for(let x=-7;x<=7;x++){
   const d=(x/7.8)**2+((y-20)/9)**2;if(d>1.10)continue;
   const n=noise(x,y);
   pixel(x,y,y<21?(n>.3?'#dca44b':'#9e7139'):(Math.abs(x)<3?'#33292c':n>.5?'#eddfc5':'#c7ba9c'));
 }
 for(const side of [-1,1]){
   for(let y=15;y<=18;y++)for(let x=3;x<=5;x++)pixel(side*x,y,'#2c222a');
   for(let i=0;i<13;i++)pixel(side*Math.round(3+i*.95),14-i,'#9b7955');
 }
}
