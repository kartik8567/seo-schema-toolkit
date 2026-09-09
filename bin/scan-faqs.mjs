import fs from 'fs';
import path from 'path';
import { LIVE, handles as readHandles } from './_paths.mjs';
const courses = readHandles(fs);
for(const h of courses){
  if(!fs.existsSync(path.join(LIVE, `${h}.html`))) { console.log('MISSING', h); continue; }
  const html=fs.readFileSync(path.join(LIVE, `${h}.html`),'utf8');
  const body=html.replace(/<script[\s\S]*?<\/script>/gi,'').replace(/<style[\s\S]*?<\/style>/gi,'');
  // find <summary> or faq-ish question elements
  const sums=[...body.matchAll(/<summary[^>]*>([\s\S]*?)<\/summary>/gi)].map(m=>m[1].replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim()).filter(Boolean);
  const qClass=[...body.matchAll(/class="[^"]*(?:faq|question|accordion)[^"]*"[^>]*>([\s\S]{0,160}?)</gi)].map(m=>m[1].replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim()).filter(s=>s.length>12&&s.includes('?'));
  const anyQ=[...new Set([...sums,...qClass])].filter(s=>s.includes('?'));
  console.log(`\n### ${h}  — <summary>:${sums.length}  question-like:${anyQ.length}`);
  anyQ.slice(0,12).forEach(q=>console.log('   Q: '+q.slice(0,110)));
}
