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
const page=await browser.newPage({viewport:{width:1857,height:905}});
const report={browser:await browser.version(),configurations:[],issues:[],errors:[]};
page.on('pageerror',e=>report.errors.push(e.message));
async function examine(lang,width,filter='all'){
  const metrics=await page.evaluate(()=>{
    const issues=[];
    const grid=document.querySelector('#projects');
    const rects=[];
    const cards=[...grid.querySelectorAll('.project-card')].map((card,index)=>{
      const c=card.getBoundingClientRect(),copy=card.querySelector('.project-copy').getBoundingClientRect(),preview=card.querySelector('.preview').getBoundingClientRect(),body=card.querySelector('.preview-body,.preview-shot').getBoundingClientRect(),links=card.querySelector('.card-links').getBoundingClientRect(),status=card.querySelector('.card-status').getBoundingClientRect(),style=getComputedStyle(card);
      const horizontal=style.flexDirection==='row';
      const natural=(horizontal?Math.max(copy.height,preview.height):copy.height+preview.height+parseFloat(style.gap))+parseFloat(style.paddingTop)+parseFloat(style.paddingBottom)+parseFloat(style.borderTopWidth)+parseFloat(style.borderBottomWidth);
      const rectInside=r=>r.left>=c.left-1&&r.right<=c.right+1&&r.top>=c.top-1&&r.bottom<=c.bottom+1;
      if(c.height-natural>4)issues.push([card.id,'unnatural card height',c.height,natural]);
      if(style.gridRowStart!=='auto'||style.gridRowEnd!=='auto')issues.push([card.id,'row spans',style.gridRowStart,style.gridRowEnd]);
      const frameRatio=grid.classList.contains('showcase')&&index>=6?.5:.625;
      if(Math.abs(body.height/body.width-frameRatio)>.025)issues.push([card.id,'thumbnail aspect',body.width,body.height]);
      if(!rectInside(copy)||!rectInside(preview)||!rectInside(links))issues.push([card.id,'content clipped']);
      if(links.top-status.bottom>40)issues.push([card.id,'action separated by gap',Math.round(links.top-status.bottom)]);
      // Every visible text node outside decorative artwork must be fully in its card.
      const walker=document.createTreeWalker(card,NodeFilter.SHOW_TEXT);
      for(let node;node=walker.nextNode();){
        if(!node.textContent.trim()||node.parentElement.closest('.preview-body,.preview-shot'))continue;
        const range=document.createRange();range.selectNodeContents(node);
        for(const rect of range.getClientRects())if(!rectInside(rect))issues.push([card.id,'text clipped',node.textContent.trim().slice(0,40)]);
      }
      rects.push({top:Math.round(c.top),left:c.left,right:c.right});
      return {id:card.id,w:Math.round(c.width),h:Math.round(c.height),previewW:Math.round(body.width),previewH:Math.round(body.height),orientation:horizontal?'row':'column',gap:Math.round(links.top-status.bottom)};
    });
    if(grid.classList.contains('showcase')){
      const bounds=grid.getBoundingClientRect();
      const rows=Map.groupBy(rects,r=>r.top);
      for(const row of rows.values()){
        if(Math.abs(Math.min(...row.map(r=>r.left))-bounds.left)>2||Math.abs(Math.max(...row.map(r=>r.right))-bounds.right)>2)issues.push(['grid','incomplete row',row.length]);
      }
    }
    if(document.documentElement.scrollWidth>innerWidth+1)issues.push(['page','horizontal overflow',document.documentElement.scrollWidth,innerWidth]);
    return {cards,issues,scrollWidth:document.documentElement.scrollWidth};
  });
  const result={lang,width,filter,cardCount:metrics.cards.length,maxHeight:Math.max(...metrics.cards.map(x=>x.h)),...metrics};report.configurations.push(result);
  if(metrics.issues.length)report.issues.push({lang,width,filter,issues:metrics.issues});
}
try{
 for(const lang of ['en','ru']){
   for(const width of [1920,1857,1487,1280,1120,1024,768,640,390,320]){
     await page.setViewportSize({width,height:905});
     await page.goto(base,{waitUntil:'networkidle'});
     await page.locator('.project-card').first().waitFor();
     if(await page.locator('html').getAttribute('lang')!==lang)await page.locator('#locale').click();
     assert.equal(await page.locator('.project-card').count(),16);
     await examine(lang,width);
     if([1857,1487,390].includes(width)){
       for(const el of await page.locator('.project-card').all())await el.scrollIntoViewIfNeeded();
       await page.locator('img.demo-shot').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
       await page.evaluate(()=>window.scrollTo(0,0));
       if(width===390){
         // Extremely tall fullPage captures can repeat browser tiles. Capture
         // real scrolled elements individually so the whole page is reviewable.
         for(const el of await page.locator('.project-card').all()){
           const id=await el.getAttribute('id');
           await el.screenshot({path:output+'/mobile-'+lang+'-'+id+'.png',animations:'disabled'});
         }
         for(const [name,selector] of [['hero','.hero'],['about','#about'],['contact','#contact'],['footer','footer']]){
           await page.locator(selector).screenshot({path:output+'/mobile-'+lang+'-'+name+'.png',animations:'disabled'});
         }
       }else{
         await page.screenshot({path:output+'/full-'+lang+'-'+width+'.png',fullPage:true,animations:'disabled'});
       }
       if(width===1857){
          await page.locator('#project-marlevox').evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));
          await page.screenshot({path:output+'/region-'+lang+'-'+width+'.png',animations:'disabled'});
       }
     }
   }
   await page.setViewportSize({width:1857,height:905});await page.goto(base,{waitUntil:'networkidle'});
   if(await page.locator('html').getAttribute('lang')!==lang)await page.locator('#locale').click();
   for(let i=1;i<await page.locator('#filters button').count();i++){
    await page.locator('#filters button').nth(i).click();
    assert.ok(await page.locator('.project-card').count()>0);
    await examine(lang,1857,await page.locator('#filters button').nth(i).innerText());
   }
 }
 assert.equal(report.errors.length,0);
 assert.equal(report.issues.length,0,JSON.stringify(report.issues));
}finally{
 await fs.writeFile(output+'/layout-result.json',JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({configurations:report.configurations.length,cards:report.configurations.reduce((n,x)=>n+x.cardCount,0),issues:report.issues,errors:report.errors},null,2));
 await browser.close();await new Promise(r=>server.close(r));
}
