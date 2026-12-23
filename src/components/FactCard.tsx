import { useEffect, useRef } from 'react';
import { getSpecies, type FactMode } from '../data/species';
import { paintPortrait,PORTRAIT_WIDTH,PORTRAIT_HEIGHT } from '../game/renderer';
import { tierOf } from '../game/sky';

interface Props {
  id: number;
  mode: FactMode;
  onMode: (mode: FactMode) => void;
  already: boolean;
  fromJournal: boolean;
  completed: boolean;
  onClose: () => void;
}

export const tierClass = (name:string) => 'tier-' + name.toLowerCase().replaceAll(' ','-');

export function FactCard({id,mode,onMode,already,fromJournal,completed,onClose}:Props) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const species=getSpecies(id), tier=tierOf(id), fact=species.facts[mode];
  useEffect(()=>{if(canvas.current){try{paintPortrait(canvas.current,id);}catch{/* species text remains accessible */}}},[id]);
  return <>
    <div className="fact-layout"><div className="fact-identity">
    <canvas ref={canvas} width={PORTRAIT_WIDTH} height={PORTRAIT_HEIGHT} className="portrait" aria-hidden="true"/>
    <p className="mono portrait-title">{species.name}</p>
    <p className="latin">{species.latin}</p>
    <a className="species-ref" href={species.ref} target="_blank" rel="noreferrer">Species reference</a>
    <p className={'rarity '+tierClass(tier.name)}>✦ {tier.name} · {tier.weight}% base odds{already&&!fromJournal?' · Seen before':''}</p>
    </div><div className="fact-content">
    <div className="fact-switch" role="group" aria-label="Choose fact category">
      <button data-mode="moth" aria-pressed={mode==='moth'} onClick={()=>onMode('moth')}>Mof fact</button>
      <button data-mode="computing" aria-pressed={mode==='computing'} onClick={()=>onMode('computing')}>IT sec fact</button>
    </div>
    <article className="fact-panel" data-mode={mode} aria-live="polite">
      <p className="tag">{mode==='moth'?'✦ Mof field note':'⌘ Nerdy IT / security'} / {String(id).padStart(2,'0')}</p>
      <h2>{fact.title}</h2><p>{fact.text}</p>
      <p className="source">{fact.sources.map((link,index)=><span key={link.url}>{index>0?' · ':''}<a href={link.url} target="_blank" rel="noreferrer">{link.label}</a></span>)}</p>
    </article>
    </div></div>
    {completed&&!fromJournal&&!already&&<p className="tag">✧ Constellation complete · LAMP = FRIEND</p>}
    <div className="actions"><button className="primary" onClick={onClose}>{fromJournal?'Back to journal':'Release to the stars'}</button></div>
  </>;
}
