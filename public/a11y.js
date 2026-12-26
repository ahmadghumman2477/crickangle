// Lazy images, wide tables that scroll, and names for unlabelled fields
(()=>{const fix=()=>{document.querySelectorAll('main img:not([loading])').forEach((i,n)=>{if(i.getBoundingClientRect().top>innerHeight)i.loading='lazy';else i.setAttribute('loading','eager');i.decoding='async'});
document.querySelectorAll('main table').forEach(t=>{if(!t.closest('.scroll,.tscroll')){const w=document.createElement('div');w.className='tscroll';w.tabIndex=0;t.before(w);w.append(t)}});
document.querySelectorAll('img:not([alt])').forEach(i=>i.alt='');
document.querySelectorAll('input:not([type=hidden]):not([aria-label]),select:not([aria-label]),textarea:not([aria-label])').forEach(f=>{if(!f.labels?.length)f.setAttribute('aria-label',f.placeholder||f.name||f.id)})};
let t;new MutationObserver(()=>{clearTimeout(t);t=setTimeout(fix,200)}).observe(document.body,{childList:true,subtree:true});fix()})();
