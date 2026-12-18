const cf=document.getElementById('cf');
if(cf)cf.onsubmit=async e=>{e.preventDefault();const s=document.getElementById('cs'),b=cf.querySelector('button');s.textContent='Sending…';b.disabled=true;
  try{const r=await fetch('/api/contact',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(cf)))}),d=await r.json();
    if(!r.ok)throw d.error||'Something went wrong.';cf.reset();s.textContent='Thank you. Your message has been sent. We aim to reply within three working days.'}catch(x){s.textContent=String(x)}b.disabled=false};
