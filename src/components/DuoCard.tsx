import {useEffect,useRef,useState} from 'react';
import {paintPortrait,PORTRAIT_WIDTH,PORTRAIT_HEIGHT} from '../game/renderer';
import {CLYMENE_WIDTH,CLYMENE_HEIGHT,paintClymene} from '../game/clymene-portrait';
import {type FactMode} from '../data/species';

export function DuoCard({fromJournal,onClose}:{fromJournal:boolean;onClose:()=>void}){
 const rosy=useRef<HTMLCanvasElement>(null),goth=useRef<HTMLCanvasElement>(null);
 const [mode,setMode]=useState<FactMode>('moth');
 useEffect(()=>{try{if(rosy.current)paintPortrait(rosy.current,6);if(goth.current)paintClymene(goth.current);}catch{/* text remains accessible */}},[]);
 return <>
 <p className="tag duo-gold">♡ SECRET ENCOUNTER · 3% PER SKY</p>
 <h2 className="duo-heading">Opposites attract</h2>
 <div className="duo-portraits">
  <figure><canvas ref={rosy} width={PORTRAIT_WIDTH} height={PORTRAIT_HEIGHT} aria-hidden="true"/><figcaption>Rosy maple<br/><i>Dryocampa rubicunda</i></figcaption></figure>
  <span className="duo-heart" aria-hidden="true">♥</span>
  <figure><canvas ref={goth} width={CLYMENE_WIDTH} height={CLYMENE_HEIGHT} aria-hidden="true"/><figcaption>Clymene moth<br/><i>Haploa clymene</i></figcaption></figure>
 </div>
 <p className="duo-caption">Pastel girlfriend meets gothic girlfriend. The universe is healing.</p>
 <div className="fact-switch" role="group" aria-label="Choose secret fact">
  <button data-mode="moth" aria-pressed={mode==='moth'} onClick={()=>setMode('moth')}>Mof fact</button>
  <button data-mode="computing" aria-pressed={mode==='computing'} onClick={()=>setMode('computing')}>IT sec fact</button>
 </div>
 <article className="fact-panel" data-mode={mode} aria-live="polite">
  {mode==='moth'?<>
   <p className="tag">♡ Secret field note</p><h3>Same tree, different families</h3>
   <p>The rosy maple moth belongs to the giant silk moth family Saturniidae, while the Clymene belongs to Erebidae. Both have oaks recorded among their caterpillar host plants. They could share a tree, but their romance is fandom, not documented biology.</p>
   <p className="source"><a href="https://mothphotographersgroup.msstate.edu/species.php?hodges=7715.00" target="_blank" rel="noreferrer">Rosy maple host plants</a> · <a href="https://mothphotographersgroup.msstate.edu/species.php?hodges=8107" target="_blank" rel="noreferrer">Clymene host plants</a></p>
  </>:<>
   <p className="tag">⌘ Secret security note</p><h3>Heartbeat, but make it secure</h3>
   <p>TLS has a Heartbeat extension that lets peers check whether their connection is still alive. A missing bounds check in OpenSSL's implementation caused Heartbleed in 2014, allowing unintended memory disclosure. Even true love needs input validation.</p>
   <p className="source"><a href="https://www.rfc-editor.org/rfc/rfc6520.html" target="_blank" rel="noreferrer">RFC 6520</a> · <a href="https://openssl-library.org/news/vulnerabilities/#CVE-2014-0160" target="_blank" rel="noreferrer">OpenSSL advisory</a></p>
  </>}
 </article>
 <p className="source duo-note">Bonus discovery · saved in your journal separately from the 40 stars.</p>
 <div className="actions"><button className="primary" onClick={onClose}>{fromJournal?'Back to journal':'Let them enjoy the night'}</button></div>
 </>;
}
