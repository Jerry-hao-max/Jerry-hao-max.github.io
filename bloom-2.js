// Home excerpts share the published metadata index; no article bodies or private files loaded.
const target = document.querySelector('#published-notes');
try {
 const response = await fetch('/thoughts/assets/index.json');
 if (!response.ok) throw new Error('Article index unavailable');
 const posts = await response.json();
 for (const post of posts.slice(0,3)) {
  const a=document.createElement('a'); a.className='note-card'; a.href='/thoughts/'+encodeURIComponent(post.slug)+'/';
  const meta=document.createElement('small');meta.textContent=post.date+' / '+post.category;
  const title=document.createElement('h3');title.textContent=post.title;
  const description=document.createElement('p');description.textContent=post.description;
  const more=document.createElement('span');more.textContent='READ THE NOTE ↗';
  a.append(meta,title,description,more);target.append(a);
 }
} catch {
 const a=document.createElement('a');a.href='/thoughts/';a.className='note-card';a.textContent='前往 Thoughts 阅读所有记录 ↗';target.append(a);
}
