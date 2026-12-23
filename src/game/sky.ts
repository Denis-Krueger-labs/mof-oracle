import { SPECIES } from '../data/species';
import { PORTRAIT_LAYOUT, type Layout } from './layout';
export { POSITIONS, type Point } from './layout';
export type RarityName = 'Common' | 'Uncommon' | 'Rare' | 'Ultra rare' | 'Legendary';
export interface Rarity { name: RarityName; weight: number; color: string; ids: number[] }
export const ORDER = [1,5,3,6,9,7,12,8,11,13,4,10,14,2,...Array.from({ length: 26 }, (_, i) => i + 15)];
export const RARITIES: Rarity[] = [
  {name:'Common',weight:54,color:'#dacbde',ids:[1,5,11,12,16,17,25,26,34]},
  {name:'Uncommon',weight:30,color:'#93d9ba',ids:[2,6,7,13,18,19,24,29,35,36]},
  {name:'Rare',weight:12,color:'#c3a3ff',ids:[3,4,8,10,15,27,30,37,38]},
  {name:'Ultra rare',weight:3.8,color:'#f2a9df',ids:[9,14,20,21,22,23,28,31,32,39,40]},
  {name:'Legendary',weight:0.2,color:'#ffcf80',ids:[33]},
];
export function tierOf(id: number): Rarity {
  const tier = RARITIES.find(t => t.ids.includes(id));
  if (!tier) throw new RangeError('Unknown rarity for ' + id);
  return tier;
}
export const VISIT_SIZE = 5;
export const DUO_CHANCE = .03;
export interface SaveData { found: number[]; duo?: true; resets?: number }
export const SAVE_KEY = 'mof-night-sky-v03';
export function parseSave(value: unknown): SaveData {
  const source = value && typeof value === 'object' ? value as {found?: unknown; duo?: unknown; resets?: unknown} : {};
  const found = Array.isArray(source.found) ? [...new Set(source.found.filter((n): n is number => typeof n === 'number' && ORDER.includes(n)))] : [];
  const resets = source.resets;
  return {found, ...(source.duo===true?{duo:true as const}:{}), ...(typeof resets==='number' && Number.isSafeInteger(resets) && resets>0?{resets}:{})};
}
export function loadSave(): SaveData {
  try {return parseSave(JSON.parse(localStorage.getItem(SAVE_KEY) ?? '{}'));}
  catch {return {found: []};}
}
export function writeSave(save: SaveData): void {
  try {localStorage.setItem(SAVE_KEY, JSON.stringify(save));} catch {/* storage may be unavailable */}
}
export class Sky {
  found: Set<number>;
  draws: number[] = [];
  caught = new Set<number>();
  duoAvailable=false;
  duoDiscovered=false;
  resets=0;
  constructor(save: unknown = {}, private readonly random: () => number = Math.random) {
    const saved=parseSave(save);
    this.found = new Set(saved.found);this.duoDiscovered=saved.duo===true;this.resets=saved.resets??0;
    this.newSky();
  }
  newSky(): void {
    this.draws = [];
    this.caught = new Set();
    for (let i=0; i<VISIT_SIZE; i++) {
      const available = RARITIES.filter(t => t.ids.some(id => !this.draws.includes(id)));
      let roll = this.random() * available.reduce((sum,t) => sum + t.weight,0);
      const tier = available.find(t => (roll -= t.weight) < 0) ?? available[available.length - 1];
      const pool = tier.ids.filter(id=>!this.draws.includes(id));
      this.draws.push(pool[Math.min(pool.length-1, Math.floor(this.random()*pool.length))]);
    }
    // Independent bonus roll; never changes the five normal species draws.
    this.duoAvailable=this.random()<DUO_CHANCE;
  }
  duoPosition(t:number,layout:Layout=PORTRAIT_LAYOUT){
    return {x:layout.width/2+Math.sin(t*.7)*8,y:layout.height-65+Math.cos(t*.8)*4};
  }
  hitDuo(x:number,y:number,t:number,layout:Layout=PORTRAIT_LAYOUT){
    const p=this.duoPosition(t,layout);
    return this.duoAvailable && Math.abs(x-p.x)<=58 && Math.abs(y-p.y)<=30;
  }
  collectDuo():boolean{
    if(!this.duoAvailable)return false;
    this.duoAvailable=false;this.duoDiscovered=true;return true;
  }
  active(): number[] { return this.draws.filter(id=>!this.caught.has(id)); }
  position(id: number, t: number, layout:Layout=PORTRAIT_LAYOUT) {
    const [x,y] = layout.anchors[this.draws.indexOf(id)] ?? [layout.width/2,240];
    const phase = id * 1.73;
    return {x:x+Math.sin(t*.55+phase)*18+Math.cos(t*.32+phase)*5,y:y+Math.cos(t*.65+phase)*13+Math.sin(t*.38+phase)*6};
  }
  hit(x:number,y:number,t:number,layout:Layout=PORTRAIT_LAYOUT): number | null {
    return this.active().map(id=>{const p=this.position(id,t,layout);return{id,d:Math.hypot(x-p.x,y-p.y)};}).filter(v=>v.d<=layout.hitRadius).sort((a,b)=>a.d-b.d)[0]?.id??null;
  }
  collect(id: number): boolean {
    if (!this.active().includes(id)) return false;
    this.caught.add(id);this.found.add(id);return true;
  }
  finished(): boolean { return this.found.size===SPECIES.length; }
  visitFinished(): boolean { return this.caught.size===VISIT_SIZE; }
  // Another tab may have saved since this one loaded: merge its discoveries.
  // A newer reset wins over what this tab remembers, except what it just caught.
  absorb(value: unknown, fresh: SaveData = {found: []}): void {
    const saved=parseSave(value), theirs=saved.resets??0;
    if(theirs<this.resets)return;
    if(theirs>this.resets){this.resets=theirs;this.found=new Set(fresh.found);this.duoDiscovered=fresh.duo===true;}
    saved.found.forEach(id=>this.found.add(id));
    this.duoDiscovered=this.duoDiscovered||saved.duo===true;
  }
  snapshot(): SaveData {return {found:[...this.found],...(this.duoDiscovered?{duo:true as const}:{}),...(this.resets?{resets:this.resets}:{})};}
  reset(): void {this.found.clear();this.duoDiscovered=false;this.resets++;this.newSky();}
}
