(() => {
  'use strict';
  const el=id=>document.getElementById(id);
  const states=[['todo','To do'],['progress','In progress'],['done','Done']];
  const seed=[{id:'D-1',title:'Review sample order requirements',team:'Sales',status:'todo'},{id:'D-2',title:'Check fictional inventory',team:'Operations',status:'progress'},{id:'D-3',title:'Prepare training draft',team:'Support',status:'todo'},{id:'D-4',title:'Approve demo checklist',team:'Operations',status:'done'},{id:'D-5',title:'Review synthetic customer feedback',team:'Support',status:'progress'}];
  let tasks=[];let uid=6;
  const message=(text)=>{el('message').textContent=text;};
  function render(focusTask=null){
    el('total').textContent=tasks.length;el('progress').textContent=tasks.filter(t=>t.status==='progress').length;el('completed').textContent=tasks.filter(t=>t.status==='done').length;
    const filter=el('filter').value,sf=el('statusFilter').value;
    const board=el('board');board.replaceChildren();
    for(const [key,title] of states){
      const section=document.createElement('section');section.className='column';section.setAttribute('aria-label',title);
      const list=tasks.filter(t=>t.status===key && (filter==='all'||filter===t.team) && (sf==='all'||sf===key));
      const heading=document.createElement('h3');heading.className='column-heading';heading.textContent=title;
      const count=document.createElement('span');count.className='column-count';count.textContent=list.length;heading.append(count);section.append(heading);
      if(!list.length){const p=document.createElement('p');p.className='empty';p.textContent='No tasks in view';section.append(p);}
      for(const task of list){
        const article=document.createElement('article');article.className='task';
        const h=document.createElement('h3');h.textContent=task.title;
        const team=document.createElement('span');team.className='team';team.textContent=task.team+' · '+task.id;
        const label=document.createElement('label');label.textContent='Move to';label.htmlFor='status-'+task.id;
        const select=document.createElement('select');select.id='status-'+task.id;select.setAttribute('aria-label','Status for '+task.title);
        for(const [value,name] of states){const opt=document.createElement('option');opt.value=value;opt.textContent=name;select.append(opt);}
        select.value=task.status;
        select.addEventListener('change',()=>{task.status=select.value;message('Updated '+task.id+' to '+states.find(s=>s[0]===task.status)[1]+'.');render(task.id);});
        article.append(h,team,label,select);section.append(article);
      }
      board.append(section);
    }
    if(focusTask){const control=el('status-'+focusTask);if(control)control.focus();else el('statusFilter').focus();}
  }
  function reset(){tasks=seed.map(t=>({...t}));uid=6;el('filter').value='all';el('statusFilter').value='all';el('title').value='';render();message('Demo reset to synthetic sample tasks.');}
  el('filter').addEventListener('change',()=>render());el('statusFilter').addEventListener('change',()=>render());
  el('reset').addEventListener('click',reset);
  el('form').addEventListener('submit',event=>{
    event.preventDefault();const title=el('title').value.trim(),team=el('team').value;
    if(!title||title.length>80||/[@<>]/.test(title)){message('Use a fictional task title without personal data or markup.');return;}
    if(tasks.length>=30){message('Demo limited to 30 tasks. Reset the board to continue.');return;}
    tasks.push({id:'D-'+uid++,title,team,status:'todo'});el('title').value='';el('filter').value='all';el('statusFilter').value='all';message('New task added to To do.');render();
  });
  reset();
})();
