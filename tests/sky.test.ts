import { describe, expect, it } from 'vitest';
import { SPECIES } from '../src/data/species';
import { Sky, ORDER, POSITIONS, RARITIES, tierOf, parseSave } from '../src/game/sky';

describe('moth catalogue', () => {
  it('has 40 real species with two distinct, sourced facts each', () => {
    expect(SPECIES).toHaveLength(40);
    expect(new Set(SPECIES.map(s=>s.latin)).size).toBe(40);
    for(const species of SPECIES){
      expect(species.id).toBeGreaterThan(0);
      expect(species.ref).toMatch(/^https:\/\//);
      expect(species.facts.moth.title).not.toBe(species.facts.computing.title);
      for(const fact of Object.values(species.facts)){
        expect(fact.text.length).toBeGreaterThan(20);
        expect(fact.sources.length).toBeGreaterThan(0);
        for(const source of fact.sources)expect(source.url).toMatch(/^https:\/\//);
      }
    }
    expect(new Set(ORDER).size).toBe(40);
    expect(POSITIONS).toHaveLength(40);
  });
  it('retains the favourite moths and exact base weights', () => {
    expect(RARITIES.map(t=>t.weight)).toEqual([54,30,12,3.8,0.2]);
    expect(tierOf(9).name).toBe('Ultra rare');
    expect(tierOf(33).ids).toEqual([33]);
    for(const latin of ['Acherontia atropos','Dryocampa rubicunda','Naenia typica','Bombyx mori','Argema mittrei']){
      expect(SPECIES.some(s=>s.latin===latin)).toBe(true);
    }
    expect(new Set(RARITIES.flatMap(t=>t.ids)).size).toBe(40);
  });
});

describe('weighted moth visits', () => {
  it('always draws five unique moths, including at the most extreme rolls', () => {
    for(const r of [0,.54,.84,.96,.99,.999999]){
      const sky=new Sky({},()=>r);
      expect(sky.active()).toHaveLength(5);
      expect(new Set(sky.active()).size).toBe(5);
      expect(sky.active().filter(id=>id===33).length).toBeLessThanOrEqual(1);
    }
    expect(new Sky({},()=>.999999).active()[0]).toBe(33);
  });
  it('reproduces the advertised first-pull probabilities', () => {
    let seed=418;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
    const counts=new Map<string,number>();
    let legendVisits=0;
    for(let i=0;i<20000;i++){
      const sky=new Sky({},random), first=tierOf(sky.draws[0]).name;
      counts.set(first,(counts.get(first)??0)+1);
      expect(new Set(sky.draws).size).toBe(5);
      if(sky.draws.includes(33))legendVisits++;
    }
    RARITIES.forEach(t=>expect(Math.abs((counts.get(t.name)??0)/200-t.weight)).toBeLessThan(1.0));
    expect(Math.abs(legendVisits/200-(1-.998**5)*100)).toBeLessThan(.25);
  });
  it('moves moths and only awards each once in a visit', () => {
    const sky=new Sky({},()=>0), id=sky.active()[0];
    const p=sky.position(id,1);
    expect(sky.position(id,12)).not.toEqual(p);
    expect(sky.hit(p.x,p.y,1)).toBe(id);
    expect(sky.hit(-999,-999,1)).toBe(null);
    expect(sky.collect(id)).toBe(true);
    expect(sky.collect(id)).toBe(false);
    expect(sky.found.size).toBe(1);
    expect(sky.active()).toHaveLength(4);
    for(const other of sky.active()) expect(sky.collect(other)).toBe(true);
    expect(sky.visitFinished()).toBe(true);
    sky.newSky();expect(sky.active()).toHaveLength(5);
    expect(sky.found.size).toBe(5);
    expect(sky.collect(id)).toBe(true);expect(sky.found.size).toBe(5);
  });
  it('validates old browser saves and resets without throwing', () => {
    expect(parseSave(null)).toEqual({found:[]});
    expect(parseSave({found:[1,9,33,1,'4',100]})).toEqual({found:[1,9,33]});
    const sky=new Sky({found:ORDER});expect(sky.finished()).toBe(true);
    expect(sky.snapshot().found).toHaveLength(40);
    sky.reset();expect(sky.found.size).toBe(0);expect(sky.active()).toHaveLength(5);
  });
});

describe('secret midnight date',()=>{
  it('uses a separate 3% visit roll after the five ordinary draws',()=>{
    for(const [roll,expected] of [[.02999,true],[.03,false],[.99999,false]] as const){
      let calls=0;
      const game=new Sky({},()=>++calls===11?roll:.5);
      expect(game.duoAvailable).toBe(expected);
      expect(game.draws).toEqual(new Sky({},()=>.5).draws);
      expect(game.active()).toHaveLength(5);
    }
  });
  it('unlocks only once per sky, persists separately and keeps regular stars untouched',()=>{
    const game=new Sky({found:[6]},()=>0);
    expect(game.duoAvailable).toBe(true);
    expect(game.collectDuo()).toBe(true);
    expect(game.collectDuo()).toBe(false);
    expect(game.snapshot()).toEqual({found:[6],duo:true});
    expect(game.active()).toHaveLength(5);
    expect(new Sky(game.snapshot(),()=>.5).duoDiscovered).toBe(true);
    game.newSky();expect(game.duoAvailable).toBe(true);
    game.reset();expect(game.duoDiscovered).toBe(false);
    expect(parseSave({found:[6],duo:'true'})).toEqual({found:[6]});
  });
});

describe('two tabs sharing one save', () => {
  it('keeps discoveries from both tabs', () => {
    const tab=new Sky({},()=>0);
    tab.found.add(1);
    tab.absorb({found:[9],duo:true},{found:[1]});
    expect(tab.snapshot()).toEqual({found:[1,9],duo:true});
  });
  it('lets a reset elsewhere win over stale memory, keeping only the fresh catch', () => {
    const stale=new Sky({found:[1,9],duo:true},()=>0);
    stale.found.add(5);
    stale.absorb({found:[],resets:1},{found:[5]});
    expect(stale.snapshot()).toEqual({found:[5],resets:1});
  });
  it('does not let an older save undo a reset made here', () => {
    const tab=new Sky({found:[1]},()=>0);
    tab.reset();
    tab.absorb({found:[1]});
    expect(tab.snapshot()).toEqual({found:[],resets:1});
  });
});
