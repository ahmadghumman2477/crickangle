(()=>{const box=document.getElementById('inbox');if(!box)return;
const get=()=>{try{return JSON.parse(localStorage.inbox||'{}')}catch{return{}}},bar=document.createElement('p');
bar.innerHTML='<input type="search" placeholder="Search messages" aria-label="Search messages"> <select aria-label="Show"><option value="open">Inbox</option><option value="new">Unread</option><option value="read">Read</option><option value="arch">Archived</option></select>';box.before(bar);
const q=bar.querySelector('input'),sel=bar.querySelector('select'),items=()=>[...box.children].filter(x=>x.textContent.trim().length>20);
const key=x=>{if(!x.dataset.k)x.dataset.k=[...x.textContent.replace(/\s+/g,' ').slice(0,140)].reduce((h,c)=>(h*31+c.charCodeAt(0))|0,7);return x.dataset.k};
function run(){const s=get();for(const x of items()){const k=key(x),state=s[k]||'new';if(!x.querySelector('.st')){const w=document.createElement('p');w.className='st';w.innerHTML='<button type="button" data-a="read"></button> <button type="button" data-a="arch"></button>';x.append(w)}
const [r,a]=x.querySelectorAll('.st button'),rt=state==='new'?'Mark read':'Mark unread',at=state==='arch'?'Move to inbox':'Archive';if(r.textContent!==rt)r.textContent=rt;if(a.textContent!==at)a.textContent=at;
const want=sel.value;x.hidden=!(x.textContent.toLowerCase().includes(q.value.toLowerCase())&&(want==='open'?state!=='arch':state===want))}}
box.addEventListener('click',e=>{const b=e.target.closest('.st button');if(!b)return;const x=b.closest('.st').parentElement,s=get(),k=key(x),now=s[k]||'new';s[k]=b.dataset.a==='read'?(now==='new'?'read':'new'):(now==='arch'?'read':'arch');localStorage.inbox=JSON.stringify(s);run()});
q.oninput=sel.onchange=run;new MutationObserver(run).observe(box,{childList:true});run()})();
