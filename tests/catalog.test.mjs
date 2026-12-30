import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const catalog = JSON.parse(await fs.readFile(new URL('../src/projects.json', import.meta.url), 'utf8'));
test('public catalog: 16 unique cases, six featured, grounded local demos',async()=>{
  assert.equal(catalog.length,16);
  assert.equal(catalog.filter(x=>x.featured).length,6);
  assert.equal(new Set(catalog.map(x=>x.slug)).size,catalog.length);
  const statuses=['client-delivered','used-in-practice','local-verified','prototype','public-source','planned-demo','unverified'];
  const demos=catalog.filter(x=>x.demoUrl);
  assert.equal(demos.length,3);
  for(const p of catalog){
    assert.ok(statuses.includes(p.status));
    assert.match(p.slug,/^[a-z0-9-]+$/);
    for(const k of ['title','summary','problem','solution','result','evidence']){
      assert.equal(typeof p[k].en,'string');assert.equal(typeof p[k].ru,'string');assert.ok(p[k].en.length&&p[k].ru.length);
    }
    if(p.publicRepo)assert.match(p.publicRepo,/^https:\/\/github\.com\/Tav25\/[-a-zA-Z0-9_]+(?:\/tree\/[-a-zA-Z0-9_]+)?$/);
    if(p.status==='planned-demo')assert.equal(p.demoUrl,undefined);
    if(p.demoUrl){
      assert.match(p.demoUrl,/^\/demo\/[a-z0-9-]+$/);
      await fs.access(new URL('../public'+p.demoUrl+'/index.html',import.meta.url));
    }
  }
});
