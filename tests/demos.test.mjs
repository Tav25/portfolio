import assert from 'node:assert/strict';
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import {fileURLToPath} from 'node:url'; import {test} from 'node:test';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'../public/demo');
function load(slug,ids){
 const nodes=new Map();
 class Elem{
  constructor(tag,id){this.tagName=tag;this.id=id||'';this.children=[];this.value='';this.checked=false;this.disabled=false;this.className='';this.dataset={};this.handlers={};this.attributes={};this.textContent='';this.tabIndex=0;if(id)nodes.set(id,this);}
  setAttribute(a,v){this.attributes[a]=v;}
  get classList(){return{contains:x=>this.className.split(/\s+/).includes(x),add:x=>this.className=(this.className+' '+x).trim()}};
  addEventListener(a,fn){this.handlers[a]=fn;}
  append(...ch){this.children.push(...ch);ch.forEach(c=>{if(c.id)nodes.set(c.id,c)});}
  prepend(x){this.children.unshift(x);}
  replaceChildren(...ch){this.children=ch;}
  get firstElementChild(){return this.children[0];}
  focus(){doc.activeElement=this;}
  fire(ev,e={}){if(this.handlers[ev])this.handlers[ev]({preventDefault(){},...e});}
 }
 const doc={getElementById:id=>nodes.get(id),createElement:tag=>new Elem(tag),activeElement:null};
 for(const id of ids)new Elem('div',id);
 const get=id=>nodes.get(id), context=vm.createContext({document:doc,console,Math});vm.runInContext(fs.readFileSync(root+'/'+slug+'/demo.js','utf8'),context);
 return {get,doc};
}
test('order intake: validation, approval, mock route and duplicate rejection',()=>{
const {get}=load('order-intake',['request','result','validity','issues','approved','extract','sample','clear','route','logs','routeStatus']);
get('sample').fire('click');get('extract').fire('click');assert.match(get('result').textContent,/notebooks/);assert.equal(get('validity').textContent,'Validated');
get('approved').checked=true;get('approved').fire('change');get('route').fire('click');assert.match(get('logs').children[0].textContent,/MOCK_ROUTED/);
get('extract').fire('click');get('approved').checked=true;get('approved').fire('change');get('route').fire('click');assert.match(get('routeStatus').textContent,/Duplicate/);
get('request').value='Product: tea\nQuantity: 0';get('extract').fire('click');assert.equal(get('validity').textContent,'Check input');assert(get('route').disabled);
});
test('operations: change status, add, filter, reset',()=>{
const {get}=load('operations',['total','progress','completed','filter','statusFilter','board','message','title','team','form','reset']);
assert.equal(get('total').textContent,5);
get('status-D-1').value='done';get('status-D-1').fire('change');assert.equal(get('completed').textContent,2);
get('title').value='New fictional task';get('team').value='Sales';get('form').fire('submit');assert.equal(get('total').textContent,6);
get('filter').value='Sales';get('filter').fire('change');
const count=()=>get('board').children.flatMap(col=>col.children).filter(x=>x.className==='task').length;
assert.equal(count(),2);
get('statusFilter').value='done';get('statusFilter').fire('change');assert.equal(count(),1);
get('reset').fire('click');assert.equal(get('total').textContent,5);
});
test('game: 20 moves, hints, cascades, score, keyboard, reset',()=>{
const {get,doc}=load('gem-puzzle',['board','score','moves','best','gameStatus','newGame','hint']);
assert.equal(get('board').children.length,49);
for(let i=0;i<20;i++){get('hint').fire('click');let c=get('board').children.filter(b=>b.classList.contains('hint'));assert.equal(c.length,2);
const [a,b]=c.map(x=>+x.dataset.position);get('board').children[a].fire('click');get('board').children[b].fire('click');assert.equal(get('moves').textContent,19-i);}
assert.equal(get('moves').textContent,0);assert(get('score').textContent>0);assert(get('hint').disabled);
get('newGame').fire('click');assert.equal(get('moves').textContent,20);get('board').children[0].fire('keydown',{key:'ArrowRight'});assert.equal(doc.activeElement.dataset.position,1);
});
