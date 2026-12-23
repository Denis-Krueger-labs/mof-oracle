import { describe,expect,it } from 'vitest';
import { initialTerminal, runTerminal, normalizeHomePath } from '../src/not-found/terminal';

describe('the fingerless moth’s local game',()=>{
  it('requires an explicitly scoped imaginary exercise before fictional results',()=>{
    let s=initialTerminal();
    s=runTerminal(s,'scan');
    expect(s.stage).toBe(0);
    s=runTerminal(s,'scope');expect(s.stage).toBe(1);
    s=runTerminal(s,'scan');expect(s.stage).toBe(2);
    s=runTerminal(s,'report');expect(s.unlocked).toBe(false);
    s=runTerminal(s,'inspect');expect(s.stage).toBe(3);
    s=runTerminal(s,'report');expect(s.unlocked).toBe(true);
    expect(s.lines.join(' ')).toContain('MOF{NO_FINGERS_NO_DRAMA}');
  });
  it('never accepts commands with targets or arguments, including URLs and shell syntax',()=>{
    const s=runTerminal(initialTerminal(),'scope');
    for(const text of ['scan https://example.com','scan 127.0.0.1','scan; report','curl https://example.com','<script>alert(1)</script>','report && scan']){
      const after=runTerminal(s,text);expect(after.stage).toBe(s.stage);expect(after.unlocked).toBe(false);
      expect(after.lines.at(-1)).toContain('not a toy command');
    }
  });
  it('forgives extra spaces inside a known command',()=>{
    expect(runTerminal(initialTerminal(),'cat   scope.txt').stage).toBe(1);
  });
  it('allows clearing the transcript without losing progress',()=>{
    const s=runTerminal(initialTerminal(),'scope');
    const t=runTerminal(s,'clear');expect(t.stage).toBe(1);expect(t.lines.length).toBeLessThan(s.lines.length);
  });
  it('normalizes GitHub Pages base paths and rejects external destinations',()=>{
    expect(normalizeHomePath('')).toBe('/');
    expect(normalizeHomePath('/mof-oracle')).toBe('/mof-oracle/');
    expect(normalizeHomePath('/mof-oracle/')).toBe('/mof-oracle/');
    expect(normalizeHomePath('//evil.example')).toBe('/');
    expect(normalizeHomePath('https://evil.example')).toBe('/');
    expect(normalizeHomePath('/../evil')).toBe('/');
  });
});

describe('portfolio-inspired virtual file viewer',()=>{
  it('lists files, prints ASCII case notes, and accepts only known virtual file names',()=>{
    let s=initialTerminal();
    s=runTerminal(s,'ls');
    expect(s.lines.join('\n')).toContain('scope.txt');
    s=runTerminal(s,'pwd');expect(s.lines.join('\n')).toContain('/home/mof/void');
    s=runTerminal(s,'cat scope.txt');expect(s.stage).toBe(1);expect(s.lines.at(-1)).toMatch(/\+-+\+/);
    s=runTerminal(s,'cat inventory');expect(s.stage).toBe(2);
    s=runTerminal(s,'cat evidence.txt');expect(s.stage).toBe(3);
    s=runTerminal(s,'cat report');expect(s.unlocked).toBe(true);
    s=runTerminal(s,'ls -a');expect(s.lines.join('\n')).toContain('.mof');
    s=runTerminal(s,'cat .mof');expect(s.lines.join('\n')).toContain('NO_FINGERS_NO_DRAMA');
  });
  it('never accesses outside the synthetic filesystem',()=>{
    let s=initialTerminal();
    for(const input of ['cat /etc/passwd','cat ../../scope.txt','cat scope.txt; scan','cat https://example.com','ls /']){
      s=runTerminal(s,input);
      expect(s.stage).toBe(0);
      expect(s.unlocked).toBe(false);
    }
  });
});
