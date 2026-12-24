// "Today in cricket" boxes. Each one opens its own full page.
(async()=>{
  document.querySelectorAll('[data-team]').forEach(a=>{if(typeof flag==='function')a.insertAdjacentHTML('afterbegin',flag(a.dataset.team)||'<span class="wi" aria-hidden="true">'+a.dataset.team.split(' ').map(w=>w[0]).join('')+'</span>')});
  const otd=document.getElementById('otd'),fact=document.getElementById('fact'),num=document.getElementById('num');
  if(!otd||!fact)return;
  const x=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  const now=new Date(),md=String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
  const date=`<div class="date"><b>${now.getDate()}</b><span>${now.toLocaleDateString('en-GB',{month:'long'})}</span></div>`;
  otd.href='/on-this-day/'+md;otd.innerHTML=`<h4>On this day</h4>${date}<span class="rm">Read more ›</span>`;
  let d;try{const r=await fetch('/api/today?d='+md);d=await r.json();if(!r.ok)throw 0}catch{fact.innerHTML='<h4>Fact of the day</h4><p>Could not load right now.</p>';return}
  const born=d.born||[];
  otd.innerHTML=`<h4>${d.otd||!born.length?'On this day':'Born on this day'}</h4>${date}`+
    (d.otd?`<p>${d.otd.year?'<b>'+x(d.otd.year)+'</b> · ':''}${x(d.otd.text)}</p>`:born.length?born.map(b=>`<p><b>${x(b.name)}</b> (${x(b.year)})</p>`).join(''):'<p>See what happened on this date.</p>')+'<span class="rm">Read more ›</span>';
  fact.href=d.fact.url;fact.innerHTML=`<h4>Fact of the day</h4><p>${x(d.fact.text)}</p><span class="rm">Read more ›</span>`;
  if(num){num.href=d.number.url;num.querySelector('.big').textContent=d.number.n;num.querySelector('p').textContent=d.number.text}
})();
