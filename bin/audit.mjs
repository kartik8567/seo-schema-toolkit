import fs from 'fs';
import path from 'path';
import { LIVE, OUT, handles as readHandles } from './_paths.mjs';
const handles = readHandles(fs);
const rows=[];
for(const h of handles){
  const p=path.join(LIVE, `${h}.html`);
  if(!fs.existsSync(p)) { rows.push({h,err:'missing'}); continue; }
  const html=fs.readFileSync(p,'utf8');
  const head=(html.match(/<head[\s\S]*?<\/head>/i)||[''])[0];
  const g=(re,s=head)=>{const m=s.match(re);return m?m[1].trim():'';};
  const title=g(/<title>([\s\S]*?)<\/title>/i);
  const desc=g(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i);
  const canon=g(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']*)["']/i);
  const ogImg=g(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']*)["']/i);
  const ogType=g(/<meta[^>]*property=["']og:type["'][^>]*content=["']([^"']*)["']/i);
  const robots=g(/<meta[^>]*name=["']robots["'][^>]*content=["']([^"']*)["']/i);
  // ld+json
  const lds=[...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  const types=new Set(); let faqCount=0;
  for(const m of lds){
    let d; try{d=JSON.parse(m[1].trim());}catch(e){continue;}
    const walk=(o,dep=0)=>{ if(!o||typeof o!=='object'||dep>5) return;
      if(Array.isArray(o)){o.forEach(x=>walk(x,dep+1));return;}
      if(o['@type']) types.add([].concat(o['@type']).join('/'));
      if(o['@type']==='FAQPage') faqCount += (o.mainEntity||[]).length;
      for(const k in o) walk(o[k],dep+1); };
    walk(d);
  }
  const body=html.replace(/<script[\s\S]*?<\/script>/gi,'').replace(/<style[\s\S]*?<\/style>/gi,'');
  const h1s=[...body.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map(m=>m[1].replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim());
  const h2s=[...body.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].length;
  const h3s=[...body.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/gi)].length;
  const text=body.replace(/<[^>]*>/g,' ').replace(/&[a-z]+;/gi,' ').replace(/\s+/g,' ').trim();
  const words=text.split(' ').length;
  const intLinks=new Set([...html.matchAll(/href=["'](\/[^"'#?]*)/g)].map(m=>m[1])).size;
  const imgs=[...body.matchAll(/<img[^>]*>/gi)];
  const imgNoAlt=imgs.filter(i=>!/alt=["'][^"']+["']/.test(i[0])).length;
  rows.push({h,title,tLen:title.length,desc,dLen:desc.length,canon:canon?'Y':'NO',ogImg:ogImg?'Y':'NO',ogType,robots,
    types:[...types].sort().join(','),faqCount,h1:h1s[0]||'',h1n:h1s.length,h2s,h3s,words,intLinks,imgs:imgs.length,imgNoAlt});
}
fs.mkdirSync(OUT,{recursive:true});
fs.writeFileSync(path.join(OUT,'audit.json'),JSON.stringify(rows,null,1));
// print table
const pad=(s,n)=>String(s??'').slice(0,n).padEnd(n);
console.log(pad('HANDLE',46)+pad('tLen',5)+pad('dLen',5)+pad('CAN',4)+pad('OGI',4)+pad('FAQ',4)+pad('H1',3)+pad('H2',4)+pad('WORDS',7)+pad('LINK',5)+pad('NOALT',6)+'SCHEMA TYPES');
console.log('-'.repeat(170));
for(const r of rows){
  console.log(pad(r.h,46)+pad(r.tLen,5)+pad(r.dLen,5)+pad(r.canon,4)+pad(r.ogImg,4)+pad(r.faqCount,4)+pad(r.h1n,3)+pad(r.h2s,4)+pad(r.words,7)+pad(r.intLinks,5)+pad(r.imgNoAlt,6)+(r.types||'—'));
}
console.log('\n\n===== AGGREGATES =====');
const has=t=>rows.filter(r=>(r.types||'').includes(t)).length;
console.log('Pages total:',rows.length);
console.log('With Course schema:',has('Course'));
console.log('With FAQPage:',has('FAQPage'));
console.log('With BreadcrumbList:',has('BreadcrumbList'));
console.log('With AggregateRating:',has('AggregateRating'));
console.log('With Organization:',has('Organization'));
console.log('With VideoObject:',has('VideoObject'));
console.log('With ANY ld+json:',rows.filter(r=>r.types).length);
console.log('Missing og:image:',rows.filter(r=>r.ogImg==='NO').length);
console.log('Title >60 chars:',rows.filter(r=>r.tLen>60).length);
console.log('Title <30 chars:',rows.filter(r=>r.tLen<30).length);
console.log('Desc >160 chars:',rows.filter(r=>r.dLen>160).length);
console.log('Desc <70 chars:',rows.filter(r=>r.dLen<70).length);
console.log('Multiple/zero H1:',rows.filter(r=>r.h1n!==1).length);
console.log('Thin (<800 words):',rows.filter(r=>r.words<800).length);
console.log('Images missing alt (total):',rows.reduce((a,b)=>a+(b.imgNoAlt||0),0));
