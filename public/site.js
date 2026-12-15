const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
$('#menu').onclick=e=>e.target.setAttribute('aria-expanded',$('header nav').classList.toggle('open'));
$$('header nav a').forEach(a=>a.addEventListener('click',()=>{$('header nav').classList.remove('open');$$('details').forEach(d=>d.open=false)}));
let qt;$('#q').oninput=e=>{clearTimeout(qt);const v=e.target.value.trim(),h=$('#hits');qt=setTimeout(async()=>{if(!v){h.innerHTML='';return}try{const r=await(await fetch('/api/news?q='+encodeURIComponent(v))).json();h.innerHTML=r.items.slice(0,6).map(s=>`<p><a href="/story/${s.id}">${s.title.replace(/[<>&]/g,'')}</a></p>`).join('')||'No stories found'}catch{h.textContent='Search unavailable'}},250)};
$$('#dots button').forEach((b,i,all)=>b.onclick=()=>{$$('.slide').forEach((s,j)=>s.hidden=i!==j);all.forEach(x=>x.className=x===b?'on':'')});
$$('[data-r]').forEach(b=>b.onclick=()=>{$$('[data-r]').forEach(x=>x.className=x.dataset.r===b.dataset.r?'on':'');$$('#fmt').forEach(f=>f.textContent=b.dataset.r)});
$('#sub')?.addEventListener('submit',e=>{e.preventDefault();$('#msg').textContent=e.target.querySelector('input').checkValidity()&&e.target.querySelector('input').value?'Email looks good. Signup is not connected yet, so nothing was saved.':'Please enter a valid email address.'});
