export function Note({onClose}:{onClose:()=>void}) {
  return <>
    <div className="tag">Protocol 418</div><h2>A note from the mothkeeper</h2>
    <p>Moths come to the window when they like and leave when they like. There is no hurry. Tap one to greet it, and it leaves you two facts: one about its life, one about computing or information security. It also lights one star of the constellation.</p>
    <p>The field journal on the table remembers everyone you have met.</p>
    <p>Each half of the window opens and shuts on its own. Click its frame, or the glass while it is shut.</p>
    <p>The moon keeps one secret: knock three times and it will offer to forget your collection. It always asks first.</p>
    <p>By keyboard: choose a moth with the arrow keys and press Space. The number keys 1–5 work too, and 6 greets a rare couple. A moth you have selected or are pointing at will wait for you.</p>
    <p className="source">Your collection saves in this browser when storage is available. The game has no backend. Source links need internet. Rarity is a game mechanic, not conservation status. Original pixel sprites; sticker art by Jacky (not included here).</p>
    <div className="actions"><button className="primary" onClick={onClose}>Back to the window</button></div>
  </>;
}
export function ResetConfirm({found,onKeep,onReset}:{found:number;onKeep:()=>void;onReset:()=>void}) {
  return <>
    <div className="tag">The moon is listening</div><h2>Forget every discovery?</h2>
    <p>This removes your saved collection from this browser: {found} {found===1?'star':'stars'} and any secret encounter. It cannot be undone.</p>
    <div className="actions"><button className="primary" autoFocus onClick={onKeep}>Keep my moths</button><button className="danger" onClick={onReset}>Yes, forget everything</button></div>
  </>;
}
