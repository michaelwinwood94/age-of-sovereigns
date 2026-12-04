import {createServer} from 'node:http';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {resolve,dirname,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const base=resolve(dirname(fileURLToPath(import.meta.url)),'../dist/web');
if(!existsSync(resolve(base,'index.html'))){console.error('Run node scripts/build.mjs first.');process.exit(1)}
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json'};
createServer((req,res)=>{try{const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);if(path.startsWith('/api/')){res.writeHead(503,{'Content-Type':'application/json'});return res.end(JSON.stringify({error:'Multiplayer requires the hosted game.'}))}const f=resolve(base,'.'+(path==='/'?'/index.html':path));if(!f.startsWith(base+sep)||!existsSync(f)||!statSync(f).isFile()){res.writeHead(404);return res.end('Not found')}res.writeHead(200,{'Content-Type':types[extname(f)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(readFileSync(f))}catch{res.writeHead(400);res.end('Bad request')}}).listen(8080,'127.0.0.1',()=>console.log('Offline local game: http://localhost:8080'));
