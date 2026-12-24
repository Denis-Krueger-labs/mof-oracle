import { SPECIES } from '../data/species';
import { PORTRAIT_LAYOUT, type Layout } from './layout';
import { VISITS, between, createVisitor, flyVisitor, keepVisitor, visitorPosition, type Random, type Visitor } from './visitors';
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
/** Weighted tier first, then an equal pick inside it. Species in `exclude` are already outside. */
export function pickSpecies(random: Random, exclude: ReadonlySet<number> = new Set()): number {
  const available = RARITIES.filter(t => t.ids.some(id => !exclude.has(id)));
  let roll = random() * available.reduce((sum,t) => sum + t.weight,0);
  const tier = available.find(t => (roll -= t.weight) < 0) ?? available[available.length - 1];
  const pool = tier.ids.filter(id=>!exclude.has(id));
  return pool[Math.min(pool.length-1, Math.floor(random()*pool.length))];
}
const ROSY_MAPLE = 6;
interface Perch { visitor: Visitor | null; wait: number }
export class Sky {
  found: Set<number>;
  perches: Perch[] = [];
  duo: {age: number; stay: number} | null = null;
  duoCooldown = 0;
  duoDiscovered=false;
  resets=0;
  constructor(save: unknown = {}, private readonly random: Random = Math.random) {
    const saved=parseSave(save);
    this.found = new Set(saved.found);this.duoDiscovered=saved.duo===true;this.resets=saved.resets??0;
    this.gather();
  }
  /** A full window to begin with, each moth on its own clock. */
  gather(): void {
    this.perches = [];
    for (let slot=0; slot<VISITS.maxVisitors; slot++) {
      const id = pickSpecies(this.random, new Set(this.active()));
      this.perches.push({visitor: createVisitor(this.random,id,slot,this.visitors(),'present'), wait: 0});
    }
    this.duo=null;this.duoCooldown=0;
    if(this.random()<VISITS.duoOnLoad)this.inviteDuo();
  }
  private inviteDuo(): void {
    this.duo={age:0,stay:between(this.random,VISITS.duoStay)};
    // A lone rosy maple slips off to join her date.
    const alone=this.visitors().find(v=>v.id===ROSY_MAPLE);
    if(alone)alone.stay=alone.age;
  }
  visitors(): Visitor[] { return this.perches.flatMap(p=>p.visitor?[p.visitor]:[]); }
  visitor(id: number): Visitor | undefined { return this.visitors().find(v=>v.id===id); }
  /** `still` is reduced motion: arrivals and departures happen without flight. */
  update(dt: number, layout: Layout = PORTRAIT_LAYOUT, still = false): void {
    const present=this.visitors();
    for (const perch of this.perches) {
      if (perch.visitor) {
        if (!flyVisitor(perch.visitor,present,dt,this.random,layout,still)) {
          perch.visitor=null;perch.wait=between(this.random,VISITS.replacementDelay);
        }
        continue;
      }
      perch.wait-=dt;
      if (perch.wait>0) continue;
      const exclude=new Set(this.active());if(this.duo)exclude.add(ROSY_MAPLE);
      const slot=this.perches.indexOf(perch);
      perch.visitor=createVisitor(this.random,pickSpecies(this.random,exclude),slot,this.visitors(),'arriving');
      if(still)flyVisitor(perch.visitor,present,0,this.random,layout,true);
      if(!this.duo&&this.duoCooldown<=0&&this.random()<VISITS.duoPerArrival)this.inviteDuo();
    }
    if(this.duo){this.duo.age+=dt;if(this.duo.age>=this.duo.stay)this.dismissDuo();}
    else this.duoCooldown=Math.max(0,this.duoCooldown-dt);
  }
  private dismissDuo(): void {this.duo=null;this.duoCooldown=VISITS.duoCooldown;}
  get duoAvailable(): boolean { return this.duo!==null; }
  duoPosition(t:number,layout:Layout=PORTRAIT_LAYOUT){
    return {x:layout.width/2+Math.sin(t*.7)*8,y:layout.height-65+Math.cos(t*.8)*4};
  }
  hitDuo(x:number,y:number,t:number,layout:Layout=PORTRAIT_LAYOUT){
    const p=this.duoPosition(t,layout);
    return this.duoAvailable && Math.abs(x-p.x)<=58 && Math.abs(y-p.y)<=30;
  }
  keepDuo(): void { if(this.duo)this.duo.stay=Math.max(this.duo.stay,this.duo.age+VISITS.targetGrace); }
  collectDuo():boolean{
    if(!this.duoAvailable)return false;
    this.duoDiscovered=true;this.dismissDuo();return true;
  }
  /** Species outside right now, in perch order. */
  active(): number[] { return this.visitors().map(v=>v.id); }
  keep(id: number): void { const moth=this.visitor(id);if(moth)keepVisitor(moth); }
  position(id: number, layout:Layout=PORTRAIT_LAYOUT, still=false) {
    const moth=this.visitor(id);
    return moth?visitorPosition(moth,layout,still):{x:layout.width/2,y:240};
  }
  hit(x:number,y:number,layout:Layout=PORTRAIT_LAYOUT,still=false): number | null {
    return this.visitors().filter(v=>v.presence>.35).map(v=>{const p=visitorPosition(v,layout,still);return{id:v.id,d:Math.hypot(x-p.x,y-p.y)/(1+v.near*.3)};}).filter(v=>v.d<=layout.hitRadius).sort((a,b)=>a.d-b.d)[0]?.id??null;
  }
  collect(id: number): boolean {
    const perch=this.perches.find(p=>p.visitor?.id===id);
    if (!perch) return false;
    perch.visitor=null;perch.wait=between(this.random,VISITS.replacementDelay);
    this.found.add(id);return true;
  }
  finished(): boolean { return this.found.size===SPECIES.length; }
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
  reset(): void {this.found.clear();this.duoDiscovered=false;this.resets++;this.gather();}
}
