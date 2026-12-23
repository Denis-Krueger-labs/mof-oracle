// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import App from '../src/App';

vi.mock('../src/game/renderer',()=>({createWorldRenderer:()=>({draw:()=>{}}),paintPortrait:()=>{},PORTRAIT_WIDTH:144,PORTRAIT_HEIGHT:116}));
afterEach(()=>{cleanup();vi.unstubAllGlobals();});

it('catches nothing while the window is shut',()=>{
  localStorage.clear();
  vi.stubGlobal('matchMedia',()=>({matches:true}));
  vi.stubGlobal('requestAnimationFrame',()=>1);
  vi.stubGlobal('cancelAnimationFrame',()=>{});
  if(!HTMLDialogElement.prototype.showModal)HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','');};
  if(!HTMLDialogElement.prototype.close)HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');};
  render(<App/>);
  const sky=screen.getByRole('application');
  fireEvent.click(screen.getAllByRole('button',{name:'Close window'})[0]);
  fireEvent.keyDown(sky,{key:'1'});
  expect(screen.queryByRole('dialog')).toBeNull();
  fireEvent.click(screen.getAllByRole('button',{name:'Open window'})[0]);
  fireEvent.keyDown(sky,{key:'1'});
  expect(screen.getByRole('dialog')).toBeTruthy();
});
