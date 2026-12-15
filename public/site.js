const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
$('#menu').onclick=e=>e.target.setAttribute('aria-expanded',$('header nav').classList.toggle('open'));
$$('header nav a').forEach(a=>a.addEventListener('click',()=>{$('header nav').classList.remove('open');$$('details').forEach(d=>d.open=false)}));
const stories=[['Mitchell Marsh quits IPL for PSL 2027','/marsh-psl-2027'],['Cricket rules for baseball fans','/cricket-rules-baseball-fans']];
$('#q').oninput=e=>{const v=e.target.value.toLowerCase(),r=v?stories.filter(s=>s[0].toLowerCase().includes(v)):[];$('#hits').innerHTML=r.map(s=>`<p><a href="${document.body.dataset.preview?'#'+s[1].slice(1):s[1]}">${s[0]}</a></p>`).join('')||(v?'No stories found':'')};
$$('#dots button').forEach((b,i,all)=>b.onclick=()=>{$$('.slide').forEach((s,j)=>s.hidden=i!==j);all.forEach(x=>x.className=x===b?'on':'')});
$$('[data-r]').forEach(b=>b.onclick=()=>{$$('[data-r]').forEach(x=>x.className=x.dataset.r===b.dataset.r?'on':'');$$('#fmt').forEach(f=>f.textContent=b.dataset.r)});
$('#sub')?.addEventListener('submit',e=>{e.preventDefault();$('#msg').textContent=e.target.querySelector('input').checkValidity()&&e.target.querySelector('input').value?'Email looks good. Signup is not connected yet, so nothing was saved.':'Please enter a valid email address.'});
