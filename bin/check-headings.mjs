import fs from 'fs';
import path from 'path';
import { LIVE, handles as readHandles } from './_paths.mjs';
const handles = readHandles(fs);
console.log('=== RENDERED TITLE vs H1s ===\n');
const limit = Number(process.argv[2]) || handles.length;
for(const h of handles.slice(0, limit)){
  const html=fs.readFileSync(path.join(LIVE, `${h}.html`),'utf8');
  const t=(html.match(/<title>([\s\S]*?)<\/title>/i)||['',''])[1].trim();
  const body=html.replace(/<script[\s\S]*?<\/script>/gi,'').replace(/<style[\s\S]*?<\/style>/gi,'');
  const h1s=[...body.matchAll(/<h1([^>]*)>([\s\S]*?)<\/h1>/gi)].map(m=>({attr:m[1].trim().slice(0,90),txt:m[2].replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim().slice(0,80)}));
  console.log(`[${h}]`);
  console.log(`  TITLE(${t.length}): ${t}`);
  h1s.forEach((x,i)=>console.log(`  H1#${i+1} <h1 ${x.attr}> :: "${x.txt}"`));
  console.log('');
}
