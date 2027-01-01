// The illustrated year is static-readable. Only the gallery requires JS.
const year = document.querySelector('#year-2026');
if(year){
  const items = [...year.querySelectorAll('.year-event')];
  const dialog = year.querySelector('#year-gallery');
  const portrait = dialog.querySelector('.year-gallery-image');
  const title = dialog.querySelector('#year-gallery-title');
  const desc = dialog.querySelector('.year-gallery-description');
  const count = dialog.querySelector('#year-gallery-count');
  const prev = dialog.querySelector('[data-year-prev]');
  const next = dialog.querySelector('[data-year-next]');
  const close = dialog.querySelector('[data-year-close]');
  let index = 0, trigger = null;
  function render(n){
    index=Math.max(0,Math.min(items.length-1,n));
    const item=items[index];
    portrait.className='year-gallery-image year-panel panel-'+(index+1);
    portrait.setAttribute('aria-label',item.querySelector('.year-scene [role=img]').getAttribute('aria-label'));
    title.textContent = item.querySelector('h4').textContent;
    desc.textContent = item.querySelector('.year-description').textContent;
    count.textContent=String(index+1).padStart(2,'0')+' / '+String(items.length).padStart(2,'0');
    prev.disabled=index===0; next.disabled=index===items.length-1;
  }
  year.querySelectorAll('[data-year-open]').forEach(button=>{
    button.hidden=false;
    button.addEventListener('click',()=>{
      trigger=button;render(Number(button.dataset.yearOpen));dialog.showModal();close.focus();
    });
  });
  prev.addEventListener('click',()=>render(index-1));
  next.addEventListener('click',()=>render(index+1));
  close.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('keydown',event=>{
    if(event.key==='ArrowRight'){event.preventDefault();render(index+1);}
    if(event.key==='ArrowLeft'){event.preventDefault();render(index-1);}
  });
  dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
  dialog.addEventListener('close',()=>trigger?.focus({preventScroll:true}));
}
