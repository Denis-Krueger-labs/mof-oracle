import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { SPECIES, type FactMode } from './data/species';
import { loadSave, writeSave, Sky, RARITIES } from './game/sky';
import { SkyCanvas } from './components/SkyCanvas';
import { FactCard } from './components/FactCard';
import { Journal } from './components/Journal';
import { DuoCard } from './components/DuoCard';

type View = {kind:'journal'} | {kind:'help'} | {kind:'fact';id:number;already:boolean;fromJournal:boolean} | {kind:'duo';fromJournal:boolean} | null;

function GameDialog({children,onDismiss}:{children:ReactNode;onDismiss:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const dialog=ref.current;
    if(dialog&&!dialog.open)dialog.showModal();
    return ()=>{if(dialog?.open)dialog.close();};
  },[]);
  return <dialog ref={ref} aria-label="Moth field guide" onCancel={e=>{e.preventDefault();onDismiss();}}>{children}</dialog>;
}
function Help({onClose,onReset}:{onClose:()=>void;onReset:()=>void}) {
  return <>
    <div className="tag">Protocol 418</div><h2>Moths of the night.</h2>
    <p>Tap the little moths as they drift across the sky. Each real species carries two facts: one about its biology, and another about computing or information security. Catching it lights one star in your constellation. Rarity refers to the game, not the species' status in nature.</p>
    <p>Every visit draws five unique moths. Base odds per visitor: Common 54%, Uncommon 30%, Rare 12%, Ultra rare 3.8%, Legendary 0.2%. If a tier is exhausted, the remaining weights are normalised. Each unselected species in a tier is equally likely. The single legendary moth can appear at most once per visit.</p>
    <p>Keyboard: press 1–5, or arrow keys then Space. Refresh or tap New sky for five more visitors. Your journal stays. No timer, no penalties or money.</p>
    <p className="source">Your collection saves locally when storage is available. The game has no backend. Source links need internet. Original pixel sprites; sticker art by Jacky (not included here).</p>
    <div className="actions"><button className="primary" onClick={onClose}>Back to the night</button><button onClick={onReset}>Reset</button></div>
  </>;
}

export default function App() {
  const [game]=useState(()=>new Sky(loadSave()));
  const [generation,setGeneration]=useState(0);
  const [,refresh]=useState(0);
  const [view,setView]=useState<View>(null);
  const [mode,setMode]=useState<FactMode>('moth');
  const [flying,setFlying]=useState(false);
  const onCatch=useCallback((id:number,already:boolean)=>{
    game.absorb(loadSave(),{found:[id]});
    writeSave(game.snapshot());
    refresh(n=>n+1);
    setView({kind:'fact',id,already,fromJournal:false});
  },[game]);
  const onDuo=useCallback(()=>{
    if(!game.collectDuo())return;
    game.absorb(loadSave(),{found:[],duo:true});
    writeSave(game.snapshot());refresh(n=>n+1);setView({kind:'duo',fromJournal:false});
  },[game]);
  const dismiss=useCallback(()=>{
    setView(null);
    requestAnimationFrame(()=>document.getElementById('world')?.focus({preventScroll:true}));
  },[]);
  function reroll() {
    if(flying)return;
    game.newSky();setGeneration(g=>g+1);refresh(n=>n+1);
  }
  function reset() {
    if(!window.confirm('Forget every discovery?'))return;
    game.absorb(loadSave());game.reset();writeSave(game.snapshot());setGeneration(g=>g+1);refresh(n=>n+1);dismiss();
  }

  return <main>
    <header>
      <div><div className="eyebrow">Mof oracle <span className="gold">/ 418</span></div><h1>NIGHT SKY</h1></div>
      <div className="odds" aria-label="Base rarity odds per moth; exhausted tiers excluded">
        {RARITIES.map(t=><span key={t.name}>{t.name} {t.weight}%</span>)}
      </div>
    </header>
    <section id="app">
      <div className="statline"><span className="stat">✦ &nbsp; CONSTELLATION</span><span id="counter" className="stat">{String(game.found.size).padStart(2,'0')} / {SPECIES.length} STARS</span></div>
      <SkyCanvas game={game} generation={generation} paused={view!==null} onCatch={onCatch} onDuo={onDuo} onFlying={setFlying}/>
      <div className="hint" id="hint" aria-live="polite">{game.visitFinished()?'Five moths, ten facts. A new sky awaits whenever you like.':(5-game.caught.size)+' visitors remain · tap a moth for two secrets.'}</div>
      {game.duoAvailable&&<button className="duo-encounter" disabled={flying} onClick={onDuo}>♡ &nbsp; Two lights are keeping each other company · 6</button>}
      <div className="actions">
        <button id="journal" disabled={flying} onClick={()=>setView({kind:'journal'})}>✧ &nbsp; Field journal</button>
        <button id="reroll" disabled={flying} onClick={reroll}>New sky</button><button id="help" disabled={flying} aria-label="About the game" onClick={()=>setView({kind:'help'})}>?</button>
      </div>
      <footer><span>export LAMP=friend</span><span>local save · no rush</span></footer>
    </section>
    {view&&<GameDialog onDismiss={dismiss}>
      {view.kind==='journal'&&<Journal game={game} onSelect={id=>setView({kind:'fact',id,already:true,fromJournal:true})} onDuo={()=>setView({kind:'duo',fromJournal:true})} onClose={dismiss}/>}
      {view.kind==='fact'&&<FactCard id={view.id} mode={mode} onMode={setMode} already={view.already} fromJournal={view.fromJournal} completed={game.finished()} onClose={view.fromJournal?()=>setView({kind:'journal'}):dismiss}/>}
      {view.kind==='duo'&&<DuoCard fromJournal={view.fromJournal} onClose={view.fromJournal?()=>setView({kind:'journal'}):dismiss}/>}
      {view.kind==='help'&&<Help onClose={dismiss} onReset={reset}/>}
    </GameDialog>}
  </main>;
}
