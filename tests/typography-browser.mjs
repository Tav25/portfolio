import {createPortfolioServer} from '../server.mjs';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const server=await createPortfolioServer({env:{},rateLimits:{perIp:100,global:100}});
const output=process.env.BROWSER_TEST_OUTPUT||'./browser-test-output';
await fs.mkdir(output,{recursive:true});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE_PATH?{executablePath:process.env.BROWSER_EXECUTABLE_PATH}:{}),...(process.env.BROWSER_TEST_ARGS?{args:JSON.parse(process.env.BROWSER_TEST_ARGS)}:{})});
const page=await browser.newPage({bypassCSP:true,viewport:{width:1487,height:1058}});
const report={browser:await browser.version(),checks:[],violations:[],errors:[]};
page.on('pageerror',e=>report.errors.push(e.message));
const paths=['/','/demo/order-intake','/demo/operations','/demo/gem-puzzle'];
const spacing='*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}';
async function measure(path,lang,width,root=16,expanded=false){
 await page.setViewportSize({width,height:900});
 await page.goto(base+path,{waitUntil:'networkidle'});
 if(path==='/'){
  await page.locator('.project-card').first().waitFor();
  if(await page.locator('html').getAttribute('lang')!==lang)await page.locator('#locale').click();
 }
 if(root!==16)await page.evaluate(size=>document.documentElement.style.fontSize=size+'px',root);
 if(expanded)await page.addStyleTag({content:spacing});
 const metrics=await page.evaluate(()=>{
  const ignored='.preview-body,.preview-shot,.mini-head,.sr-only,.skip,svg,[hidden]';
  let min=Infinity,small=[],clipped=[];
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  for(let n; n=walker.nextNode();){
   if(!n.textContent.trim())continue;
   const el=n.parentElement;if(el.closest(ignored)||!el.getClientRects().length)continue;
   const styles=getComputedStyle(el);if(styles.visibility==='hidden'||styles.display==='none')continue;
   const f=parseFloat(styles.fontSize);min=Math.min(min,f);
   if(f<14*parseFloat(getComputedStyle(document.documentElement).fontSize)/16-.1)small.push([n.textContent.trim().slice(0,40),f]);
   const range=document.createRange();range.selectNodeContents(n);
   for(const rect of range.getClientRects()){
    if(rect.x<-.5||rect.right>innerWidth+.5)clipped.push(n.textContent.trim().slice(0,40));
   }
  }
  return {width:innerWidth,scroll:document.documentElement.scrollWidth,min,small,clipped};
 });
 const check={path,lang,width,root,expanded,...metrics};report.checks.push(check);
 if(metrics.scroll>width+1||metrics.small.length||metrics.clipped.length)report.violations.push(check);
}
try{
 for(const lang of ['en','ru']){
  for(const w of [1487,1280,1024,768,390,320])await measure('/',lang,w);
  await measure('/',lang,740,32);
  await measure('/',lang,320,16,true);
  await page.locator('.project-card .link-btn').first().click();
  assert.ok(await page.locator('#case-dialog').isVisible());
  assert.ok(await page.locator('#case-dialog').evaluate(d=>d.scrollWidth<=d.clientWidth+1),'case dialog under text spacing');
  await page.keyboard.press('Escape');
 }
 for(const path of paths.slice(1)){
  for(const w of [1280,768,390,320])await measure(path,'en',w);
  await measure(path,'en',740,32);
  await measure(path,'en',320,16,true);
 }
 if(process.env.AXE_PATH){
  const axe=await fs.readFile(process.env.AXE_PATH,'utf8');
  report.axe=[];
  for(const path of paths){
   await page.setViewportSize({width:1280,height:900});await page.goto(base+path,{waitUntil:'networkidle'});
   await page.evaluate(axe);
   const audit=await page.evaluate(()=>axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}));
   report.axe.push({path,violations:audit.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})),incomplete:audit.incomplete.map(x=>({id:x.id,nodes:x.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))});
  }
 }
 assert.equal(report.errors.length,0);
 if(report.axe)assert.equal(report.axe.reduce((n,x)=>n+x.violations.length,0),0,'Automated axe violations');
 assert.equal(report.violations.length,0,JSON.stringify(report.violations));
}finally{
 await fs.writeFile(output+'/typography-result.json',JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({checks:report.checks.length,violations:report.violations,axe:report.axe,errors:report.errors},null,2));
 await browser.close();await new Promise(r=>server.close(r));
}
