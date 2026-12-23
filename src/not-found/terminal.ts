/**
 * Finite, entirely fictional case-file viewer. Only fixed commands and virtual
 * filenames are accepted; no process execution, real files, targets or network.
 */
export interface TerminalState {
  stage: 0 | 1 | 2 | 3;
  unlocked: boolean;
  lines: string[];
}

const welcome = [
  'mof@void:/case mounted read-only.',
  'Target: the VOID. Network interface: absent. Fingers: 0.',
  'Type ls, help, or cat readme.txt.',
];

const files = ['readme.txt','scope.txt','inventory.txt','evidence.txt','report.txt'] as const;
const aliases: Record<string,string> = {
  'readme':'readme', 'readme.txt':'readme',
  'scope':'scope','scope.txt':'scope',
  'inventory':'scan','inventory.txt':'scan',
  'evidence':'inspect','evidence.txt':'inspect',
  'report':'report','report.txt':'report',
  '.mof':'mof',
};

function box(title:string,lines:string[]):string {
  const width=52, inner=width-4, border='+'+'-'.repeat(width-2)+'+';
  const fit=(line:string)=>line.length<=inner?[line]:line.match(new RegExp('.{1,'+inner+'}','g'))??[''];
  return [border,'| '+title.padEnd(inner)+' |',border,...lines.flatMap(line=>fit(line).map(x=>'| '+x.padEnd(inner)+' |')),border].join('\n');
}

export function initialTerminal(): TerminalState {
  return {stage:0,unlocked:false,lines:[...welcome]};
}

export function runTerminal(previous:TerminalState, input:string):TerminalState {
  const cmd=input.trim().toLowerCase().replace(/\s+/g,' ');
  if(!cmd) return previous;
  if(cmd==='clear') return {...previous,lines:[...welcome]};
  let stage=previous.stage, unlocked=previous.unlocked;
  let output:string[];
  // Virtual file lookups only: no parsing of arbitrary paths or shell syntax.
  const cat=/^cat ([a-z.]+)$/.exec(cmd);
  const action=cat?aliases[cat[1]]:cmd;
  switch(action){
    case 'help':
      output=[[
        'available commands:',
        '  ls                  list virtual case files',
        '  ls -a               include hidden files',
        '  cat <file>          read a virtual case note',
        '  pwd                 show the fictional path',
        '  whoami              identify the operator',
        '  clear               clear the terminal',
        '  exit                close the terminal',
        '',
        'aliases: scope | scan | inspect | report',
        'hint: read files in case order.',
      ].join('\n')];
      break;
    case 'ls':
    case 'ls -a':
      output=[[...files,...(cmd==='ls -a'&&unlocked?['.mof']:[])].join('   ')];
      break;
    case 'pwd':
      output=['/home/mof/void/case'];
      break;
    case 'whoami':
      output=['mof@void — ethical hacker in spirit, antennae in practice.'];
      break;
    case 'readme':
      output=[box('README.TXT · MISSING LAMP CASE',[
        '       [   ?   ]',
        '          |',
        '      [ void ]',
        '          |',
        '       (mof)',
        '',
        'All case files and results are fictional.',
        'Start with scope.txt; then inventory.txt,',
        'evidence.txt, and report.txt.',
        'No network, no processes, no real targets.',
      ])];
      break;
    case 'scope':
      stage=Math.max(stage,1) as TerminalState['stage'];
      output=[box('SCOPE.TXT · AUTHORIZATION',[
        '   [moth council] --> [approved]',
        '                          |',
        '                      [ void ]',
        '',
        'Target: one imaginary lamp in the void.',
        'External systems: permanently out of scope.',
        'Authorization: approved by the moth council.',
      ])];
      break;
    case 'scan':
      if(stage<1){output=['Scope first. Even a moth needs authorization. Try cat scope.txt.'];break;}
      stage=Math.max(stage,2) as TerminalState['stage'];
      output=[box('INVENTORY.TXT · SIMULATED DISCOVERY',[
        '    [mof] ---- nothing ---- [void]',
        '',
        'Hosts ........... 0',
        'Services ........ 0',
        'Lamps ........... 0',
        'Moths ........... suspiciously 1',
        '',
        'Next: cat evidence.txt',
      ])];
      break;
    case 'inspect':
      if(stage<2){output=['No imaginary inventory to inspect yet. Try cat inventory.txt.'];break;}
      stage=3;
      output=[box('EVIDENCE.TXT · CASE NOTES',[
        '     (\\ /)       [ absence ]',
        '     (o o)  <--  lamp-shaped void',
        '      \\/',
        '',
        'E-001: one lamp-shaped absence.',
        'E-002: a pair of fuzzy antennae.',
        'No systems or vulnerabilities exist here.',
        'The specimen is waiting for your report.',
      ])];
      break;
    case 'report':
      if(stage<3){output=['Insufficient evidence. Scope, scan and inspect the imaginary exercise first.'];break;}
      unlocked=true;
      output=[box('REPORT.TXT · FINAL ASSESSMENT',[
        '   [scope] -> [evidence] -> [report]',
        '   [authorization checked]       [OK]',
        '   [real network activity]      [0]',
        '',
        'Risk: 0. No systems touched.',
        'Critical shortage of fingers: confirmed.',
        'A hidden file just appeared. Try ls -a.',
      ]),'MOF{NO_FINGERS_NO_DRAMA}'];
      break;
    case 'mof':
      output=unlocked?[box('.MOF · SECRET VISITOR',[
        '        \\   /',
        '     .- (o o) -.',
        '    (   /_|_\\   )',
        '     `-.___.-`',
        '',
        'Certified Fingerless Professional.',
        'MOF{NO_FINGERS_NO_DRAMA}',
      ])]:['cat: .mof: no such virtual file'];
      break;
    default:
      output=['That is not a toy command. Only the exact words in help and known virtual filenames are accepted.'];
  }
  return {stage,unlocked,lines:[...previous.lines,'mof@void:~$ '+input.slice(0,100),...output].slice(-100)};
}

export function normalizeHomePath(path:string):string {
  const trimmed=path.trim().replace(/\/+$/,'');
  if(!trimmed)return '/';
  if(!/^\/(?:[A-Za-z0-9._~-]+\/)*[A-Za-z0-9._~-]+$/.test(trimmed))return '/';
  if(trimmed.split('/').some(part=>part==='.'||part==='..'))return '/';
  return trimmed+'/';
}
