'use strict';
// The optional local pilot mounts reviewed file types from an isolated staging directory.
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const root = fs.realpathSync(path.resolve(__dirname, '../dist'));
const pilot=require.main===module&&process.argv.includes('--pilot')
  ? fs.realpathSync(path.resolve(__dirname,'../.work/places/preview')) : null;
// Mirror the global production headers, leaving asset revalidation on for development.
const [globalRules,...cacheRules]=fs.readFileSync(path.join(root,'_headers'),'utf8').trim().split(/\r?\n\r?\n/);
const headers=Object.fromEntries(globalRules.split(/\r?\n/).slice(1).map(line=>line.trim().split(/: (.*)$/)));
const caches=cacheRules.map(rule=>rule.split(/\*\s+Cache-Control: /));
const types = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8',
  '.txt':'text/plain; charset=utf-8', '.svg':'image/svg+xml', '.ttf':'font/ttf',
  '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp',
  '.png':'image/png', '.woff2':'font/woff2'
};
function resolveAsset(raw) {
  let name;
  try { name = decodeURIComponent(new URL(raw,'http://127.0.0.1/').pathname); }
  catch { return; }
  if (name === '/') name = '/index.html';
  const parts = name.slice(1).split('/');
  if (parts.some(s => !s || s.startsWith('.') || s.includes('\\') || s.includes(':') || s.includes('\0'))) return;
  const staged=pilot&&/^\/places\/(index\.json|[a-f0-9]{40}(?:-sm)?\.webp)$/.test(name)&&fs.existsSync(path.join(pilot,parts[1]));
  const review=pilot&&/^\/review\.(html|css|js)$/.test(name);
  const base=review?__dirname:staged?pilot:root;
  if(pilot&&name==='/published.json')parts.splice(0,1,'places','index.json');
  let real;
  try { real = fs.realpathSync(staged?path.join(base,parts[1]):path.join(base,...parts)); } catch { return; }
  const stat=fs.statSync(real);
  if (!real.startsWith(base+path.sep) || !stat.isFile()) return;
  return {file:real,name,stat,type:types[path.extname(real).toLowerCase()] || 'application/octet-stream'};
}
function serve(req,res) {
  for (const [name,value] of Object.entries(headers)) res.setHeader(name,value);
  const end = (status,msg) => { res.writeHead(status,{'Content-Type':'text/plain; charset=utf-8'});res.end(msg); };
  if (!['GET','HEAD'].includes(req.method)) {res.setHeader('Allow','GET, HEAD');return end(405,'Tylko GET i HEAD');}
  const asset = resolveAsset(req.url);
  if (!asset) return end(404,'Nie znaleziono pliku');
  res.setHeader('Content-Type',asset.type);
  const cache=process.env.NODE_ENV==='production'&&caches.find(([prefix])=>asset.name.startsWith(prefix));
  res.setHeader('Cache-Control',cache?.[1]||'no-cache');
  const tag='W/"'+asset.stat.size+'-'+asset.stat.mtimeMs+'"';
  res.setHeader('ETag',tag);
  if(req.headers['if-none-match']===tag){res.writeHead(304);return res.end()}
  res.setHeader('Content-Length',asset.stat.size);
  if (req.method==='HEAD') return res.end();
  fs.createReadStream(asset.file).on('error',()=>{
    if (res.headersSent) res.destroy(); else end(500,'Błąd odczytu');
  }).pipe(res);
}
if (require.main===module) {
  const args=process.argv.slice(2);
  const p=args.includes('--port') ? args[args.indexOf('--port')+1]
    : args.find(v=>v.startsWith('--port='))?.slice(7) || process.env.PORT || 4173;
  const port=Number(p);
  if (!Number.isInteger(port) || port<1 || port>65535) throw new Error('Nieprawidłowy port');
  const server=http.createServer(serve);
  server.on('error',err=>{
    console.error(err.code==='EADDRINUSE' ? 'Port jest zajęty. Wybierz inny, np. npm start -- --port '+(port+1) : err.message);
    process.exitCode=1;
  });
  server.listen(port,'127.0.0.1',()=>console.log('Sky Hunters  http://127.0.0.1:'+port+'/   •   Ctrl+C kończy pracę'));
}
module.exports={resolveAsset,serve};
