import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {aiMode,chatReply} from './src/chat.mjs';

const ROOT=path.dirname(fileURLToPath(import.meta.url));
const MAX_BODY=20_000;
const MIME={
  '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8',
  '.json':'application/json; charset=utf-8','.svg':'image/svg+xml',
  '.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp',
  '.ico':'image/x-icon','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8',
};
const SECURITY={
  'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; object-src 'none'",
  'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
  'X-Frame-Options':'DENY','Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=()',
  'Cross-Origin-Resource-Policy':'same-origin'
};
class HttpError extends Error{constructor(status,message){super(message);this.status=status;}}
function json(res,status,body,extra={}) {
  const data=Buffer.from(JSON.stringify(body));
  res.writeHead(status,{...SECURITY,'Content-Type':'application/json; charset=utf-8','Content-Length':data.length,'Cache-Control':'no-store',...extra});
  res.end(data);
}
function getPath(req) {
  // Before URL normalization, reject traversal, slash/backslash encoding, control chars.
  const raw=req.url.split('?')[0];
  let decoded;
  try {decoded=decodeURIComponent(raw);}catch{throw new HttpError(400,'Invalid path');}
  if(!decoded.startsWith('/')||decoded.startsWith('//')||/[\\\x00-\x1f\x7f]/.test(decoded)||decoded.split('/').some(s=>s==='.'||s==='..'||s.startsWith('.')))throw new HttpError(400,'Invalid path');
  return decoded;
}
function ensureSameOrigin(req) {
  if(req.headers['sec-fetch-site']==='cross-site')throw new HttpError(403,'Cross-origin request rejected');
  if(req.headers.origin) {
    let source;
    try{source=new URL(req.headers.origin);}catch{throw new HttpError(403,'Cross-origin request rejected');}
    if(!['http:','https:'].includes(source.protocol)||source.host!==req.headers.host) throw new HttpError(403,'Cross-origin request rejected');
  }
}
function createLimiter({perIp=24,global=100,windowMs=60*60*1000,maxIPs=2048}={}) {
  const ips=new Map();
  let globalWindow={count:0,expires:0};
  return (ip)=>{
    const now=Date.now();
    if(globalWindow.expires<=now)globalWindow={count:0,expires:now+windowMs};
    if(globalWindow.count>=global)return false;
    let entry=ips.get(ip);
    if(entry?.expires<=now){ips.delete(ip);entry=undefined;}
    if(!entry) {
      if(ips.size>=maxIPs){for(const [k,v] of ips)if(v.expires<=now)ips.delete(k);}
      if(ips.size>=maxIPs)return false;
      ips.set(ip,entry={count:0,expires:now+windowMs});
    }
    if(entry.count>=perIp)return false;
    ++entry.count;++globalWindow.count;return true;
  };
}

async function parseBody(req) {
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))throw new HttpError(415,'Expected application/json');
  if(Number(req.headers['content-length']||0)>MAX_BODY)throw new HttpError(413,'Message is too large');
  const chunks=[];let n=0;
  try {
    for await(const chunk of req) {
      n+=chunk.length;
      if(n>MAX_BODY)throw new HttpError(413,'Message is too large');
      chunks.push(chunk);
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  }catch(e){if(e instanceof HttpError)throw e;throw new HttpError(400,'Invalid JSON');}
}

