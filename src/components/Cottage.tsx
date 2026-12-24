import { useEffect, useRef, useState, type ReactNode } from 'react';
import { FRAMES, paintProp, paintRoom, PROP_SIZE, type Prop } from '../game/cottage-art';

/** CSS pixels per art pixel. */
export const ART_SCALE = 2;

function Sprite({prop,className,stands}:{prop:Prop;className?:string;stands?:number}) {
  const ref=useRef<HTMLCanvasElement>(null),[width,height]=PROP_SIZE[prop],frames=FRAMES[prop]??1;
  useEffect(()=>{try{if(ref.current)paintProp(ref.current,prop);}catch{/* decorative */}},[prop]);
  const size={width:`calc(var(--art, ${ART_SCALE}px) * ${width})`,height:`calc(var(--art, ${ART_SCALE}px) * ${height})`};
  const classes='sprite '+(className??'');
  if(frames===1)return <canvas ref={ref} width={width} height={height} className={classes} style={size} data-stands={stands} aria-hidden="true"/>;
  // A film strip behind a one-frame hole: CSS steps through it, so there is no timer to leak.
  return <span className={classes+' strip'} style={size} data-stands={stands} aria-hidden="true">
    <canvas ref={ref} width={width} height={height*frames} style={{height:`${frames*100}%`,animationTimingFunction:`steps(${frames})`}}/>
  </span>;
}

/** Wall and table are one canvas, repainted only when the room changes size. */
function RoomCanvas() {
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas=ref.current,room=canvas?.parentElement;
    if(!canvas||!room)return;
    let painted='';
    const paint=()=>{
      const width=Math.ceil(room.clientWidth/ART_SCALE),height=Math.ceil(room.clientHeight/ART_SCALE);
      const edge=room.querySelector<HTMLElement>('.table-edge'),lantern=room.querySelector<HTMLElement>('.lantern');
      if(!width||!height||!edge||!lantern)return;
      const origin=room.getBoundingClientRect(),at=(px:number)=>Math.round(px/ART_SCALE);
      // The stylesheet decides how deep the table is; the painter just follows.
      const top=at(edge.getBoundingClientRect().top-origin.top);
      const box=lantern.getBoundingClientRect();
      const lamp={x:at(box.left+box.width/2-origin.left),y:at(box.top+box.height/2-origin.top)};
      const shadows=[...room.querySelectorAll<HTMLElement>('[data-stands]')].flatMap(element=>{
        // A labelled button stands on its picture, not on its label.
        const base=(element.querySelector<HTMLElement>('.sprite:last-of-type')&&element.matches('button')?element.querySelector<HTMLElement>('.sprite')!:element).getBoundingClientRect();
        return base.width?[{x:at(base.left+base.width/2-origin.left),y:at(base.bottom-origin.top)-1,w:at(base.width*Number(element.dataset.stands))}]:[];
      });
      const key=[width,height,top,lamp.x,lamp.y,...shadows.flatMap(Object.values)].join();
      if(key===painted)return;
      const ctx=canvas.getContext('2d');if(!ctx)return;
      painted=key;
      canvas.width=width;canvas.height=height;
      canvas.style.width=width*ART_SCALE+'px';canvas.style.height=height*ART_SCALE+'px';
      paintRoom(ctx,{width,height,table:top,lamp,shadows});
    };
    const safely=()=>{try{paint();}catch{/* the CSS wood colour remains */}};
    safely();
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(safely):null;
    observer?.observe(room);
    return()=>observer?.disconnect();
  },[]);
  return <canvas ref={ref} className="room" aria-hidden="true"/>;
}

/** A tiny silk moth has settled on the lantern. She has one thing to say. */
function Lantern() {
  const [chatty,setChatty]=useState(false);
  return <div className="prop lantern" data-stands={.9}>
    <Sprite prop="lantern"/>
    <button type="button" className="silk" aria-label="A tiny silk moth on the lantern" aria-expanded={chatty}
      onClick={()=>setChatty(value=>!value)} onBlur={()=>setChatty(false)} onKeyDown={e=>{if(e.key==='Escape')setChatty(false);}}>
      <Sprite prop="silk"/>
    </button>
    <span className={chatty?'bubble':'sr'} role="status">{chatty?'lamp = friend':''}</span>
  </div>;
}

interface Props { children: ReactNode; progress: string; disabled: boolean; onJournal: () => void; onNote: () => void }

export function Cottage({children,progress,disabled,onJournal,onNote}:Props) {
  return <main className="cottage">
    <RoomCanvas/>
    <h1 className="sr">MOF Oracle 418: the mothkeeper's cottage</h1>
    <div className="wall-decor" aria-hidden="true"><Sprite prop="herbs" className="herbs"/><Sprite prop="shelf" className="shelf"/><Sprite prop="frame" className="frame"/><Sprite prop="ivy" className="ivy"/></div>
    <div className="window-bay">
      <button type="button" id="note" className="thing" disabled={disabled} onClick={onNote} aria-label="Read the mothkeeper's note">
        <Sprite prop="note"/><span aria-hidden="true">Read me</span>
      </button>
      <Sprite prop="mori" className="mori"/>
      {children}
    </div>
    <div className="table">
      <span className="table-edge" aria-hidden="true"/>
      <div className="cluster west">
        <Sprite prop="candle" className="prop candle" stands={.75}/>
        <Lantern/>
        <button type="button" id="journal" className="thing" data-stands={.95} disabled={disabled} onClick={onJournal} aria-label="Open the field journal" aria-describedby="journal-progress">
          <Sprite prop="book"/><span aria-hidden="true">Field journal</span>
        </button>
        <Sprite prop="magnifier" className="prop magnifier" stands={.8}/>
      </div>
      <span id="journal-progress" className="sr">{progress}</span>
      <Sprite prop="books" className="prop books" stands={1}/>
      <div className="cluster east" aria-hidden="true">
        <Sprite prop="plant" className="prop plant" stands={.6}/>
        <div className="prop coffee" data-stands={.85}><Sprite prop="steam" className="steam"/><Sprite prop="mug" className="mug"/></div>
        <Sprite prop="biscuit" className="prop biscuit" stands={.9}/>
        <Sprite prop="leaf" className="prop fallen" stands={.7}/>
      </div>
    </div>
  </main>;
}
