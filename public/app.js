'use strict';
const $=s=>document.querySelector(s);
const el=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!==undefined)a.textContent=text;return a;};
const t={
 en:{skip:'Skip to content',work:'Work',lab:'AI Lab',about:'About',contact:'Contact',index:'INDEX',portfolio:'INDEPENDENT PORTFOLIO',kicker:'AI AUTOMATION / FULL-STACK DEVELOPMENT',heading:'I turn complex workflows into products',lead:'AI automation, intelligent agents and full-stack applications.',see:'See my work',about_me:'About me',focus:'From the first idea to a working product.',ask:'Ask Alex’s AI',loading:'Connecting',chat_intro:'Get a quick take on automation, AI agents or a project idea.',sample_user:'Can you automate customer requests?',sample_bot:'Let’s map your workflow.',chat_meta:'AI-generated responses are processed by OpenRouter. No sensitive information, please.',selected:'SELECTED WORK',project_heading:'Projects & experiments.',load_work:'Loading selected work…',previews_note:'Demo screenshots and clearly marked illustrative previews.',profile:'PROFILE / 07',about_title:'I build useful software.',about_copy:'I focus on connecting services, making complex processes manageable, and turning ideas into practical web products. I use AI-assisted development alongside architecture, testing and iteration.',toolkit:'TOOLKIT',proof:'Explore the case studies for project-specific evidence and progress.',contact_kicker:'HAVE A PROJECT?',contact_title:'Let’s make it work.',contact_copy:'Describe a process, workflow or idea. The assistant can help explore a possible approach.',footer:'PORTFOLIO / SOFTWARE & AUTOMATION',top:'Back to top ↑',demo:'Demo mode',live:'Live AI',view:'View project',play:'Open demo',source:'Public source',placeholder:'Ask a question…',problem:'Problem',solution:'Approach',result:'Result / current status',evidence:'Evidence & limitations',status:'Status',all:'All projects',error:'The request did not complete. Please try again.',rate:'Too many requests. Please wait a moment.',empty:'No projects in this category.',project_error:'Projects are temporarily unavailable.',demo_shot:'Demo screenshot',illustrative:'Illustrative preview',demo_meta:'Local demonstration — not a live model. No sensitive data.',fallback:'Live AI unavailable; showing a local demo response.',suggestions:['What projects have you built?','Can you automate orders?','What technologies do you use?'],close:'Close case study',language:'Switch to Russian'},
 ru:{skip:'К содержимому',work:'Проекты',lab:'AI-лаборатория',about:'Обо мне',contact:'Контакты',index:'УКАЗАТЕЛЬ',portfolio:'ПОРТФОЛИО РАЗРАБОТЧИКА',kicker:'AI-АВТОМАТИЗАЦИЯ / FULL-STACK',heading:'Превращаю сложные процессы в продукты',lead:'AI-автоматизация, интеллектуальные агенты и веб-приложения.',see:'Смотреть работы',about_me:'Обо мне',focus:'От идеи до работающего продукта.',ask:'Спросить AI Алекса',loading:'Подключение',chat_intro:'Обсудим автоматизацию, AI-агентов или идею нового проекта.',sample_user:'Можно автоматизировать запросы клиентов?',sample_bot:'Давайте разберём ваш рабочий процесс.',chat_meta:'AI обрабатывает запросы через OpenRouter. Не передавайте конфиденциальную информацию.',selected:'ИЗБРАННЫЕ РАБОТЫ',project_heading:'Проекты и эксперименты.',load_work:'Загрузка проектов…',previews_note:'Снимки демо и отдельно отмеченные иллюстрации интерфейсов.',profile:'ПРОФИЛЬ / 07',about_title:'Создаю полезное ПО.',about_copy:'Специализируюсь на интеграции сервисов, упрощении сложных процессов и превращении идей в практичные веб-продукты. Использую AI в разработке вместе с архитектурой, тестированием и итерациями.',toolkit:'ИНСТРУМЕНТЫ',proof:'Изучите кейсы, чтобы узнать подтверждённые результаты и статус проектов.',contact_kicker:'ЕСТЬ ПРОЕКТ?',contact_title:'Давайте реализуем.',contact_copy:'Опишите процесс, задачу или идею. AI-помощник предложит возможный подход к реализации.',footer:'ПОРТФОЛИО / ПРОГРАММЫ И АВТОМАТИЗАЦИЯ',top:'Наверх ↑',demo:'Демо-режим',live:'Живой AI',view:'Открыть проект',play:'Запустить демо',source:'Открытый код',placeholder:'Задайте вопрос…',problem:'Задача',solution:'Решение',result:'Результат / текущий статус',evidence:'Подтверждения и границы',status:'Статус',all:'Все проекты',error:'Не удалось получить ответ. Попробуйте ещё раз.',rate:'Слишком много запросов. Подождите немного.',empty:'Нет проектов в этой категории.',project_error:'Проекты временно недоступны.',demo_shot:'Снимок демонстрации',illustrative:'Иллюстрация интерфейса',demo_meta:'Локальная демонстрация — не живая модель. Не вводите личные данные.',fallback:'Модель недоступна; показан локальный демо-ответ.',suggestions:['Какие проекты ты создавал?','Можно автоматизировать заказы?','Какие технологии используешь?'],close:'Закрыть кейс',language:'Переключить на английский'}
};
const statusMap={
'client-delivered':['Client delivered','Передан заказчику'],'used-in-practice':['Used in practice','Использовался на практике'],'local-verified':['Locally verified','Локально проверен'],'prototype':['Prototype','Прототип'],'public-source':['Public source','Открытый код'],'planned-demo':['Planned demo','Демо запланировано'],'unverified':['Status unverified','Статус не подтверждён']};
const categoryMap={automation:['Automation','Автоматизация'],operations:['Operations','Управление'],web:['Web app','Веб-приложение'],game:['Game','Игра'],games:['Games','Игры'],tool:['Tool','Инструмент'],tools:['Tools','Инструменты'],experiment:['Experiment','Эксперимент'],experiments:['Experiments','Эксперименты'],crm:['CRM','CRM'],ai:['AI','ИИ'],video:['Video','Видео'],live:['Live media','Трансляции'],cad:['CAD','CAD']};
let language='en',projects=[],filter='all',mode='demo',history=[],busy=false,configReady=false,loaded=false,loadError=false,lastCase=null,shownSuggestions=[];
try{if(localStorage.getItem('portfolio-language')==='ru')language='ru';}catch{}
const tr=k=>t[language][k]??k;
const localized=v=>typeof v==='string'?v:(v&&typeof v==='object'?(v[language]??v.en??v.ru??''):'');
const label=(map,k)=>map[k]?.[language==='en'?0:1]??String(k??'').replace(/[-_]/g,' ');
const safeUrl=url=>{if(typeof url!=='string')return null;try{const u=new URL(url,location.origin);if(u.origin===location.origin&&u.pathname.startsWith('/demo/'))return u.pathname+u.search+u.hash;if(u.protocol==='https:'&&u.hostname==='github.com'&&/^\/Tav25(?:\/|$)/i.test(u.pathname))return u.href;}catch{}return null;};
function link(url,cls,txt){const safe=safeUrl(url);if(!safe)return null;const a=el('a',cls,txt);a.href=safe;if(safe.startsWith('https:')){a.target='_blank';a.rel='noopener noreferrer';}return a;}
function initLanguage(){
  document.documentElement.lang=language;
  document.querySelectorAll('[data-text]').forEach(x=>{x.textContent=tr(x.dataset.text)});
  $('#locale').firstChild.textContent=language.toUpperCase()+' '; $('#locale').querySelector('span').textContent=language==='en'?'/ RU':'/ EN';$('#locale').setAttribute('aria-label',language.toUpperCase()+' / '+(language==='en'?'RU':'EN')+' — '+tr('language'));
  $('#chat-input').placeholder=tr('placeholder');$('#close-case').setAttribute('aria-label',tr('close'));
  renderMode();renderFilters();renderProjects();renderIndex();
  if(!history.length)renderSuggestions(tr('suggestions'));
  if(lastCase&&$('#case-dialog').open)renderCase(lastCase);
}
function renderMode(){const badge=$('#chat-mode');badge.classList.toggle('live',mode==='live'&&configReady);badge.querySelector('span').textContent=configReady?tr(mode==='live'?'live':'demo'):tr('loading');$('#chat-meta').textContent=tr(mode==='live'?'chat_meta':'demo_meta');}
function renderIndex(){if(!projects.length)return;const idx=$('#project-index');idx.replaceChildren();projects.slice(0,6).forEach((p,i)=>{const li=el('li');const a=el('a');a.href='#project-'+p.slug;a.append(el('span','',String(i+1).padStart(2,'0')),document.createTextNode(localized(p.title)));a.addEventListener('click',()=>{if(filter!=='all'){filter='all';renderFilters();renderProjects();}});li.append(a);idx.append(li);});}
function grouped(category){const c=String(category).toLowerCase();if(['automation','operations','ai','crm'].includes(c))return 'automation';if(c==='web')return 'web';if(['game','games'].includes(c))return 'games';return 'tools';}
function renderFilters(){
 const f=$('#filters');f.replaceChildren();const groups=['all',...new Set(projects.map(p=>grouped(p.category)))];
 groups.forEach(k=>{const b=el('button','',k==='all'?tr('all'):label(categoryMap,k));b.type='button';b.setAttribute('aria-pressed',String(filter===k));b.onclick=()=>{filter=k;renderFilters();renderProjects();};f.append(b);});
}
function preview(p){
 const shots={'ai-order-intake':'order-intake','operations-control':'operations','gem-puzzle':'gem-puzzle'};
 if(shots[p.slug]){
   const wrap=el('div','preview actual-demo');
   const head=el('div','mini-head');head.append(el('b','',localized(p.title)),el('span','mini-run',tr('demo_shot')));
   const shot=el('div','preview-shot '+(p.slug==='gem-puzzle'?'game-shot':''));
   const img=el('img','demo-shot');img.src='/previews/'+shots[p.slug]+'.png';img.alt=tr('demo_shot')+': '+localized(p.title);img.loading='lazy';img.decoding='async';
   shot.append(img);wrap.append(head,shot,el('div','preview-caption',tr('demo_shot')));return wrap;
 }
 const wrap=el('div','preview');wrap.setAttribute('aria-label',tr('illustrative')+': '+localized(p.title));wrap.setAttribute('role','img');
 const head=el('div','mini-head');head.append(el('b','',localized(p.title)),el('span','mini-run',language==='en'?'Preview':'Эскиз'));wrap.append(head);
 let body=el('div','preview-body'),markup='';const slug=p.slug;
 if(slug.includes('order')||slug.includes('automation')){
 body.classList.add('flow');markup=language==='en'?'<div class="node"><i>↯</i><strong>New request</strong></div><div class="arrow">→</div><div class="node"><i>✦</i><strong>AI classify</strong></div><div class="arrow down">↓</div><div class="node"><i>▤</i><strong>Create order</strong></div>':'<div class="node"><i>↯</i><strong>Заявка</strong></div><div class="arrow">→</div><div class="node"><i>✦</i><strong>AI-анализ</strong></div><div class="arrow down">↓</div><div class="node"><i>▤</i><strong>Создать заказ</strong></div>';
 }else if(slug.includes('operation')||slug.includes('task')){
 body.classList.add('dash');markup=language==='en'?'<div class="mini-side"><b>▦ Tasks</b><span>Requests</span><span>Reports</span><span>Settings</span></div><div class="mini-content"><h4>Tasks</h4><div class="mini-tabs"><span>All</span><span>In progress</span><span>Done</span></div><div class="mini-task"><i></i><span>Process request</span><em>Open</em></div><div class="mini-task"><i></i><span>Prepare proposal</span><em>Draft</em></div><div class="mini-task"><i></i><span>Set up workflow</span><em>Active</em></div></div>':'<div class="mini-side"><b>▦ Задачи</b><span>Запросы</span><span>Отчёты</span><span>Настройки</span></div><div class="mini-content"><h4>Задачи</h4><div class="mini-tabs"><span>Все</span><span>В работе</span><span>Готово</span></div><div class="mini-task"><i></i><span>Обработка заявки</span><em>Открыта</em></div><div class="mini-task"><i></i><span>Подготовка</span><em>Черновик</em></div><div class="mini-task"><i></i><span>Настройка</span><em>Активна</em></div></div>';
 }else if(slug.includes('marle')||slug.includes('tutor')){
 body.classList.add('tutor');markup=language==='en'?'<h4>Find the right tutor<br>for your goals.</h4><p>Personalized lessons · Flexible schedule</p><div class="tutor-search"><span><i>⌕</i> Subject or skill</span><b>Search</b></div><div class="tutor-cards"><span></span><span></span><span></span></div>':'<h4>Найдите своего<br>репетитора.</h4><p>Личные занятия · Удобное расписание</p><div class="tutor-search"><span><i>⌕</i> Предмет</span><b>Найти</b></div><div class="tutor-cards"><span></span><span></span><span></span></div>';
 }else if(slug.includes('gem')){
 body.classList.add('game');const colors=['#27b7fe','#875cff','#ffb718','#2ed477','#ed4f84'];markup='<div class="game-title">◇ GEM PUZZLE</div><div class="gemboard">'+Array.from({length:20},(_,i)=>'<span class="gem gem-'+((i*3+Math.floor(i/5))%colors.length)+'"></span>').join('')+'</div>';
 }else if(slug.includes('sigma')||slug.includes('cad')){
 body.classList.add('cad');markup='<svg viewBox="0 0 240 130" fill="none" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="grid" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M12 0H0V12" stroke="#516781" stroke-width=".5"/></pattern></defs><rect width="240" height="130" fill="url(#grid)"/><g stroke="#c6d9fc" stroke-width="2.5"><rect x="28" y="24" width="184" height="82"/><path d="M79 24v82m71-82v82M28 52h184M28 78h184"/><path stroke="#6b94ff" stroke-dasharray="4 3" d="M17 15h206v101H17Z"/></g><g stroke="#b7c8e4" stroke-width=".7"><path d="M28 12h184M11 24v82m17 0v9m184-9v9"/></g><circle cx="79" cy="52" r="3" fill="#6ba6ff"/><circle cx="150" cy="78" r="3" fill="#6ba6ff"/></svg>';
 }else if(slug.includes('live')||slug.includes('video')||slug.includes('studio')){
 body.classList.add('wave');markup='<svg viewBox="0 0 240 104" xmlns="http://www.w3.org/2000/svg"><g stroke="#8bb4ff" stroke-width="2" stroke-linecap="round">'+Array.from({length:38},(_,i)=>'<path d="M'+(7+i*6)+' '+(52-(10+Math.abs(Math.sin(i*.47))*33)/2)+'v'+(10+Math.abs(Math.sin(i*.47))*33)+'"/>').join('')+'</g><path stroke="#bc90ff" fill="none" stroke-width="2.5" d="M0 55Q30 12 60 55T120 55T180 55T240 55"/></svg>';
 }else if(slug.includes('crm')){
 body.classList.add('crm');markup='<table aria-hidden="true"><thead><tr><th>ID</th><th>'+ (language==='en'?'Record':'Запись')+'</th><th>'+ (language==='en'?'Status':'Статус')+'</th></tr></thead><tbody><tr><td>A-01</td><td>Sample A</td><td>New</td></tr><tr><td>A-02</td><td>Sample B</td><td>Open</td></tr><tr><td>A-03</td><td>Sample C</td><td>Done</td></tr></tbody></table>';
 }else{body.classList.add('generic');body.append(el('strong','',localized(p.title)),el('div','generic-shape'),el('div','generic-shape'));}
 if(markup)body.innerHTML=markup;
 wrap.append(body,el('div','preview-caption',tr('illustrative')));return wrap;
}
function tags(list){const box=el('div','tags');(Array.isArray(list)?list:[]).slice(0,6).forEach(s=>box.append(el('span','tag',localized(s))));return box;}
function renderProjects(){
 const grid=$('#projects');grid.replaceChildren();grid.classList.toggle('showcase',filter==='all');
 if(!loaded){grid.append(el('div','loading-box',tr(loadError?'project_error':'load_work')));return;}
 const filtered=projects.filter(p=>filter==='all'||grouped(p.category)===filter);
 if(!filtered.length){grid.append(el('div','loading-box',tr('empty')));return;}
 filtered.forEach((p,i)=>{
 const art=el('article','project-card '+(i<2?'featured':i===2||i===3?'wide':filter==='all'&&(i===4||i===5)?'compact':''));
 art.id='project-'+p.slug;
 const copy=el('div','project-copy');
 copy.append(el('span','project-eyebrow',String(projects.indexOf(p)+1).padStart(2,'0')+' / '+label(categoryMap,p.category)),el('h3','project-title',localized(p.title)),el('p','project-summary',localized(p.summary)),tags(p.stack),el('span','card-status',label(statusMap,p.status)));
 const links=el('div','card-links');const btn=el('button','link-btn',tr('view')+' →');btn.type='button';btn.addEventListener('click',()=>openCase(p));links.append(btn);
 const demo=link(p.demoUrl,'demo-btn',tr('play')+' →');if(demo)links.append(demo);copy.append(links);art.append(copy,preview(p));grid.append(art);
 });
 $('#project-count').textContent=language==='en'?filtered.length+' of '+projects.length+' projects':filtered.length+' / '+projects.length+' проектов';
}
function renderCase(p){
 lastCase=p;$('#case-label').textContent=label(categoryMap,p.category)+' / '+String(projects.indexOf(p)+1).padStart(2,'0');
 const body=$('#case-body');body.replaceChildren();const h=el('h2','case-title',localized(p.title));h.id='case-title';body.append(h,el('p','case-intro',localized(p.summary)),el('p','case-status',tr('status')+': '+label(statusMap,p.status)),tags(p.stack));
 const details=el('div','case-details');for(const k of ['problem','solution','result','evidence']){
 let val=localized(p[k]);if(!val&&Array.isArray(p[k]))val=p[k].map(localized).filter(Boolean).join('\n');if(!val)continue;
 const row=el('section','case-item');row.append(el('h3','',tr(k)),el('p','',val));details.append(row);
 }body.append(details);const links=el('div','case-buttons');const demo=link(p.demoUrl,'primary',tr('play')+' →'),repo=link(p.publicRepo,'underlink',tr('source')+' →');if(demo)links.append(demo);if(repo)links.append(repo);body.append(links);
}
function openCase(p){renderCase(p);const d=$('#case-dialog');if(!d.open)d.showModal();location.hash='case-'+p.slug;$('#close-case').focus();}
$('#close-case').addEventListener('click',()=>$('#case-dialog').close());$('#case-dialog').addEventListener('close',()=>{if(location.hash.startsWith('#case-'))window.history.replaceState(null,'','#work');lastCase=null;});
$('#case-dialog').addEventListener('click',e=>{if(e.target===$('#case-dialog'))$('#case-dialog').close()});
window.addEventListener('hashchange',()=>{const hash=location.hash;if(hash.startsWith('#case-')){const p=projects.find(x=>hash==='#case-'+x.slug);if(p&&lastCase!==p){renderCase(p);if(!$('#case-dialog').open)$('#case-dialog').showModal();}}});
function renderSuggestions(list){const box=$('#suggestions');box.replaceChildren();shownSuggestions=Array.isArray(list)?list.filter(x=>typeof x==='string').slice(0,3):[];shownSuggestions.forEach(s=>{const b=el('button','suggestion',s);b.type='button';b.disabled=busy;b.onclick=()=>submitChat(s);box.append(b);});}
function appendMessage(role,message,refs=[]){
 const box=$('#chat-messages');const bubble=el('div','bubble '+role);
 if(role==='assistant'){const avatar=el('span','avatar','✦');avatar.setAttribute('aria-hidden','true');const reply=el('div','reply',message);const refbox=el('div','references');refs.slice(0,4).forEach(r=>{let slug=typeof r==='string'?r:r?.slug;let p=projects.find(x=>x.slug===slug);if(!p)return;const a=el('a','',localized(p.title));a.href='#case-'+p.slug;a.onclick=e=>{e.preventDefault();openCase(p)};refbox.append(a);});if(refbox.children.length)reply.append(refbox);bubble.append(avatar,reply);}else bubble.append(el('span','',message));box.append(bubble);box.scrollTop=box.scrollHeight;return bubble;
}
async function submitChat(message){
 message=message.trim().slice(0,800);if(!message||busy)return;
 busy=true;$('#send').disabled=true;$('#chat-input').disabled=true;renderSuggestions(shownSuggestions);$('#chat-input').value='';
 const box=$('#chat-messages');if(!history.length)box.replaceChildren();appendMessage('user',message);const prior=history.slice(-8).map(x=>({...x,content:x.content.slice(0,700)}));history.push({role:'user',content:message});
 const pending=appendMessage('assistant','');pending.querySelector('.reply').innerHTML='<span class="typing" aria-label="Typing"><i></i><i></i><i></i></span>';
 try{const res=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message,history:prior,language}),signal:AbortSignal.timeout(35000)});
 if(!res.ok){const err=new Error(res.status===429?tr('rate'):tr('error'));throw err;}const data=await res.json();if(typeof data.reply!=='string')throw new Error(tr('error'));
 pending.remove();appendMessage('assistant',data.reply,Array.isArray(data.references)?data.references:[]);history.push({role:'assistant',content:data.reply});history=history.slice(-12);mode=data.mode==='live'?'live':'demo';configReady=true;renderMode();if(data.fallback)$('#chat-meta').textContent=tr('fallback');shownSuggestions=Array.isArray(data.suggestions)?data.suggestions:tr('suggestions');
 }catch(e){pending.remove();appendMessage('assistant',e.message===tr('rate')?tr('rate'):tr('error'));history.pop();}finally{busy=false;$('#send').disabled=false;$('#chat-input').disabled=false;renderSuggestions(shownSuggestions);$('#chat-input').focus();}
}
$('#chat-form').addEventListener('submit',e=>{e.preventDefault();submitChat($('#chat-input').value)});$('#chat-input').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();submitChat(e.target.value)}});
$('#locale').onclick=()=>{language=language==='en'?'ru':'en';try{localStorage.setItem('portfolio-language',language)}catch{}initLanguage();};
document.querySelectorAll('.navigation a').forEach(a=>a.addEventListener('click',()=>{document.querySelectorAll('.navigation a').forEach(x=>x.classList.toggle('active',x===a))}));
initLanguage();
Promise.allSettled([fetch('/api/projects').then(r=>{if(!r.ok)throw new Error();return r.json()}).then(data=>{projects=Array.isArray(data)?data:Array.isArray(data.projects)?data.projects:[];projects=projects.filter(p=>p&&typeof p.slug==='string'&&p.title);loaded=true;renderFilters();renderProjects();renderIndex();if(location.hash.startsWith('#case-'))window.dispatchEvent(new Event('hashchange'));}).catch(()=>{loadError=true;renderProjects()}),fetch('/api/config').then(r=>r.ok?r.json():Promise.reject()).then(c=>{mode=c.aiMode==='live'?'live':'demo';configReady=true;renderMode()}).catch(()=>{mode='demo';configReady=true;renderMode()})]);
