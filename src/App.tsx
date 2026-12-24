import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { SPECIES, type FactMode } from './data/species';
import { loadSave, writeSave, Sky } from './game/sky';
import { createKnock } from './game/moon';
import { Cottage } from './components/Cottage';
import { SkyCanvas } from './components/SkyCanvas';
import { FactCard } from './components/FactCard';
import { Journal } from './components/Journal';
import { DuoCard } from './components/DuoCard';
import { Note, ResetConfirm } from './components/Note';

type View = {kind:'journal'} | {kind:'note'} | {kind:'reset'} | {kind:'fact';id:number;already:boolean;fromJournal:boolean} | {kind:'duo';fromJournal:boolean} | null;

function GameDialog({children,kind,label,onDismiss}:{children:ReactNode;kind:string;label:string;onDismiss:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const dialog=ref.current;
    // Remember what opened the dialog so that focus can go back there.
    const opener=document.activeElement as HTMLElement|null;
    if(dialog&&!dialog.open)dialog.showModal();
    return ()=>{if(dialog?.open)dialog.close();requestAnimationFrame(()=>{(opener?.isConnected&&opener!==document.body?opener:document.getElementById('world'))?.focus({preventScroll:true});});};
  },[]);
  return <dialog ref={ref} className={kind} aria-label={label} onCancel={e=>{e.preventDefault();onDismiss();}}>{children}</dialog>;
}

export default function App() {
  const [game]=useState(()=>new Sky(loadSave()));
  const [knock]=useState(()=>createKnock());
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
  const dismiss=useCallback(()=>setView(null),[]);
  const onMoon=useCallback(()=>{if(knock(Date.now()))setView({kind:'reset'});},[knock]);
  function reset() {
    game.absorb(loadSave());game.reset();writeSave(game.snapshot());setGeneration(g=>g+1);refresh(n=>n+1);dismiss();
  }
  const backToJournal=()=>setView({kind:'journal'});
  const labels={journal:'Field journal',note:'A note from the mothkeeper',reset:'Forget the collection',fact:'Moth field guide',duo:'Secret encounter'};

  return <>
    <Cottage disabled={flying} progress={`${game.found.size} of ${SPECIES.length} stars collected`} onJournal={()=>setView({kind:'journal'})} onNote={()=>setView({kind:'note'})}>
      <SkyCanvas game={game} generation={generation} paused={view!==null} onCatch={onCatch} onDuo={onDuo} onFlying={setFlying} onMoon={onMoon}/>
    </Cottage>
    {view&&<GameDialog key={view.kind} kind={view.kind} label={labels[view.kind]} onDismiss={view.kind!=='journal'&&'fromJournal' in view&&view.fromJournal?backToJournal:dismiss}>
      {view.kind==='journal'&&<Journal game={game} onSelect={id=>setView({kind:'fact',id,already:true,fromJournal:true})} onDuo={()=>setView({kind:'duo',fromJournal:true})} onReset={()=>setView({kind:'reset'})} onClose={dismiss}/>}
      {view.kind==='fact'&&<FactCard id={view.id} mode={mode} onMode={setMode} already={view.already} fromJournal={view.fromJournal} completed={game.finished()} onClose={view.fromJournal?backToJournal:dismiss}/>}
      {view.kind==='duo'&&<DuoCard fromJournal={view.fromJournal} onClose={view.fromJournal?backToJournal:dismiss}/>}
      {view.kind==='note'&&<Note onClose={dismiss}/>}
      {view.kind==='reset'&&<ResetConfirm found={game.found.size} onKeep={dismiss} onReset={reset}/>}
    </GameDialog>}
  </>;
}
