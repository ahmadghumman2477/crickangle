(()=>{const g=i=>document.getElementById(i),sv=g('sv'),t=g('t'),b=g('b');if(!sv||!b)return;
const esc=s=>s.replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';'),KEY='draftCopy',F=['t','c','s','b','au','cr','seoT','seoD','tags','alt'];
const box=document.createElement('div');box.innerHTML=`<div class="card" id="rest" hidden><b>You have an unsaved copy from before.</b> <button type="button" id="ry">Restore it</button> <button type="button" id="rn">Discard</button></div>
<div class="card"><h3>Search and sharing</h3><p><input id="seoT" maxlength="70" placeholder="Search title (optional, up to 70 characters)" aria-label="Search title" style="width:100%"></p><p><textarea id="seoD" maxlength="160" placeholder="Search description (optional, up to 160 characters)" aria-label="Search description" style="width:100%"></textarea></p><p><input id="tags" placeholder="Tags, separated by commas" aria-label="Tags" style="width:100%"></p><p><input id="alt" placeholder="Describe the picture for people who cannot see it" aria-label="Picture description" style="width:100%"></p><small>When editing an old story, a blank box keeps what was saved before.</small></div>
<div class="card" id="checks"><h3>Before you publish</h3>${['Headline checked','Facts verified','Sources checked','Picture and credit checked','Grammar checked','Search title and description checked','Social caption prepared'].map(x=>`<label style="display:block"><input type="checkbox"> ${x}</label>`).join('')}</div>
<p><button type="button" id="pv">Preview story</button> <small id="auto" aria-live="polite"></small></p>`;
const anchor=sv.closest('p,div');anchor.parentNode.insertBefore(box,anchor);
let dirty=false;const section=sv.closest('[data-view]');
section.addEventListener('input',e=>{if(e.target.type!=='checkbox')dirty=true});
setInterval(()=>{if(!dirty||!(t.value||b.value))return;try{localStorage.setItem(KEY,JSON.stringify(Object.fromEntries(F.map(i=>[i,g(i)?.value||'']))));g('auto').textContent='Copy kept on this device at '+new Date().toLocaleTimeString()}catch{}},5000);
addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
const old=localStorage.getItem(KEY);if(old)g('rest').hidden=false;
g('ry').onclick=()=>{try{const d=JSON.parse(old);F.forEach(i=>{if(g(i))g(i).value=d[i]||''});dirty=true}catch{}g('rest').hidden=true;location.hash='write'};
g('rn').onclick=()=>{localStorage.removeItem(KEY);g('rest').hidden=true};
const real=window.fetch;window.fetch=async(u,o={})=>{const save=String(u).startsWith('/api/news')&&/POST|PUT/.test(o.method||'');
if(save){try{const d=JSON.parse(o.body);for(const [i,k] of [['seoT','seoTitle'],['seoD','desc'],['tags','tags'],['alt','alt']])if(g(i).value.trim())d[k]=g(i).value.trim();o={...o,body:JSON.stringify(d)}}catch{}}
const r=await real(u,o);if(save&&r.ok){dirty=false;localStorage.removeItem(KEY);['seoT','seoD','tags','alt'].forEach(i=>g(i).value='');g('checks').querySelectorAll('input').forEach(c=>c.checked=false)}return r};
sv.addEventListener('click',e=>{const left=g('checks').querySelectorAll('input:not(:checked)').length;if(left&&!g('dr')?.checked&&!confirm(left+' checklist items are not ticked. Continue anyway?')){e.preventDefault();e.stopImmediatePropagation()}},true);
g('pv').onclick=()=>{const d=document.createElement('dialog');d.style.cssText='width:min(1100px,96vw);height:92vh;padding:10px';
d.innerHTML='<p><button type="button" data-w="100%">Computer</button> <button type="button" data-w="390px">Phone</button> <button type="button" data-x>Close</button></p><iframe title="Story preview" style="display:block;margin:0 auto;width:100%;height:calc(100% - 60px);border:1px solid #ddd"></iframe>';
const f=g('i')?.files?.[0],img=f?URL.createObjectURL(f):'',frame=d.querySelector('iframe');
frame.srcdoc=`<meta name="viewport" content="width=device-width"><link rel="stylesheet" href="${location.origin}/style.css"><body style="padding:16px"><article class="story"><span class="tag">${esc(g('c').value||'News')}</span><h1>${esc(t.value||'Headline')}</h1><p class="stand">${esc(g('s').value)}</p><div class="byline">${g('au')?.value?'By '+esc(g('au').value):''}</div><div class="amain">${img?`<img src="${img}" alt="">`:''}${b.value.split(/\n+/).map(p=>`<p>${esc(p)}</p>`).join('')}</div></article>`;
d.onclick=e=>{const w=e.target.dataset.w;if(w)frame.style.width=w;if(e.target.hasAttribute('data-x')){d.close();d.remove()}};document.body.append(d);d.showModal()};
})();
