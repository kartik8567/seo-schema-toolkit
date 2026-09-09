import fs from 'fs';
import path from 'path';
import { LIVE, OUT, handles as readHandles } from './_paths.mjs';
const pages = readHandles(fs);
const strip=s=>s.replace(/<svg[\s\S]*?<\/svg>/gi,'').replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&nbsp;/g,' ').replace(/&#39;|&rsquo;/g,"'").replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/\s+/g,' ').trim();
const out={};
for(const p of pages){
  const f=path.join(LIVE, `${p}.html`);
  if(!fs.existsSync(f)){console.log('MISSING',p);continue;}
  const h=fs.readFileSync(f,'utf8');
  // isolate the FAQ section
  const sec=h.match(/<section[^>]*id=["'][^"']*faq[^"']*["'][\s\S]*?<\/section>/i);
  const scope=sec?sec[0]:h;
  const items=[...scope.matchAll(/<details[^>]*class="[^"]*faq[^"]*"[^>]*>\s*<summary[^>]*>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/gi)];
  const qa=items.map(m=>({q:strip(m[1]),a:strip(m[2])})).filter(x=>x.q.length>5&&x.a.length>20);
  out[p]=qa;
  console.log(`${p}: ${qa.length} Q&A`);
}
fs.mkdirSync(OUT,{recursive:true});
fs.writeFileSync(path.join(OUT,'faqs.json'),JSON.stringify(out,null,1));
const total=Object.values(out).reduce((a,b)=>a+b.length,0);
console.log('\nTOTAL Q&A EXTRACTED:',total);
console.log('\n--- sample: ' + (pages[0]||'none') + ' ---');
(out[pages[0]]||[]).slice(0,3).forEach(x=>console.log(' Q: '+x.q+'\n A: '+x.a.slice(0,150)+'...\n'));
