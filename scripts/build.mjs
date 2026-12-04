import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>readFileSync(join(root,p),'utf8');
const original=read('backup/v0.3.4/worker.js'),start=original.indexOf('const files=')+12,end=original.indexOf(';\n',start);
const files=JSON.parse(original.slice(start,end));
files['/']={mime:'text/html; charset=utf-8',data:read('src/index.html')};
const version=files['/'].data.match(/V(\d+\.\d+\.\d+)/)?.[1]||'development';
for(const name of ['engine','world','advanced','systems','strategy','holdings','client','sw'])files['/'+name+'.js']={mime:'application/javascript; charset=utf-8',data:read('src/'+name+'.js')};
const manifest=JSON.parse(files['/manifest.webmanifest'].data);manifest.name='Age of Sovereigns';files['/manifest.webmanifest'].data=JSON.stringify(manifest);
files['/health.json']={mime:'application/json',data:JSON.stringify({version,settlements:500,buildings:28,units:18,automation:23,players:3})};
for(const [path,value] of Object.entries(files)){const file=join(root,'dist','web',path==='/'?'index.html':path.slice(1));mkdirSync(dirname(file),{recursive:true});writeFileSync(file,value.binary?Buffer.from(value.data,'base64'):value.data)}
const engine=['engine','world','advanced','systems','strategy','holdings','pvp','room','server'].map(n=>read('src/'+n+'.js')).join('\n');
const handler='export default {async fetch(request,env){const p=new URL(request.url).pathname;if(p.startsWith("/api/room/"))return campaignAPI(request,env);const f=files[p==="/index.html"?"/":p];if(!["GET","HEAD"].includes(request.method))return new Response("Method not allowed",{status:405});if(!f)return new Response("Not found",{status:404});const data=f.binary?Uint8Array.from(atob(f.data),x=>x.charCodeAt(0)):f.data;return new Response(request.method==="HEAD"?null:data,{headers:{"Content-Type":f.mime,"Cache-Control":f.binary?"public, max-age=86400":"no-cache","X-Content-Type-Options":"nosniff"}})}}';
writeFileSync(join(root,'dist','worker.mjs'),'const files='+JSON.stringify(files)+';\n'+engine+'\n'+handler);
console.log('Built Age of Sovereigns '+version+' — '+Object.keys(files).length+' web files in dist/web and dist/worker.mjs');
