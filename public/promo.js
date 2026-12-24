(()=>{const L=[['ICC tournament','Cricket World Cup','2027','2 October to 21 November','/world-cup-2027'],['Test cricket','Race to the final','2025–27','Can your team qualify?','/world-test-championship'],['Fan vote','Who wins next?','Vote','Pick your side','/predictions'],['Daily quiz','Challenge yourself','5 Qs','How many can you get?','/quiz'],['Rankings','Who is number one?','No. 1','Teams and players','/rankings']];
if(sessionStorage.noPop)return;const b=document.createElement('aside');b.id='pop';document.body.append(b);let n=0,hold;
b.onmouseenter=b.onfocusin=()=>hold=true;b.onmouseleave=b.onfocusout=()=>hold=false;
b.onclick=e=>{if(e.target.closest('button')){sessionStorage.noPop=1;b.remove()}};
const show=()=>{if(!b.isConnected)return;const [g,t,big,d,u]=L[n++%L.length];b.innerHTML=`<button aria-label="Close">×</button><a href="${u}"><span>${g}</span><strong>${t}</strong><u>${big}</u><p>${d}</p><em>Learn more</em></a>`;b.classList.add('on');
const hide=()=>{if(hold)return setTimeout(hide,2000);b.classList.remove('on');setTimeout(show,20000)};setTimeout(hide,7000)};
setTimeout(show,3000)})();
