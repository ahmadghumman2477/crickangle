// The visitor's own picks, kept on this device
(()=>{let p={};try{p=JSON.parse(localStorage.getItem('predictPicks'))||{}}catch{}
document.querySelectorAll('.prd').forEach(c=>{const k=c.dataset.k,btns=[...c.querySelectorAll('.fzo button')],draw=()=>btns.forEach(b=>{b.classList.toggle('on',p[k]===b.textContent);b.setAttribute('aria-pressed',p[k]===b.textContent)});
btns.forEach(b=>b.onclick=()=>{p[k]=b.textContent;try{localStorage.setItem('predictPicks',JSON.stringify(p))}catch{}draw()});draw()})})();
