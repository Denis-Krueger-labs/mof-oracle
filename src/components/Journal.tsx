import { getSpecies, SPECIES } from '../data/species';
import { RARITIES, type Sky } from '../game/sky';
import { VISITS } from '../game/visitors';
import { tierClass } from './FactCard';

export function Journal({ game,onSelect,onDuo,onReset,onClose }: {game:Sky;onSelect:(id:number)=>void;onDuo:()=>void;onReset:()=>void;onClose:()=>void}) {
  return <>
    <div className="tag">Archivum noctis</div><h2>Field journal</h2>
    <p className="journal-caption">Your constellation has {game.found.size} of {SPECIES.length} stars.</p>
    <progress className="journal-meter" max={SPECIES.length} value={game.found.size} aria-label="Collection progress"/>
    <details className="journal-odds"><summary>How rare is rare?</summary>
      <ul>{RARITIES.map(t=><li key={t.name} className={tierClass(t.name)}><span>{t.name}</span><b>{t.weight}%</b></li>)}</ul>
      <p>Odds for each arriving moth. At most {VISITS.maxVisitors} visit at once, never two of one species; if a whole tier is already outside, the other weights are normalised. Within a tier every species is equally likely.</p>
    </details>
    <div className="journal-list">{RARITIES.map(tier=><section key={tier.name} className="journal-tier">
      <p className={'tier-heading '+tierClass(tier.name)}>{tier.name} · {tier.ids.filter(id=>game.found.has(id)).length}/{tier.ids.length}</p>
      {tier.ids.map(id=>game.found.has(id)
        ? <button className="journal-entry" key={id} onClick={()=>onSelect(id)}>✦ {getSpecies(id).name} · 2 facts</button>
        : <div key={id} className="locked">✧ Unseen visitor</div>)}
    </section>)}</div>
    {game.duoDiscovered&&<section className="duo-journal"><p className="tag">♡ Secret encounters</p><button className="journal-entry" onClick={onDuo}>♡ Opposites attract · 2 secret facts</button></section>}
    <div className="actions"><button className="primary" onClick={onClose}>Close the journal</button><button onClick={onReset}>Forget collection…</button></div>
  </>;
}
