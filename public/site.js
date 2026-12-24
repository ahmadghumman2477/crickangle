const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
$('#menu').onclick=()=>$('#menu').setAttribute('aria-expanded',$('header nav').classList.toggle('open'));
$$('header details').forEach(d=>d.addEventListener('toggle',()=>{if(d.open)$$('header details').forEach(x=>{if(x!==d)x.open=false})}));
document.addEventListener('click',e=>{if(!e.target.closest('header details')||e.target.closest('header details a'))$$('header details').forEach(d=>d.open=false);
  const c=e.target.closest('[data-copy]');if(c){navigator.clipboard.writeText(location.href);c.textContent='Link copied'}});
$$('header nav>a').forEach(a=>{if(a.pathname===location.pathname)a.className='on'});
$('#theme').onclick=()=>{const d=document.documentElement,t=d.dataset.theme==='dark'?'light':'dark';d.dataset.theme=t;try{localStorage.setItem('theme',t)}catch{}};
let qt;$('#q').oninput=e=>{clearTimeout(qt);const v=e.target.value.trim(),h=$('#hits');qt=setTimeout(async()=>{if(!v){h.innerHTML='';return}try{const r=await(await fetch('/api/news?q='+encodeURIComponent(v))).json();h.innerHTML=r.items.slice(0,6).map(s=>`<p><a href="/story/${s.id}">${s.title.replace(/[<>&]/g,'')}</a></p>`).join('')||'<p>No stories found</p>'}catch{h.textContent='Search unavailable'}},250)};
fetch('/api/site').then(r=>r.ok?r.json():null).then(s=>{if(!s)return;
  if(s.breaking){const bar=document.createElement(s.link?'a':'div');bar.className='breaking';if(s.link)bar.href=s.link;const tag=document.createElement('b');tag.textContent='Breaking';bar.append(tag,' '+s.breaking);$('header').after(bar)}
  const n=$('#num');if(n&&s.number){n.querySelector('.big').textContent=s.number;n.querySelector('p').textContent=s.numberText||'';n.dataset.full=s.numberMore||s.numberText||''}
  const pl=$('#player');if(pl&&s.player){const p=s.player,add=(tag,text,cls)=>{const x=document.createElement(tag);x.textContent=text;if(cls)x.className=cls;pl.append(x);return x};
    pl.textContent='';add('h4','Player spotlight');if(p.img){const i=add('img','');i.src='/api/img/player?v='+p.v;i.alt=p.name}add('h3',p.name);Object.assign(pl.dataset,{info:'',kicker:'Player spotlight',title:p.name,text:p.note||p.team||'',full:p.more?(p.note?p.note+'\n':'')+p.more:''});if(p.team)add('small',p.team);if(p.note)add('p',p.note);if(p.credit)add('small','Photo: '+p.credit,'credit');pl.hidden=false}
  const q=$('#quote');if(q&&s.quote){q.querySelector('p').textContent='“'+s.quote+'”';q.querySelector('span').textContent=s.quoteBy||'';q.hidden=false}
}).catch(()=>{});
