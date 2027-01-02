// Play and learn sits just above the quote
function playLast(){const main=document.querySelector('main'),play=main&&main.querySelector('[data-sec="Play and learn"]'),quote=document.getElementById('quote');if(play&&quote)main.append(play,...main.querySelectorAll(':scope>.pbar'),quote)}
playLast();
(window.siteInfo?siteInfo():fetch('/api/site').then(r=>r.json())).then(s=>{const l=s&&s.layout;if(!l||!['Matches','@2'].some(k=>(l.order||[]).includes(k)))return;const main=document.querySelector('main'),by=new Map([...main.querySelectorAll(':scope>[data-sec]')].map(e=>[e.dataset.sec,e]));
if(l.order.includes('Event')&&!l.order.includes('Major tournaments'))l.order.splice(l.order.indexOf('Event')+1,0,'Major tournaments');
for(const n of l.order||[])if(by.has(n))main.append(by.get(n));
if(by.has('Live scores'))main.prepend(by.get('Live scores'));
const css=document.createElement('style');css.textContent=(l.hidden||[]).filter(n=>by.has(n)).map(n=>`main>[data-sec="${CSS.escape(n)}"]{display:none!important}`).join('');const shown=[...main.querySelectorAll(':scope>[data-sec]')].map(e=>e.dataset.sec).filter(n=>!(l.hidden||[]).includes(n));
if(Math.abs(shown.indexOf('Rankings')-shown.indexOf('Event'))!==1)css.textContent+='main.home>[data-sec="Rankings"],main.home>[data-sec="Event"]{grid-column:1/-1!important}';
document.head.append(css);playLast()}).catch(()=>{});
