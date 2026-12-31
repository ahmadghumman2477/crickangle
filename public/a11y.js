// Lazy images, wide tables that scroll, and names for unlabelled fields
(()=>{const fix=()=>{document.querySelectorAll('main img:not([loading])').forEach((i,n)=>{if(i.getBoundingClientRect().top>innerHeight)i.loading='lazy';else i.setAttribute('loading','eager');i.decoding='async'});
document.querySelectorAll('main table').forEach(t=>{if(!t.closest('.scroll,.tscroll')){const w=document.createElement('div');w.className='tscroll';w.tabIndex=0;t.before(w);w.append(t)}});
document.querySelectorAll('img:not([alt])').forEach(i=>i.alt='');
document.querySelectorAll('input:not([type=hidden]):not([aria-label]),select:not([aria-label]),textarea:not([aria-label])').forEach(f=>{if(!f.labels?.length)f.setAttribute('aria-label',f.placeholder||f.name||f.id)})};
let t;new MutationObserver(()=>{clearTimeout(t);t=setTimeout(fix,200)}).observe(document.body,{childList:true,subtree:true});fix()})();
// Homepage: Esc closes menus, and the theme button sits next to the menu button on phones
(()=>{if(!document.body.classList.contains('home-page'))return;
  const menu=document.getElementById('menu'),theme=document.getElementById('theme'),nav=document.querySelector('header nav'),phone=matchMedia('(max-width:900px)');
  // moved in the page itself, so the keyboard order matches what you see
  const place=()=>phone.matches?menu.after(theme):document.querySelector('header .hs').after(theme);phone.addEventListener('change',place);place();
  document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;
    const open=document.querySelector('header details[open]'),hits=document.getElementById('hits');if(hits)hits.textContent='';
    if(open){open.open=false;open.querySelector('summary').focus();return}
    if(nav.classList.contains('open')){nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.focus()}});
})();
