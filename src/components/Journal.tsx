import { getSpecies, SPECIES } from '../data/species';
import { RARITIES, type Sky } from '../game/sky';
import { tierClass } from './FactCard';

export function Journal({ game,onSelect,onDuo,onClose }: {game:Sky;onSelect:(id:number)=>void;onDuo:()=>void;onClose:()=>void}) {
  return <>
    <div className="tag">Archivum noctis</div><h2>Field journal</h2>
    <p className="journal-caption">Your constellation has {game.found.size} of {SPECIES.length} stars.</p>
    <div className="journal-list">{RARITIES.map(tier=><section key={tier.name} className="journal-tier">
      <p className={'tier-heading '+tierClass(tier.name)}>{tier.name} · {tier.ids.filter(id=>game.found.has(id)).length}/{tier.ids.length}</p>
      {tier.ids.map(id=>game.found.has(id)
        ? <button className="journal-entry" key={id} onClick={()=>onSelect(id)}>✦ {getSpecies(id).name} · 2 facts</button>
        : <div key={id} className="locked">✧ Unseen visitor</div>)}
    </section>)}</div>
    {game.duoDiscovered&&<section className="duo-journal"><p className="tag">♡ Secret encounters</p><button className="journal-entry" onClick={onDuo}>♡ Opposites attract · 2 secret facts</button></section>}
    <div className="actions"><button className="primary" onClick={onClose}>Return to the night</button></div>
  </>;
}
