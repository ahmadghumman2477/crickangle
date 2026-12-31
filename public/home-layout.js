fetch('/api/site').then(r=>r.json()).then(s=>{const l=s.layout;if(!l||!(l.order||[]).includes('Matches'))return;const main=document.querySelector('main'),by=new Map([...main.querySelectorAll(':scope>[data-sec]')].map(e=>[e.dataset.sec,e]));
for(const n of l.order||[])if(by.has(n))main.append(by.get(n));
const css=document.createElement('style');css.textContent=(l.hidden||[]).filter(n=>by.has(n)).map(n=>`main>[data-sec="${CSS.escape(n)}"]{display:none!important}`).join('');document.head.append(css)}).catch(()=>{});
