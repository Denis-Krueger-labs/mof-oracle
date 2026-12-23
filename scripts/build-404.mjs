import { build } from 'esbuild';
import { readFile,writeFile,mkdir } from 'node:fs/promises';

// Inline the 404 bundle so GitHub Pages can serve it at arbitrary missing
// nested paths without trying to load assets relative to that missing URL.
const raw=process.env.MOF_PAGES_BASE_PATH??'/';
const cleaned=raw.trim().replace(/\/+$/,'');
const home=cleaned&&/^\/(?:[A-Za-z0-9._~-]+\/)*[A-Za-z0-9._~-]+$/.test(cleaned)&&!cleaned.split('/').some(x=>x==='.'||x==='..')?cleaned+'/':'/';
const result=await build({
  entryPoints:['src/not-found/entry.tsx'],bundle:true,format:'iife',platform:'browser',target:'es2022',
  jsx:'automatic',write:false,outdir:'dist/.404-bundle',minify:true,legalComments:'none',
  define:{'process.env.NODE_ENV':'"production"',__MOF_HOME__:JSON.stringify(home)},
});
const js=result.outputFiles.find(f=>f.path.endsWith('.js'))?.text;
const css=result.outputFiles.find(f=>f.path.endsWith('.css'))?.text;
if(!js||!css) throw new Error('404 JS or CSS bundle missing');
let html=await readFile('404.html','utf8');
html=html.replace('</head>',()=>'<style>'+css.replace(/<\/style/gi,'<\\/style')+'</style></head>')
  .replace('<script type="module" src="/src/not-found/entry.tsx"></script>',()=>'<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>')
  .replace('<a href="/">Return home</a>','<a href="'+home+'">Return home</a>');
await mkdir('dist',{recursive:true});
await writeFile('dist/404.html',html);
console.log('Built self-contained dist/404.html (home: '+home+')');
