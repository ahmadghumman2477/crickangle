// Phone bottom bar, and the Explore link in the top menu
(()=>{
  const top=document.querySelector('header nav a[href="/learn"]');
  if(top&&!document.querySelector('header nav a[href="/explore"]'))top.insertAdjacentHTML('afterend','<a href="/explore">Explore</a>');
  const items=[['/','Home','M3 11l9-8 9 8v10h-6v-6H9v6H3z'],['/fixtures','Matches','M5 4h14v17H5zM5 9h14'],['/latest','News','M4 5h16v14H4zM8 9h8M8 13h8'],['/rankings','Rankings','M5 20v-7M12 20V4M19 20v-11'],['/explore','More','M4 7h16M4 12h16M4 17h16']];
  const nav=document.createElement('nav');nav.className='bbar';nav.setAttribute('aria-label','Quick menu');
  nav.innerHTML=items.map(([u,t,d])=>`<a href="${u}"${location.pathname===u?' aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>${t}</a>`).join('');
  document.body.append(nav);
})();
