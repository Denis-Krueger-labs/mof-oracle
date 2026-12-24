// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import App from '../src/App';
import { SAVE_KEY } from '../src/game/sky';
import { getSpecies } from '../src/data/species';

// Canvas rendering is separately exercised by the renderer smoke test; the React
// integration test keeps the actual game, data, persistence and DOM interactions.
vi.mock('../src/game/clymene-portrait',async(importOriginal)=>({...await importOriginal<typeof import('../src/game/clymene-portrait')>(),paintClymene:vi.fn()}));
vi.mock('../src/game/renderer',()=>({createWorldRenderer:()=>({draw:()=>{}}),paintPortrait:()=>{},PORTRAIT_WIDTH:144,PORTRAIT_HEIGHT:116}));

beforeEach(()=>{
  localStorage.clear();
  vi.spyOn(Math,'random').mockReturnValue(.999999);
  vi.stubGlobal('matchMedia',()=>({matches:true}));
  vi.stubGlobal('requestAnimationFrame',()=>1);
  vi.stubGlobal('cancelAnimationFrame',()=>{});
  HTMLCanvasElement.prototype.getContext=(()=>null) as typeof HTMLCanvasElement.prototype.getContext;
  if(!HTMLDialogElement.prototype.showModal)HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','');};
  if(!HTMLDialogElement.prototype.close)HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');};
});
afterEach(()=>{cleanup();vi.useRealTimers();vi.restoreAllMocks();vi.unstubAllGlobals();});

const sky=()=>screen.getByRole('application');
const moon=()=>screen.getByRole('button',{name:'The moon'});
const journal=()=>screen.getByRole('button',{name:'Open the field journal'});
const knock=(times:number)=>{for(let i=0;i<times;i++)fireEvent.click(moon());};
const saved=()=>JSON.parse(localStorage.getItem(SAVE_KEY)!);

describe('the cottage', () => {
  it('has no page chrome around the window', () => {
    render(<App/>);
    for(const name of [/new sky/i,/reset/i,/about the game/i])expect(screen.queryByRole('button',{name})).toBeNull();
    expect(screen.queryByText(/STARS$/)).toBeNull();
    expect(screen.queryByText(/Legendary 0.2%/i)).toBeNull();
  });
  it('catches Comet, switches facts, and reopens both in the journal',()=>{
    render(<App/>);
    fireEvent.keyDown(sky(),{key:'1'});
    const dialog=screen.getByRole('dialog');
    expect(dialog.querySelector('canvas.portrait')?.getAttribute('width')).toBe('144');
    expect(dialog.querySelector('canvas.portrait')?.getAttribute('height')).toBe('116');
    expect(within(dialog).getByText(getSpecies(33).facts.moth.title)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button',{name:'IT sec fact'}));
    expect(within(dialog).getByText(getSpecies(33).facts.computing.title)).toBeTruthy();
    expect(within(dialog).getByRole('button',{name:'IT sec fact'}).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(within(dialog).getByRole('button',{name:'Release to the stars'}));
    expect(saved()).toEqual({found:[33]});
    fireEvent.click(journal());
    fireEvent.click(screen.getByRole('button',{name:/Madagascan comet moth/}));
    expect(screen.getByText(getSpecies(33).facts.computing.title)).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:'Mof fact'}));
    expect(screen.getByText(getSpecies(33).facts.moth.title)).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:'Back to journal'}));
    expect(within(screen.getByRole('dialog')).getByText(/1 of 40 stars/)).toBeTruthy();
  });
  it('gives the journal an accessible name, progress and rarity information',()=>{
    localStorage.setItem(SAVE_KEY,JSON.stringify({found:[1,9]}));
    render(<App/>);
    expect(document.getElementById(journal().getAttribute('aria-describedby')!)!.textContent).toBe('2 of 40 stars collected');
    fireEvent.click(journal());
    const dialog=screen.getByRole('dialog',{name:'Field journal'});
    expect(within(dialog).getByRole('progressbar',{name:'Collection progress'}).getAttribute('value')).toBe('2');
    for(const text of ['54%','30%','12%','3.8%','0.2%'])expect(within(dialog).getByText(text)).toBeTruthy();
    expect(within(dialog).getAllByText('✧ Unseen visitor')).toHaveLength(38);
  });
  it('opens the note with the instructions',()=>{
    render(<App/>);
    fireEvent.click(screen.getByRole('button',{name:'Read the mothkeeper\'s note'}));
    expect(screen.getByRole('dialog').textContent).toMatch(/knock three times/);
  });
});

