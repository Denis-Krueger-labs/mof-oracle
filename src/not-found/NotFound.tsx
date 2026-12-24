import { useEffect,useRef,useState,type FormEvent,type KeyboardEvent } from 'react';
import { paintPortrait,PORTRAIT_WIDTH,PORTRAIT_HEIGHT } from '../game/renderer';
import { HACKER_WIDTH,HACKER_HEIGHT,paintHackerPortrait } from '../game/death-portrait';
import { paintScenery,paintStars,skyStars } from './pixel-sky';
import { DIGITS_WIDTH,DIGITS_HEIGHT,FOURS,MISSING_ZERO } from './pixel-digits';
import { initialTerminal, runTerminal, normalizeHomePath } from './terminal';

function Portrait({id,caption,detailed=false}:{id:number;caption:string;detailed?:boolean}){
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    try{if(ref.current){if(detailed)paintHackerPortrait(ref.current);else paintPortrait(ref.current,id);}}catch{/* decorative fallback */}
  },[id,detailed]);
  return <figure className={detailed?"specimen hacker-specimen":"specimen"}><canvas ref={ref} width={detailed?HACKER_WIDTH:PORTRAIT_WIDTH} height={detailed?HACKER_HEIGHT:PORTRAIT_HEIGHT} aria-hidden="true"/><figcaption>{caption}</figcaption></figure>;
}
// One art pixel covers this many CSS pixels.
const pixelSize=(width:number)=>width<700?2:3;
function PixelSky(){
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas=ref.current,page=canvas?.parentElement;
    const still=document.createElement('canvas');
    let ctx:CanvasRenderingContext2D|null=null,back:CanvasRenderingContext2D|null=null;
    try{ctx=canvas?.getContext('2d')??null;back=still.getContext('2d');}catch{/* decorative fallback */}
    if(!canvas||!page||!ctx||!back)return;
    const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let stars=skyStars(1,1),size='';
    const twinkle=()=>{ctx.drawImage(still,0,0);paintStars(ctx,stars,reduced?0:performance.now()/1000);};
    const fit=()=>{
      const scale=pixelSize(window.innerWidth),width=Math.ceil(page.clientWidth/scale),height=Math.ceil(page.clientHeight/scale);
      if(!width||!height||size===width+'x'+height)return;
      size=width+'x'+height;
      canvas.width=still.width=width;canvas.height=still.height=height;
      canvas.style.width=width*scale+'px';canvas.style.height=height*scale+'px';
      paintScenery(back,width,height,window.innerHeight/scale);stars=skyStars(width,height);twinkle();
    };
    fit();
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(fit):null;observer?.observe(page);
    window.addEventListener('resize',fit);
    const timer=reduced?0:window.setInterval(twinkle,250);
    return()=>{observer?.disconnect();window.removeEventListener('resize',fit);window.clearInterval(timer);};
  },[]);
  return <canvas ref={ref} className="void-sky" aria-hidden="true"/>;
}
const PixelStar=()=><svg viewBox="0 0 9 9" width="18" height="18" shapeRendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M4 0h1v3h1v1h3v1H6v1H5v3H4V6H3V5H0V4h3V3h1z"/></svg>;

