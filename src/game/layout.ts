export type Point = [number, number];
export interface Layout {
  kind: 'portrait' | 'landscape';
  width: number;
  height: number;
  /** Where visiting moths may roam, clear of the constellation and the secret couple. */
  flight: {left: number; right: number; top: number; bottom: number};
  constellationOffset: number;
  hitRadius: number;
}
export const POSITIONS: Point[] = [[180,91],[155,70],[123,48],[99,60],[105,94],[130,119],[153,131],[205,70],[237,48],[261,60],[255,94],[230,119],[207,131],[180,151],[117,69],[135,82],[153,94],[125,102],[146,113],[165,121],[243,69],[225,82],[207,94],[235,102],[214,113],[195,121],[180,104],[180,119],[180,133],[168,81],[192,81],[180,73],[180,164],[168,58],[158,44],[148,31],[192,58],[202,44],[212,31],[180,60]];
export const PORTRAIT_LAYOUT: Layout = {
  kind:'portrait',width:360,height:480,
  flight:{left:46,right:314,top:212,bottom:362},
  constellationOffset:0,hitRadius:36,
};
export const LANDSCAPE_LAYOUT: Layout = {
  kind:'landscape',width:900,height:480,
  flight:{left:70,right:830,top:210,bottom:362},
  constellationOffset:270,hitRadius:43,
};
export const LANDSCAPE_QUERY = '(min-width: 760px) and (min-aspect-ratio: 6/5)';
export function layoutForViewport(width:number,height:number): Layout {
  return width >= 760 && width/height >= 6/5 ? LANDSCAPE_LAYOUT : PORTRAIT_LAYOUT;
}
export function constellationPoint(index:number, layout:Layout):Point{
  const [x,y]=POSITIONS[index];return [x+layout.constellationOffset,y];
}
export function screenToWorld(clientX:number,clientY:number,r:{left:number;top:number;width:number;height:number},layout:Layout){
  const scale=Math.min(r.width/layout.width,r.height/layout.height);
  if(!Number.isFinite(scale)||scale<=0)return null;
  return {x:(clientX-r.left-(r.width-layout.width*scale)/2)/scale,
    y:(clientY-r.top-(r.height-layout.height*scale)/2)/scale};
}