describe('the silk moth on the lantern',()=>{
  it('says lamp = friend when greeted, and hushes again',()=>{
    render(<App/>);
    const moth=screen.getByRole('button',{name:'A tiny silk moth on the lantern'});
    expect(screen.queryByText('lamp = friend')).toBeNull();
    fireEvent.click(moth);
    expect(screen.getByText('lamp = friend').getAttribute('role')).toBe('status');
    expect(moth.getAttribute('aria-expanded')).toBe('true');
    fireEvent.keyDown(moth,{key:'Escape'});
    expect(screen.queryByText('lamp = friend')).toBeNull();
    fireEvent.click(moth);fireEvent.click(moth);
    expect(screen.queryByText('lamp = friend')).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('the moon', () => {
  beforeEach(()=>{vi.useFakeTimers({toFake:['Date']});localStorage.setItem(SAVE_KEY,JSON.stringify({found:[1,9],duo:true}));});
  it('ignores one or two knocks, and slow knocking',()=>{
    render(<App/>);
    knock(2);expect(screen.queryByRole('dialog')).toBeNull();
    vi.advanceTimersByTime(3500);knock(2);expect(screen.queryByRole('dialog')).toBeNull();
    expect(saved().found).toEqual([1,9]);
  });
  it('asks before forgetting, and cancelling keeps everything',()=>{
    render(<App/>);
    knock(3);
    const dialog=screen.getByRole('dialog',{name:'Forget the collection'});
    expect(dialog.textContent).toMatch(/removes your saved collection/);
    expect(saved().found).toEqual([1,9]);
    fireEvent.click(within(dialog).getByRole('button',{name:'Keep my moths'}));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(saved()).toEqual({found:[1,9],duo:true});
  });
  it('also cancels on Escape',()=>{
    render(<App/>);
    knock(3);
    fireEvent(screen.getByRole('dialog'),new Event('cancel',{cancelable:true}));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(saved().found).toEqual([1,9]);
  });
  it('forgets only after confirmation, and can be reached from the journal',()=>{
    render(<App/>);
    fireEvent.click(journal());
    fireEvent.click(screen.getByRole('button',{name:'Forget collection…'}));
    expect(saved().found).toEqual([1,9]);
    fireEvent.click(screen.getByRole('button',{name:'Yes, forget everything'}));
    expect(saved()).toEqual({found:[],resets:1});
  });
});

describe('the casements',()=>{
  it('open and shut independently, and nothing is caught through shut glass',()=>{
    render(<App/>);
    fireEvent.click(screen.getByRole('button',{name:'Close the left window pane'}));
    expect(screen.getByRole('button',{name:'Close the right window pane'})).toBeTruthy();
    fireEvent.keyDown(sky(),{key:'1'}); // perch 1 is on the left
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.keyDown(sky(),{key:'2'}); // perch 2 is on the right
    expect(screen.getByRole('dialog')).toBeTruthy();
  });
  it('hides the moon button behind a shut right pane',async()=>{
    await act(async()=>{render(<App/>);});
    fireEvent.click(screen.getByRole('button',{name:'Close the right window pane'}));
    expect(screen.queryByRole('button',{name:'The moon'})).toBeNull();
    fireEvent.click(screen.getByRole('button',{name:'Open the right window pane'}));
    expect(moon()).toBeTruthy();
  });
});

it('discovers the secret couple, switches facts and restores the journal entry',()=>{
  vi.spyOn(Math,'random').mockReturnValue(0);
  render(<App/>);
  expect(screen.queryByText('Opposites attract')).toBeNull();
  fireEvent.keyDown(sky(),{key:'6'});
  const dialog=screen.getByRole('dialog');
  expect(within(dialog).getByRole('heading',{name:'Opposites attract'})).toBeTruthy();
  expect(within(dialog).getByText(/Haploa clymene/)).toBeTruthy();
  fireEvent.click(within(dialog).getByRole('button',{name:'IT sec fact'}));
  expect(within(dialog).getByRole('heading',{name:'Heartbeat, but make it secure'})).toBeTruthy();
  fireEvent.click(within(dialog).getByRole('button',{name:'Let them enjoy the night'}));
  expect(saved()).toEqual({found:[],duo:true});
  fireEvent.click(journal());
  fireEvent.click(screen.getByRole('button',{name:/Opposites attract/}));
  expect(screen.getByRole('heading',{name:'Opposites attract'})).toBeTruthy();
});
