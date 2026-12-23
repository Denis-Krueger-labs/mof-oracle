// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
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
  if(!HTMLDialogElement.prototype.showModal)HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','');};
  if(!HTMLDialogElement.prototype.close)HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');};
});
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals();});

describe('Night Sky React UI',()=>{
  it('catches Comet, switches facts, and reopens both in the journal',()=>{
    render(<App/>);
    const canvas=screen.getByRole('application');
    fireEvent.keyDown(canvas,{key:'1'});
    const dialog=screen.getByRole('dialog');
    expect(dialog.querySelector('canvas.portrait')?.getAttribute('width')).toBe('144');
    expect(dialog.querySelector('canvas.portrait')?.getAttribute('height')).toBe('116');
    expect(within(dialog).getByText(getSpecies(33).facts.moth.title)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button',{name:'IT sec fact'}));
    expect(within(dialog).getByText(getSpecies(33).facts.computing.title)).toBeTruthy();
    expect(within(dialog).getByRole('button',{name:'IT sec fact'}).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(within(dialog).getByRole('button',{name:'Release to the stars'}));
    expect(screen.getByText('01 / 40 STARS')).toBeTruthy();
    expect(JSON.parse(localStorage.getItem(SAVE_KEY)!)).toEqual({found:[33]});
    fireEvent.click(screen.getByRole('button',{name:/Field journal/}));
    fireEvent.click(screen.getByRole('button',{name:/Madagascan comet moth/}));
    expect(screen.getByText(getSpecies(33).facts.computing.title)).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:'Mof fact'}));
    expect(screen.getByText(getSpecies(33).facts.moth.title)).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:'Back to journal'}));
    expect(screen.getByText(/1 of 40 stars/)).toBeTruthy();
  });
  it('retains the collection when a new sky is rolled',()=>{
    localStorage.setItem(SAVE_KEY,JSON.stringify({found:[1,9]}));
    render(<App/>);
    expect(screen.getByText('02 / 40 STARS')).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:'New sky'}));
    expect(screen.getByText('02 / 40 STARS')).toBeTruthy();
    expect(screen.getByText(/5 visitors remain/)).toBeTruthy();
  });
});

it('discovers the secret couple on a bonus sky, switches facts and restores the journal entry',()=>{
  vi.spyOn(Math,'random').mockReturnValue(0);
  render(<App/>);
  const canvas=screen.getByRole('application');
  expect(screen.queryByText('Opposites attract')).toBeNull();
  fireEvent.keyDown(canvas,{key:'6'});
  const dialog=screen.getByRole('dialog');
  expect(within(dialog).getByRole('heading',{name:'Opposites attract'})).toBeTruthy();
  expect(within(dialog).getByText(/Haploa clymene/)).toBeTruthy();
  fireEvent.click(within(dialog).getByRole('button',{name:'IT sec fact'}));
  expect(within(dialog).getByRole('heading',{name:'Heartbeat, but make it secure'})).toBeTruthy();
  fireEvent.click(within(dialog).getByRole('button',{name:'Let them enjoy the night'}));
  expect(screen.getByText('00 / 40 STARS')).toBeTruthy();
  expect(JSON.parse(localStorage.getItem(SAVE_KEY)!)).toEqual({found:[],duo:true});
  fireEvent.click(screen.getByRole('button',{name:/Field journal/}));
  fireEvent.click(screen.getByRole('button',{name:/Opposites attract/}));
  expect(screen.getByRole('heading',{name:'Opposites attract'})).toBeTruthy();
});
