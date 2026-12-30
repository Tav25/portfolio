(() => {
  'use strict';
  const by = id => document.getElementById(id);
  const el = { request:by('request'), result:by('result'), validity:by('validity'), issues:by('issues'), approved:by('approved'), extract:by('extract'), sample:by('sample'), clear:by('clear'), route:by('route'), logs:by('logs'), routeStatus:by('routeStatus') };
  let draft = null;
  let routed = new Set();
  const empty = {product:null,quantity:null,priority:null,reference:null};
  const field = (message, names) => {
    for (const line of message.split(/\r?\n|;/)) {
      const match = line.match(/^\s*([^:]+):\s*(.*?)\s*$/);
      if (match && names.includes(match[1].trim().toLowerCase())) return match[2];
    }
    return '';
  };
  function parse(message) {
    const product = field(message,['product','item','товар','продукт']);
    const quantity = field(message,['quantity','qty','количество']);
    const priority = field(message,['priority','приоритет']).toLowerCase();
    const reference = field(message,['reference','ref','заказ']) || 'DEMO-' + (routed.size + 1);
    const errors = [];
    if (!product || product.length > 80 || /[@<>]/.test(product)) errors.push('Product must be a fictional description of 1–80 characters, without email or markup.');
    if (!/^\d+$/.test(quantity) || Number(quantity) < 1 || Number(quantity) > 9999) errors.push('Quantity must be an integer from 1 to 9,999.');
    const allowed = ['normal','low','high','urgent'];
    if (priority && !allowed.includes(priority)) errors.push('Priority must be normal, low, high or urgent.');
    if (!/^[A-Za-z0-9_-]{1,32}$/.test(reference)) errors.push('Reference must contain 1–32 letters, digits, hyphens or underscores.');
    return { data: {product:product || null, quantity:/^\d+$/.test(quantity) && Number.isSafeInteger(Number(quantity)) ? Number(quantity) : null, priority:priority || 'normal', reference, route:priority === 'urgent' || priority === 'high' ? 'Priority review queue' : 'Standard order queue'}, errors };
  }
  function invalidate(clearPreview = true) {
    draft = null; el.approved.checked=false; el.approved.disabled=true; el.route.disabled=true;
    el.validity.textContent='Awaiting input'; el.validity.className='muted';
    el.issues.textContent=''; el.routeStatus.textContent='';
    if(clearPreview) el.result.textContent=JSON.stringify(empty,null,2);
  }
  el.sample.addEventListener('click', () => { el.request.value='Product: notebooks\nQuantity: 12\nPriority: normal\nReference: DEMO-42'; invalidate(); el.request.focus(); });
  el.clear.addEventListener('click',() => {el.request.value='';invalidate();el.request.focus();});
  el.request.addEventListener('input',()=>invalidate());
  el.extract.addEventListener('click',() => {
    invalidate(false); const parsed=parse(el.request.value.trim());
    el.result.textContent=JSON.stringify(parsed.data,null,2); 
    if(parsed.errors.length){el.validity.textContent='Check input';el.validity.className='error';el.issues.textContent=parsed.errors.join(' ');el.issues.className='status error';return;}
    draft=parsed.data;el.validity.textContent='Validated';el.validity.className='ok';el.issues.textContent='Review before routing.';el.issues.className='status ok';el.approved.disabled=false;
  });
  el.approved.addEventListener('change',()=> {el.route.disabled=!(draft&&el.approved.checked);});
  el.route.addEventListener('click',()=>{
    if(!draft||!el.approved.checked)return;
    const ref=draft.reference.toLowerCase();
    if(routed.has(ref)){el.routeStatus.textContent='Duplicate reference. No new event created.';el.routeStatus.className='status error';return;}
    if(routed.size>=100){el.routeStatus.textContent='Session log limit reached. Reload to reset.';return;}
    routed.add(ref);
    if(el.logs.children.length===1 && el.logs.firstElementChild.classList.contains('muted'))el.logs.replaceChildren();
    const row=document.createElement('li');
    row.textContent='MOCK_ROUTED · '+draft.reference+' · '+draft.quantity+' × '+draft.product+' → '+draft.route;
    el.logs.prepend(row);
    el.routeStatus.textContent='Simulation complete. No external system was contacted.';el.routeStatus.className='status ok';
    el.approved.checked=false;el.route.disabled=true;el.approved.disabled=true;
  });
})();
