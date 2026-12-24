// Tap a fact, record or "on this day" item to read more
(()=>{
  const d=document.createElement('dialog');d.className='info';document.body.append(d);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  const show=el=>{
    const{kicker,title,text,full}=el.dataset;
    const paras=String(full||text||'').split(/\n+/).filter(Boolean).map(p=>`<p>${esc(p)}</p>`).join('');
    d.innerHTML=`<div class="in"><button class="x" aria-label="Close">×</button><small>${esc(kicker)}</small><h3>${esc(title)}</h3>${el.img?`<img src="${esc(el.img)}" alt="">`:''}${paras}</div>`;
    d.querySelector('.x').onclick=()=>d.close();
    if(!d.open)d.showModal();
  };
  d.addEventListener('click',e=>{if(e.target===d)d.close()});
  const num=document.getElementById('num');
  document.addEventListener('click',e=>{
    if(e.target.closest('a'))return;
    if(num&&num.contains(e.target)){const n=num.querySelector('.big').textContent,t=num.querySelector('p').textContent;return show({dataset:{kicker:'Number crunching',title:n,text:t,full:num.dataset.full||''}})}
    const el=e.target.closest('[data-info]');if(el)show({dataset:el.dataset,img:el.querySelector('img:not(.fl)')?.src});
  });
  if(num){num.dataset.info='';if(!num.dataset.full)num.dataset.full='Muttiah Muralitharan of Sri Lanka took 800 wickets in 133 Test matches between 1992 and 2010.\nHe was an off-spinner with an unusual wrist action that let him turn the ball sharply. He reached 800 with the very last ball he bowled in Test cricket, against India in Galle.\nShane Warne of Australia is next with 708.';}
})();
