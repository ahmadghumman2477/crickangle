(async()=>{if(location.pathname==='/'||sessionStorage.popSeen||Date.now()<+localStorage.getItem('popOff'))return;
let s={};try{s=await(await fetch('/api/site')).json()}catch{}
const L=[['wc','Cricket World Cup 2027','2 October to 21 November','/world-cup-2027'],['wtc','The race to the Test final','World Test Championship 2025–27','/world-test-championship'],['tours','What’s next on tour','Upcoming international series','/fixtures']];
const have=L.filter(x=>s.photos?.[x[0]]),pool=have.length?have:L,[k,t,d,u]=pool[new Date().getDate()%pool.length];
// six drawn scenes: stadium, pitch, wickets, ball, bat, trophy
const W='<circle cx="60" cy="30" r="14" fill="#fff" opacity=".9"/><circle cx="240" cy="30" r="14" fill="#fff" opacity=".9"/>';
const ART=[W+'<path d="M60 40V120M240 40V120" stroke="#9fb3c2" stroke-width="4"/><ellipse cx="150" cy="150" rx="170" ry="50" fill="#1f6b45"/><path d="M0 130Q150 70 300 130" fill="none" stroke="#36BDF2" stroke-width="6"/>',
'<rect width="300" height="190" fill="#1f6b45"/><path d="M120 0H180L215 190H85Z" fill="#d8c28f"/><path d="M110 45H190M95 135H205" stroke="#fff" stroke-width="3"/>',
'<g stroke="#f2d9a0" stroke-width="10" stroke-linecap="round"><path d="M120 40V140M150 40V140M180 40V140"/><path d="M118 34H148M154 34H182" stroke-width="5"/></g>',
'<circle cx="190" cy="75" r="52" fill="#b3202a"/><path d="M165 30Q215 75 165 120M178 26Q228 75 178 124" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="5 4"/>',
'<g transform="rotate(35 160 90)"><rect x="142" y="50" width="36" height="120" rx="12" fill="#f2d9a0"/><rect x="153" y="5" width="14" height="50" rx="5" fill="#36BDF2"/></g><circle cx="80" cy="50" r="18" fill="#b3202a"/>',
'<path d="M115 30H185V65A35 35 0 0 1 115 65ZM115 40H95Q95 75 122 78M185 40H205Q205 75 178 78" fill="#ffd24a" stroke="#ffd24a" stroke-width="6"/><path d="M144 98H156V122H180V136H120V122H144Z" fill="#ffd24a"/>'];
const n=(+localStorage.getItem('popN')||0)%6,own=s.photos?.['pg-pop-'+(n+1)];localStorage.setItem('popN',n+1);
const bg=own?`/api/img/slot-pg-pop-${n+1}?v=${own}`:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 190" preserveAspectRatio="xMidYMin slice"><rect width="300" height="190" fill="#0d2740"/>'+ART[n]+'</svg>');
setTimeout(()=>{sessionStorage.popSeen=1;const b=document.createElement('aside');b.id='pop';b.innerHTML='<button type="button" class="x" aria-label="Close">×</button><a><b></b><span></span></a>';
const a=b.querySelector('a');a.href=u;a.querySelector('b').textContent=t;a.querySelector('span').textContent=d;a.style.setProperty('--photo',`url("${bg}")`);
b.querySelector('.x').onclick=()=>{localStorage.setItem('popOff',Date.now()+864e5);b.remove()};document.body.append(b);requestAnimationFrame(()=>b.classList.add('on'))},8000)})();
