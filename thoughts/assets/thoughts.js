// Full document navigation releases this module; explicitly clean up non-BFCache exits.
const lifetime=new AbortController();
let readingFrame=0;
const listen=(target,type,handler,options={})=>target?.addEventListener(type,handler,{...options,signal:lifetime.signal});
addEventListener('pagehide',event=>{if(!event.persisted){lifetime.abort();cancelAnimationFrame(readingFrame)}},{once:true});
const menu=document.querySelector('.menu-toggle'),links=document.querySelector('#nav-links');
menu?.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'关闭导航':'打开导航');menu.textContent=open?'×':'☰';links.classList.toggle('open',open)});
links?.addEventListener('click',e=>{if(e.target.closest('a')){links.classList.remove('open');menu.setAttribute('aria-expanded','false')}});
const search=document.querySelector('#search');
if(search){
 try{
  const response=await fetch('/thoughts/assets/index.json',{signal:lifetime.signal});if(!response.ok)throw new Error('Index unavailable');const posts=await response.json();
  const requested=new URLSearchParams(location.search).get('article');
  if(requested!==null)location.replace(posts.some(p=>p.slug===requested)?'/thoughts/'+encodeURIComponent(requested)+'/':'/thoughts/404.html');
  const params=new URLSearchParams(location.search);let category=params.get('category')||'';const buttons=[...document.querySelectorAll('[data-category]')];if(!buttons.some(b=>b.dataset.category===category))category='';search.value=params.get('q')||'';
  function filter(){const q=search.value.trim().toLocaleLowerCase();const matching=posts.filter(p=>(!category||p.category===category)&&[p.title,p.description,...p.tags].join(' ').toLocaleLowerCase().includes(q));const ids=new Set(matching.map(p=>p.slug));document.querySelectorAll('[data-post]').forEach(card=>{card.hidden=!ids.has(card.dataset.post)});buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===category)));document.querySelector('#result-count').textContent=`${matching.length} 篇记录`;document.querySelector('#empty-state').hidden=matching.length>0;const featured=document.querySelector('#featured');if(featured)featured.hidden=![...featured.querySelectorAll('[data-post]')].some(c=>!c.hidden);document.querySelector('.latest-label').hidden=matching.length===0;const next=new URLSearchParams();if(q)next.set('q',search.value.trim());if(category)next.set('category',category);history.replaceState(null,'',location.pathname+(next.size?'?'+next:'')+location.hash)}
  search.addEventListener('input',filter);buttons.forEach(b=>b.addEventListener('click',()=>{category=b.dataset.category;filter()}));document.querySelector('.search-row').addEventListener('submit',e=>e.preventDefault());document.querySelector('#reset-filters').addEventListener('click',()=>{category='';search.value='';filter();search.focus()});document.addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();search.focus()}});filter();
 }catch{document.querySelector('#search-error').hidden=false;search.disabled=true;document.querySelectorAll('[data-category]').forEach(b=>b.disabled=true)}
}
const article=document.querySelector('.prose');
if(article){
 document.querySelectorAll('.prose pre').forEach(pre=>{const wrapper=document.createElement('div');wrapper.className='code-block';pre.before(wrapper);wrapper.append(pre);const button=document.createElement('button');button.type='button';button.className='copy-code';button.textContent='复制代码';button.setAttribute('aria-label','复制代码块');wrapper.prepend(button);button.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(pre.textContent);button.textContent='已复制 ✓'}catch{button.textContent='请长按代码选择复制'}setTimeout(()=>button.textContent='复制代码',2200)})});
 document.querySelectorAll('.prose table').forEach(table=>{const wrap=document.createElement('div');wrap.className='table-scroll';wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label','可横向滚动的表格');table.before(wrap);wrap.append(table)});
 const headings=[...article.querySelectorAll('h1,h2,h3,h4,h5,h6')],toc=[...document.querySelectorAll('[data-section]')],progress=document.querySelector('.reading-progress span');let queued=false;
 function update(){queued=false;const rect=article.getBoundingClientRect();const distance=Math.max(1,rect.height-innerHeight*.6);progress.style.transform=`scaleX(${Math.max(0,Math.min(1,(-rect.top+innerHeight*.2)/distance))})`;let active=headings[0]?.id;for(const h of headings){if(h.getBoundingClientRect().top<160)active=h.id;else break}if(rect.bottom<=innerHeight+40)active=headings.at(-1)?.id;toc.forEach(a=>{const selected=a.dataset.section===active;a.classList.toggle('active',selected);if(selected)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})}
 listen(window,'scroll',()=>{if(!queued){queued=true;readingFrame=requestAnimationFrame(update)}},{passive:true});listen(window,'resize',update);update();
 document.querySelector('.mobile-toc')?.addEventListener('click',e=>{if(e.target.closest('a'))document.querySelector('.mobile-toc').open=false});
}
