// Phone bottom bar, and the Explore link in the top menu
(()=>{
  const top=document.querySelector('header nav a[href="/learn"]');
  const items=[['/','Home','M3 11l9-8 9 8v10h-6v-6H9v6H3z'],['/fixtures','Matches','M5 4h14v17H5zM5 9h14'],['/latest','News','M4 5h16v14H4zM8 9h8M8 13h8'],['/rankings','Rankings','M5 20v-7M12 20V4M19 20v-11'],['#more','More','M4 7h16M4 12h16M4 17h16']];
  const nav=document.createElement('nav');nav.className='bbar';nav.setAttribute('aria-label','Quick menu');
  nav.innerHTML=items.map(([u,t,d])=>`<a href="${u}"${location.pathname===u?' aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>${t}</a>`).join('');
  document.body.append(nav);
  if(top){const a=document.createElement('a');a.href='/predicts';a.textContent='CrickAngle Predicts';top.after(a)}
  const groups=[['Explore',[['Teams','/teams'],['Players','/players'],['Series','/fixtures#events'],['Test Championship','/world-test-championship'],['Fan Zone','/fan-zone'],['CrickAngle Predicts','/predicts'],['Tournaments','/tournaments'],['Predictions','/predictions'],['Quiz and polls','/quiz'],['Learn cricket','/learn']]],['About and policies',[['About Us','/about'],['Contact Us','/contact'],['Editorial Policy','/editorial-policy'],['Privacy Policy','/privacy'],['Terms','/terms'],['Disclaimer','/disclaimer']]]];
  const sheet=document.createElement('div');sheet.className='msheet';sheet.hidden=true;
  sheet.innerHTML='<div role="dialog" aria-label="More"><div class="mhead"><b>More</b><button type="button" data-x aria-label="Close">✕</button></div>'+groups.map(([h,l])=>`<h4>${h}</h4>${l.map(([t,u])=>`<a href="${u}">${t}<i>›</i></a>`).join('')}`).join('')+'<h4>Settings</h4><button type="button" data-theme-btn>Light / dark mode<i>›</i></button></div>';
  document.body.append(sheet);
  nav.querySelector('a[href="#more"]').onclick=ev=>{ev.preventDefault();sheet.hidden=!sheet.hidden};
  sheet.onclick=ev=>{if(ev.target===sheet||ev.target.closest('[data-x],a'))sheet.hidden=true;if(ev.target.closest('[data-theme-btn]'))document.getElementById('theme')?.click()};
})();
