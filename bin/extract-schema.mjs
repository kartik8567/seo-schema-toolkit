import fs from 'fs';
import path from 'path';
import { LIVE } from './_paths.mjs';
const arg = process.argv[2];
if (!arg) { console.error('usage: node bin/extract-schema.mjs <handle|path-to.html>'); process.exit(1); }
const file = fs.existsSync(arg) ? arg : path.join(LIVE, arg.endsWith('.html') ? arg : `${arg}.html`);
const h = fs.readFileSync(file,'utf8');
const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
let m, n=0;
const want = new Set(['Course','CourseInstance','AggregateRating','BreadcrumbList','Offer','EducationalOrganization','Organization']);
while((m = re.exec(h))){
  n++;
  let d; try { d = JSON.parse(m[1].trim()); } catch(e){ continue; }
  const items = Array.isArray(d) ? d : [d];
  for(const it of items){
    const walk = (o,depth=0)=>{
      if(!o || typeof o!=='object') return;
      if(o['@type'] && want.has(o['@type'])){
        console.log('=== '+o['@type']+' ===');
        console.log(JSON.stringify(o,null,1).slice(0,1800));
      }
      if(o['@type']==='FAQPage'){
        const q=o.mainEntity||[];
        console.log('=== FAQPage: '+q.length+' questions ===');
        q.slice(0,10).forEach(x=>console.log('   Q: '+x.name));
      }
      for(const k in o){ if(typeof o[k]==='object' && depth<3) walk(o[k],depth+1); }
    };
    walk(it);
  }
}
console.log('TOTAL LD BLOCKS: '+n);
