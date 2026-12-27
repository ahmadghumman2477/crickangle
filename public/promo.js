(async()=>{if(sessionStorage.popSeen||Date.now()<+localStorage.getItem('popOff'))return;
let s={};try{s=await(await fetch('/api/site')).json()}catch{}
const L=[['wc','Cricket World Cup 2027','2 October to 21 November','/world-cup-2027'],['wtc','The race to the Test final','World Test Championship 2025–27','/world-test-championship'],['tours','What’s next on tour','Upcoming international series','/fixtures']];
const have=L.filter(x=>s.photos?.[x[0]]),pool=have.length?have:L,[k,t,d,u]=pool[new Date().getDate()%pool.length];
setTimeout(()=>{sessionStorage.popSeen=1;const b=document.createElement('aside');b.id='pop';b.innerHTML='<button type="button" class="x" aria-label="Close">×</button><a><b></b><span></span></a>';
const a=b.querySelector('a');a.href=u;a.querySelector('b').textContent=t;a.querySelector('span').textContent=d;if(s.photos?.[k])a.style.setProperty('--photo',`url(/api/img/slot-${k}?v=${s.photos[k]})`);
b.querySelector('.x').onclick=()=>{localStorage.setItem('popOff',Date.now()+864e5);b.remove()};document.body.append(b);requestAnimationFrame(()=>b.classList.add('on'))},8000)})();
