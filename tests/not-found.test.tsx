// @vitest-environment jsdom
import { afterEach,describe,expect,it,vi } from 'vitest';
import { cleanup,fireEvent,render,screen } from '@testing-library/react';
import NotFound from '../src/not-found/NotFound';
vi.mock('../src/game/renderer',()=>({paintPortrait:()=>{},PORTRAIT_WIDTH:144,PORTRAIT_HEIGHT:116}));
vi.mock('../src/game/death-portrait',async(importOriginal)=>({...await importOriginal<typeof import('../src/game/death-portrait')>(),paintHackerPortrait:vi.fn()}));
// jsdom has no canvas; the pixel backdrop is decorative and skips itself.
HTMLCanvasElement.prototype.getContext=(()=>null) as typeof HTMLCanvasElement.prototype.getContext;
afterEach(()=>cleanup());

describe('lost moth 404',()=>{
  it('returns to the correct Pages root and hides the terminal initially',()=>{
    render(<NotFound home="/mof-oracle"/>);
    expect(screen.getByText('The lamp you seek has gone dark.')).toBeTruthy();
    expect(screen.getByRole('link',{name:'Return to the night sky'}).getAttribute('href')).toBe('/mof-oracle/');
    expect(screen.queryByRole('log')).toBeNull();
    fireEvent.click(screen.getByRole('button',{name:'Investigate a suspicious blinking star'}));
    expect(screen.getByRole('log')).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:'Close terminal'}));
    expect(screen.queryByRole('log')).toBeNull();
  });
  it('unlocks only a fictional moth after the complete harmless flow, not on arbitrary input',()=>{
    render(<NotFound/>);
    fireEvent.click(screen.getByRole('button',{name:'Investigate a suspicious blinking star'}));
    const input=screen.getByRole('textbox');
    fireEvent.change(input,{target:{value:'scan https://example.com'}});
    fireEvent.click(screen.getByRole('button',{name:'Run command'}));
    expect(screen.getByText(/not a toy command/)).toBeTruthy();
    fireEvent.change(input,{target:{value:'cat report.txt'}});fireEvent.click(screen.getByRole('button',{name:'Run command'}));
    expect(screen.queryByRole('heading',{name:'Ethical hacker mof'})).toBeNull();
    for(const cmd of ['cat scope.txt','cat inventory.txt','cat evidence.txt','cat report.txt']){fireEvent.change(input,{target:{value:cmd}});fireEvent.click(screen.getByRole('button',{name:'Run command'}));}
    expect(screen.getByRole('heading',{name:'Ethical hacker mof'})).toBeTruthy();
    expect(screen.getByText(/she has no fingers/)).toBeTruthy();
  });
});