export default function NotFound({home='/' }:{home?:string}){
  const [open,setOpen]=useState(false);
  const [terminal,setTerminal]=useState(initialTerminal);
  const [input,setInput]=useState('');
  const [history,setHistory]=useState<string[]>([]);
  const [historyIndex,setHistoryIndex]=useState(0);
  const [inputFocused,setInputFocused]=useState(false);const [idleHint,setIdleHint]=useState('');
  const inputRef=useRef<HTMLInputElement>(null),logRef=useRef<HTMLDivElement>(null),easterRef=useRef<HTMLButtonElement>(null);
  useEffect(()=>{if(open)inputRef.current?.focus({preventScroll:true});},[open]);
  useEffect(()=>{if(open)logRef.current?.scrollTo?.(0,logRef.current.scrollHeight);},[open,terminal.lines]);
  useEffect(()=>{
    if(!open||inputFocused||input||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){setIdleHint('');return;}
    const hints=['ls','cat readme.txt','cat scope.txt','whoami'];let timer=0,interval=0;
    function demo(){const text=hints[Math.floor(Math.random()*hints.length)];let n=0;interval=window.setInterval(()=>{setIdleHint(text.slice(0,++n));if(n>=text.length){window.clearInterval(interval);timer=window.setTimeout(()=>{setIdleHint('');timer=window.setTimeout(demo,5500);},1800);}},95);}
    timer=window.setTimeout(demo,3500);return()=>{window.clearTimeout(timer);window.clearInterval(interval);};
  },[open,inputFocused,input]);
  function execute(command:string){
    if(!command.trim())return;
    if(command.trim().toLowerCase()==='exit'){setInput('');closeTerminal();return;}
    setTerminal(prev=>runTerminal(prev,command));
    setHistory(prev=>[...prev,command].slice(-30));
    setHistoryIndex(Math.min(history.length+1,30));setInput('');
    inputRef.current?.focus({preventScroll:true});
  }
  function submit(e:FormEvent){
    e.preventDefault();
    execute(inputRef.current?.value??input);
  }
  function keyboard(e:KeyboardEvent<HTMLInputElement>){
    if(e.key==='Enter'){
      if(e.nativeEvent.isComposing)return;
      e.preventDefault();
      execute(e.currentTarget.value);
      return;
    }
    if(e.key==='ArrowUp'||e.key==='ArrowDown'){
      e.preventDefault();
      const direction=e.key==='ArrowUp'?-1:1;
      const i=Math.max(0,Math.min(history.length,historyIndex+direction));
      setHistoryIndex(i);setInput(history[i]??'');
    }
    if(e.key==='Escape'){e.preventDefault();closeTerminal();}
  }
  function closeTerminal(){setOpen(false);easterRef.current?.focus();}
  return <div className="void-page">
    <PixelSky/>
    <header className="void-brand"><a href={normalizeHomePath(home)} aria-label="MOF Oracle home">MOF ORACLE <span>/ 418</span></a><span>STATUS: LAMP NOT FOUND</span></header>
    <main className="void-main">
      {!open?<section className="lost-card">
        <p className="void-eyebrow">TRANSMISSION INTERRUPTED · ERR_NOT_LAMP</p>
        <div className="status-404" role="img" aria-label="404"><svg viewBox={`0 0 ${DIGITS_WIDTH} ${DIGITS_HEIGHT}`} shapeRendering="crispEdges" aria-hidden="true">
          <path className="digit-shadow" d={FOURS} transform="translate(1 1)"/><path className="digit" d={FOURS}/><path className="missing-zero" d={MISSING_ZERO}/>
        </svg></div>
        <Portrait id={9} caption="One (1) extremely confused mof."/>
        <h1>The lamp you seek has gone dark.</h1>
        <p>Perhaps it was never here. Perhaps a very small moth took a wrong turn.</p>
        <a className="return-link" href={normalizeHomePath(home)}>Return to the night sky</a>
        <p className="void-caption">No moths were harmed in the making of this error.</p>
      </section>:<section className="terminal-card" aria-label="Fictional moth terminal">
        <div className="term-top"><span className="term-title">mof@void:/case</span><span className="term-mode">READ-ONLY CASE VIEWER</span><div className="term-dots"><button type="button" className="close-terminal" onClick={closeTerminal} aria-label="Close terminal" title="Close terminal"/><i aria-hidden="true"/><i aria-hidden="true"/></div></div>
        <div className="term-screen" onClick={()=>inputRef.current?.focus()}>
          <div className="term-description">MOFSEC / LOCAL TOY · NO NETWORK · NO REAL COMMANDS</div>
          <div ref={logRef} className="term-log" role="log" aria-live="polite">
            {terminal.lines.map((line,i)=>line.startsWith('mof@void:~$ ')?<div key={i} className="command-line"><span>$</span> {line.slice(12)}</div>:line.includes('\n')?<pre key={i} className="term-pre">{line}</pre>:<div key={i} className={line.startsWith('MOF{')?'flag-line':'system-line'}><span aria-hidden="true">{i<3?'# ':''}</span>{line}</div>)}
          </div>
          <form className="term-form" onSubmit={submit}><label htmlFor="toy-command" className="sr-only">Type a fictional terminal command</label><span aria-hidden="true">$</span><input ref={inputRef} id="toy-command" autoComplete="off" autoCapitalize="off" spellCheck={false} value={input} placeholder={idleHint||'ls'} maxLength={100} onChange={e=>setInput(e.target.value)} onKeyDown={keyboard} onFocus={()=>setInputFocused(true)} onBlur={()=>setInputFocused(false)}/><button type="submit" className="term-run" aria-label="Run command">↵</button></form>
        </div>
        {terminal.unlocked&&<div className="unlock"><Portrait id={15} detailed caption="M0F-404 · Acherontia atropos"/><div><p className="void-eyebrow">SECRET VISITOR DISCOVERED</p><h2>Ethical hacker mof</h2><p className="hacker-title">Professional honey auditor · Certified Fingerless Professional</p><p>Would have done a penetration test. Unfortunately, she has no fingers.</p><p className="hacker-bio">Her real-life counterpart enters beehives using chemical camouflage. <a href="https://doi.org/10.1007/BF01136209" target="_blank" rel="noopener noreferrer">Biological authentication bypass ↗</a></p><p className="flag-line">MOF&#123;NO_FINGERS_NO_DRAMA&#125;</p><p className="void-caption">A hidden companion, not part of the 40-species collection.</p></div></div>}
      </section>}
    </main>
    <footer className="void-footer"><span>export LAMP=friend</span><span>404 · everything is under control (probably)</span><button ref={easterRef} className={'hidden-star'+(open?' revealed':'')} aria-label="Investigate a suspicious blinking star" title="What's that blinking star?" onClick={()=>setOpen(v=>!v)}><PixelStar/></button></footer>
  </div>;
}
