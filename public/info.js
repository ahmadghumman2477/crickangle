// Tap a fact, record or "on this day" item to read more
(()=>{
  const d=document.createElement('dialog');d.className='info';document.body.append(d);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  const show=async el=>{
    const{kicker,title,text,wiki}=el.dataset;
    d.innerHTML=`<div class="in"><button class="x" aria-label="Close">×</button><small>${esc(kicker)}</small><h3>${esc(title)}</h3><p>${esc(text)}</p><div class="xtra">${wiki?'Loading more…':`<a href="https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(text)}" target="_blank" rel="noopener">Search this on Wikipedia</a>`}</div></div>`;
    d.querySelector('.x').onclick=()=>d.close();
    if(!d.open)d.showModal();
    if(!wiki)return;
    const box=d.querySelector('.xtra');
    try{
      const r=await fetch('https://en.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(wiki));if(!r.ok)throw 0;
      const j=await r.json();if(!j.extract||j.type==='disambiguation')throw 0;
      box.innerHTML=`${j.thumbnail?`<img src="${esc(j.thumbnail.source)}" alt="">`:''}<b>${esc(j.title)}</b><p>${esc(j.extract)}</p><a href="${esc(j.content_urls?.desktop?.page)}" target="_blank" rel="noopener">Read the full article</a><br><small>From Wikipedia, CC BY-SA 4.0</small>`;
    }catch{box.innerHTML=`<a href="https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(wiki.replace(/_/g,' '))}" target="_blank" rel="noopener">Read about this on Wikipedia</a>`}
  };
  d.addEventListener('click',e=>{if(e.target===d)d.close()});
  const num=document.getElementById('num');
  document.addEventListener('click',e=>{
    if(e.target.closest('a'))return;
    if(num&&num.contains(e.target)){const n=num.querySelector('.big').textContent,t=num.querySelector('p').textContent;return show({dataset:{kicker:'Number crunching',title:n,text:t,wiki:/muralitharan/i.test(t)?'Muttiah_Muralitharan':''}})}
    const el=e.target.closest('[data-info]');if(el)show(el);
  });
  if(num)num.dataset.info='';
})();
