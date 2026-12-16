const pd=document.getElementById('pd');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function bars(m,c,mine){const t=(c[0]+c[1])||1;return m.teams.map((n,i)=>`<div class="bar${mine===i?' mine':''}"><span>${esc(n)}${mine===i?' (your pick)':''}</span><b>${Math.round(c[i]*100/t)}%</b><i style="width:${Math.round(c[i]*100/t)}%"></i></div>`).join('')+`<small>${c[0]+c[1]} fan predictions</small>`}
function draw(m){
  const mine=localStorage.getItem('pv:'+m.id),el=document.createElement('div');el.className='card pcard';
  const head=`<small>${new Date(m.dateTimeGMT+'Z').toLocaleString([],{dateStyle:'medium',timeStyle:'short'})} · ${esc(m.venue||'')}</small><h3>${flags(m)} ${esc(m.name)}</h3>`;
  const view=()=>{el.innerHTML=head+(localStorage.getItem('pv:'+m.id)!==null?bars(m,m.counts,+localStorage.getItem('pv:'+m.id)):'<p>Who will win?</p><div class="tabs">'+m.teams.map((n,i)=>`<button data-p="${i}">${esc(n)}</button>`).join('')+'</div>');
    el.querySelectorAll('[data-p]').forEach(b=>b.onclick=async()=>{const p=+b.dataset.p;b.disabled=true;try{const r=await fetch('/api/predict',{method:'POST',body:JSON.stringify({id:m.id,pick:p})}),d=await r.json();if(!r.ok)throw 0;m.counts=d.counts;localStorage.setItem('pv:'+m.id,p);view()}catch{b.disabled=false;el.insertAdjacentHTML('beforeend','<p>Could not save your prediction. Please try again.</p>')}})};
  view();return el;
}
(async()=>{try{const r=await fetch('/api/predict');if(!r.ok)throw 0;const {items}=await r.json();pd.innerHTML='';if(!items.length){pd.textContent='No upcoming international matches to predict right now. Check back soon.';return}items.forEach(m=>pd.append(draw(m)))}catch{pd.textContent='Predictions are unavailable right now. Please try again later.'}})();