function validMessage(x,max){return typeof x==='string'&&x.trim().length>0&&x.length<=max&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(x);}
function validate(body) {
  if(!body||typeof body!=='object'||Array.isArray(body)||!validMessage(body.message,1800))throw new HttpError(400,'Invalid message (1–1800 characters)');
  if(body.language!==undefined&&!['en','ru'].includes(body.language))throw new HttpError(400,'Invalid language');
  const history=body.history??[];
  if(!Array.isArray(history)||history.length>8||history.some(h=>!h||typeof h!=='object'||!['user','assistant'].includes(h.role)||!validMessage(h.content,1800)))throw new HttpError(400,'Invalid history (up to 8 entries)');
  if(history.reduce((n,h)=>n+h.content.length,0)>6000)throw new HttpError(400,'History is too long');
  return {message:body.message.trim(),history:history.map(({role,content})=>({role,content:content.trim()})),language:body.language||'en'};
}
async function loadProjects(file) {
  const items=JSON.parse(await fs.readFile(file,'utf8'));
  if(!Array.isArray(items)||items.some(x=>!x||!/^[-a-z0-9]+$/.test(x.slug)||!x.title))throw new Error('Invalid project catalog');
  return items;
}
async function staticFile(res,req,publicDir,p) {
  let relative=p.slice(1);
  if(!relative)relative='index.html';
  else if(relative==='demo'||relative.endsWith('/')||/^demo\/[a-z\d-]+$/.test(relative)) relative=relative.replace(/\/$/,'')+'/index.html';
  const file=path.resolve(publicDir,relative);
  if(!file.startsWith(publicDir+path.sep))throw new HttpError(400,'Invalid path');
  const type=MIME[path.extname(file).toLowerCase()];
  if(!type)throw new HttpError(404,'Not found');
  let data;
  try{
    // Reject symlinks in path, even those pointing inside public/.
    if(await fs.realpath(file)!==file)throw new Error('Symlink');
    if(!(await fs.stat(file)).isFile())throw new Error('Not a file');
    data=await fs.readFile(file);
  }catch{throw new HttpError(404,'Not found');}
  res.writeHead(200,{...SECURITY,'Content-Type':type,'Content-Length':data.length,'Cache-Control':type.startsWith('text/html')?'no-cache':'public, max-age=300'});
  res.end(req.method==='HEAD'?undefined:data);
}

export async function createPortfolioServer(options={}) {
  const env=options.env||process.env;
  const projects=options.projects??await loadProjects(options.catalogFile||path.join(ROOT,'src','projects.json'));
  const publicDir=await fs.realpath(options.publicDir||path.join(ROOT,'public'));
  const limit=createLimiter(options.rateLimits);
  const server=http.createServer({requestTimeout:20_000,headersTimeout:10_000,maxHeaderSize:8192},async(req,res)=>{
    try{
      const p=getPath(req);
      if(p.startsWith('/api/')) {
        ensureSameOrigin(req);
        if(p==='/api/chat') {
          if(req.method!=='POST')throw new HttpError(405,'Method not allowed');
          const payload=validate(await parseBody(req));
          // Deliberately use the TCP peer, not attacker-controlled forwarded IP headers.
          if(!limit(req.socket.remoteAddress||'unknown')) {json(res,429,{error:'Chat rate limit reached. Try again later.'},{'Retry-After':'3600'});return;}
          if(aiMode(env)==='live' && liveCalls>=4){json(res,429,{error:'Chat is busy. Please retry.'},{'Retry-After':'5'});return;}
          ++liveCalls;
          try {json(res,200,await chatReply(payload,projects,env,options.fetcher));}finally{--liveCalls;}
          return;
        }
        if(req.method!=='GET')throw new HttpError(405,'Method not allowed');
        if(p==='/api/projects'){json(res,200,projects);return;}
        if(p==='/api/config'){json(res,200,{aiMode:aiMode(env)});return;}
        if(p==='/api/health'){json(res,200,{ok:true});return;}
        throw new HttpError(404,'Not found');
      }
      if(!['GET','HEAD'].includes(req.method))throw new HttpError(405,'Method not allowed');
      await staticFile(res,req,publicDir,p);
    }catch(error){
      if(!res.headersSent&&!res.destroyed)json(res,error instanceof HttpError?error.status:500,{error:error instanceof HttpError?error.message:'Internal server error'});
      else res.end();
    }
  });
  let liveCalls=0;
  return server;
}
async function main(){
  const raw=process.env.PORT||'8090';
  if(!/^\d+$/.test(raw)||Number(raw)>65535)throw new Error('Invalid PORT');
  const host=process.env.HOST||'127.0.0.1';
  const server=await createPortfolioServer();
  server.listen(Number(raw),host,()=>console.log(`Portfolio running at http://${host}:${server.address().port}`));
}
if(process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url)main().catch(()=>{console.error('Could not start portfolio. Check environment, port and project catalog.');process.exitCode=1;});
