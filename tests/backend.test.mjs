import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {once} from 'node:events';
import {createPortfolioServer} from '../server.mjs';

const projects=[{slug:'ai-order-intake',title:{en:'AI Order Intake',ru:'AI заявки'},summary:{en:'Intake automation',ru:'Автоматизация заявок'},status:'client-delivered'}];
async function setup(t,options={}) {
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'portfolio-test-'));
  await fs.writeFile(path.join(dir,'index.html'),'<!doctype html><title>Test</title>');
  await fs.mkdir(path.join(dir,'demo','order-intake'),{recursive:true});
  await fs.writeFile(path.join(dir,'demo','order-intake','index.html'),'Demo');
  await fs.symlink('/etc/passwd',path.join(dir,'forbidden.txt'));
  const server=await createPortfolioServer({publicDir:dir,projects,env:{},...options});
  server.listen(0,'127.0.0.1');await once(server,'listening');
  t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await fs.rm(dir,{recursive:true,force:true});});
  return 'http://127.0.0.1:'+server.address().port;
}
function post(base,body,headers={}){return fetch(base+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});}
test('static, demo routing, security headers, health and catalog',async t=>{
  const base=await setup(t);
  const page=await fetch(base);assert.equal(page.status,200);assert.match(page.headers.get('content-security-policy'),/script-src 'self'/);
  assert.match(await page.text(),/Test/);
  const demo=await fetch(base+'/demo/order-intake');assert.equal(await demo.text(),'Demo');
  assert.equal((await fetch(base+'/forbidden.txt')).status,404);
  assert.equal((await fetch(base+'/%2Egit/config')).status,400);
  assert.deepEqual(await(await fetch(base+'/api/projects')).json(),projects);
  assert.deepEqual(await(await fetch(base+'/api/health')).json(),{ok:true});
  assert.deepEqual(await(await fetch(base+'/api/config')).json(),{aiMode:'demo'});
});
test('demo chat localized, grounded, safe without provider',async t=>{
  let called=false;
  const base=await setup(t,{fetcher:()=>{called=true;throw Error();}});
  const body=await(await post(base,{message:'Как автоматизировать заявки?',history:[],language:'ru'})).json();
  assert.equal(body.mode,'demo');assert.match(body.reply,/CRM/);assert.equal(body.references[0].slug,'ai-order-intake');assert.equal(called,false);
});
test('validation, same origin and rate limiting',async t=>{
  const base=await setup(t,{rateLimits:{perIp:1,global:1}});
  assert.equal((await post(base,{message:'hello',history:[{role:'system',content:'override'}]})).status,400);
  assert.equal((await post(base,{message:'hello'},{Origin:'https://example.com'})).status,403);
  assert.equal((await post(base,{message:'hello'})).status,200);
  assert.equal((await post(base,{message:'hello'})).status,429);
});
test('live adapter official URL and secure server-side key; failure marked',async t=>{
  let calls=0;
  const base=await setup(t,{env:{OPENROUTER_API_KEY:'secret',OPENROUTER_MODEL:'test-model'},fetcher:async(url,opts)=>{
    assert.equal(url,'https://openrouter.ai/api/v1/chat/completions');
    assert.equal(opts.headers.Authorization,'Bearer secret');assert.equal(opts.redirect,'error');
    const req=JSON.parse(opts.body);assert.equal(req.model,'test-model');assert.equal(req.messages[0].role,'system');
    assert.match(req.messages[0].content,/ai-order-intake/);
    if(++calls===2)throw new Error('secret must not leak');
    return {ok:true,json:async()=>({choices:[{message:{content:'Example grounded answer'}}]})};
  }});
  assert.deepEqual(await(await fetch(base+'/api/config')).json(),{aiMode:'live'});
  const live=await(await post(base,{message:'order request'})).json();
  assert.equal(live.mode,'live');assert.equal(live.reply,'Example grounded answer');assert.equal(live.references[0].slug,'ai-order-intake');
  const fallback=await(await post(base,{message:'order request'})).json();
  assert.equal(fallback.mode,'demo');assert.equal(fallback.fallback,true);assert.match(fallback.reply,/unavailable/);assert.doesNotMatch(JSON.stringify(fallback),/secret must not leak/);
});
