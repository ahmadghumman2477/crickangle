let cwait=Promise.resolve();
function cfetch(u){const run=cwait.then(async()=>{for(let n=1;;n++){try{const r=await fetch(u);if(r.ok)return r}catch{}if(n>3)throw new Error('busy');say('Wikimedia is busy. Trying again…');await new Promise(o=>setTimeout(o,n*10000))}});cwait=run.catch(()=>{}).then(()=>new Promise(o=>setTimeout(o,1500)));return run}
const $=i=>document.getElementById(i),say=t=>$('msg').textContent=t,H=()=>({'x-admin':sessionStorage.pw||''});
const SEC=[['pg-t-logo-ipl','IPL logo',1.78,'IPL logo'],['pg-t-logo-psl','PSL logo',1.78,'PSL logo'],['pg-t-logo-bbl','BBL logo',1.78,'BBL logo'],['pg-t-logo-asia-cup','Asia Cup logo',1.78,'Asia Cup logo'],['pg-t-logo-t20-world-cup','T20 World Cup logo',1.78,'T20 World Cup logo'],['pg-t-logo-champions-trophy','Champions Trophy logo',1.78,'Champions Trophy logo'],['pg-pop-1','Pop-up background 1',1.6,'cricket stadium night'],['pg-pop-2','Pop-up background 2',1.6,'cricket pitch'],['pg-pop-3','Pop-up background 3',1.6,'cricket stumps'],['pg-pop-4','Pop-up background 4',1.6,'cricket ball'],['pg-pop-5','Pop-up background 5',1.6,'cricket bat'],['pg-pop-6','Pop-up background 6',1.6,'cricket trophy'],['wtc','Test Championship',2.6,'cricket test match ground'],['wc','World Cup',1.78,'cricket world cup trophy'],['quiz','Quiz',1.78,'cricket ball'],['pred','Predictions',1.78,'cricket stadium crowd'],['rank','Rankings',1.78,'cricket batsman'],['learn','Learn cricket',1.78,'cricket pitch'],['tours','Upcoming tours',1.78,'cricket stadium'],['otd','On this day',1.78,'historic cricket match'],['quote','Quote of the day',1.78,'cricket bat']];
let players=[],have={},mine;
const cv=$('cv'),g=cv.getContext('2d');let img,x=0,y=0,drag;
async function open_(){const r=await fetch('/api/auth',{headers:H()});if(!r.ok){say(sessionStorage.pw?'Wrong password.':'');return}$('lg').hidden=true;$('app').hidden=false;say('Loading the player list…');
  have=(await(await fetch('/api/site')).json().catch(()=>({}))).photos||{};
  try{players=await stars();say(players.length+' players loaded.')}catch{players=['Babar Azam','Virat Kohli','MS Dhoni','Joe Root','Steve Smith','Rohit Sharma'].map(n=>[n,'']);say('The long player list could not load. Refresh to try again.')}list();size()}
function list(){const f=$('filter').value.toLowerCase(),mark=k=>have[k]?' ✓':'';
  $('where').innerHTML='<optgroup label="Website sections">'+SEC.map(([k,n,r,t])=>`<option value="${k}" data-r="${r}" data-t="${t}">${n}${mark(k)}</option>`).join('')+'</optgroup><optgroup label="Players, most famous first">'+players.filter(p=>p[0].toLowerCase().includes(f)).map(([n,file])=>`<option value="${pslug(n)}" data-r="0.8" data-t="${n.replace(/"/g,'')}" data-file="${file.replace(/"/g,'&quot;')}">${n}${mark(pslug(n))}</option>`).join('')+'</optgroup>'}
const isP=()=>$('where').value.startsWith('pg-p-');
$('filter').oninput=()=>{list();const o=$('where').querySelector('option[data-file]');if($('filter').value&&o)o.selected=true;change()};
$('next').onclick=()=>{const o=[...$('where').querySelectorAll('option[data-file]')],i=o.indexOf(opt()),n=[...o.slice(i+1),...o].find(x=>!have[x.value]);if(n){n.selected=true;change()}};
$('lg').onsubmit=e=>{e.preventDefault();sessionStorage.pw=$('pw').value;open_()};if(sessionStorage.pw)open_();
const opt=()=>$('where').selectedOptions[0];
function size(){const r=+opt().dataset.r;cv.width=r<1?800:1600;cv.height=Math.round(cv.width/r);x=y=0;draw();$('term').value=isP()?opt().dataset.t+' cricketer':opt().dataset.t;$('res').innerHTML='';$('zoom').value=1}
function draw(){const bg=g.createLinearGradient(0,0,0,cv.height);bg.addColorStop(0,'#ffffff');bg.addColorStop(1,'#cfe6f7');g.fillStyle=bg;g.fillRect(0,0,cv.width,cv.height);if(!img)return;
  const logo=$('where').value.startsWith('pg-t-logo-');if(logo){g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height)}
  const s=(logo?Math.min:Math.max)(cv.width/img.width,cv.height/img.height)*$('zoom').value,w=img.width*s,h=img.height*s,fit=(v,room)=>room<0?Math.min(0,Math.max(room,v)):room/2;
  x=fit(x,cv.width-w);y=fit(y,cv.height-h);g.drawImage(img,x,y,w,h);
  if(isP()){const f=g.createLinearGradient(0,cv.height*.75,0,cv.height);f.addColorStop(0,'#cfe6f700');f.addColorStop(1,'#cfe6f7');g.fillStyle=f;g.fillRect(0,cv.height*.75,cv.width,cv.height*.25)}}
function load(src,credit){const i=new Image();i.crossOrigin='anonymous';i.onload=()=>{img=i;x=y=0;$('zoom').value=1;$('cr').value=credit;draw();say(i.width<600?'This photo is small and may look blurry.':'')};i.onerror=()=>say('That photo could not be opened.');i.src=src}
const file=f=>f&&load(URL.createObjectURL(f),'');
async function change(){img=null;$('cr').value='';size();const f=opt().dataset.file;if(f&&!have[$('where').value])await commons('titles='+encodeURIComponent('File:'+f),true)}
$('where').onchange=change;$('file').onchange=e=>file(e.target.files[0]);$('zoom').oninput=draw;
$('drop').ondragover=e=>e.preventDefault();$('drop').ondrop=e=>{e.preventDefault();file(e.dataTransfer.files[0])};
cv.onpointerdown=e=>{drag=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)};cv.onpointerup=cv.onpointercancel=()=>drag=null;
cv.onpointermove=e=>{if(!drag)return;const k=cv.width/cv.clientWidth;x+=(e.clientX-drag[0])*k;y+=(e.clientY-drag[1])*k;drag=[e.clientX,e.clientY];draw()};
async function commons(query,direct){say('Looking on Wikimedia Commons…');const who0=$('where').value;try{const j=await(await cfetch('https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1280&'+query)).json();
  if($('where').value!==who0)return;const found=Object.values(j.query?.pages||{}).map(p=>p.imageinfo?.[0]).filter(i=>i&&!/\b(nc|nd)\b/i.test(i.extmetadata?.LicenseShortName?.value||''));$('res').innerHTML='';
  say(found.length?'Check that the picture is right, then crop and save.':'No free photo found. Try other search words.');
  for(const i of found){const m=i.extmetadata||{},who=new DOMParser().parseFromString(m.Artist?.value||'','text/html').body.textContent.trim(),cr=`Photo: ${who||'see source'}, ${m.LicenseShortName?.value||''}, via Wikimedia Commons (cropped)`;
    if(direct){load(i.thumburl,cr);break}const t=new Image();t.src=i.thumburl;t.alt=who;t.onclick=()=>load(i.thumburl,cr);const fig=document.createElement('figure'),cap=document.createElement('figcaption');fig.style.margin=0;cap.textContent='Taken: '+((m.DateTimeOriginal?.value||'').replace(/<[^>]*>/g,'').slice(0,10)||'not given');fig.append(t,cap);$('res').append(fig)}}catch{say('Wikimedia is limiting requests. Wait 10 minutes, then try again.')}}
$('find').onclick=()=>commons('generator=search&gsrnamespace=6&gsrlimit=16&gsrsearch='+encodeURIComponent($('term').value+' filetype:bitmap')+($('newest').checked?'&gsrsort=create_timestamp_desc':''));
$('save').onclick=async()=>{if(!img)return say('Choose a photo first.');say('Saving…');const r=await fetch('/api/site',{method:'POST',headers:{...H(),'content-type':'application/json'},body:JSON.stringify({photo:{slot:$('where').value,image:cv.toDataURL('image/jpeg',.88),credit:$('cr').value}})});if(r.ok){have[$('where').value]=1;opt().textContent+=' ✓'}say(r.ok?'Saved. Press Next without photo for the next player.':'Could not save the photo.')};

let ready=[];const tried=new Set();
$('auto').onclick=async()=>{const b=$('auto');b.disabled=true;ready=[];$('batch').innerHTML='';$('saveall').hidden=true;
  const todo=players.filter(([n,f])=>f&&!have[pslug(n)]&&!tried.has(n)).slice(0,50);
  for(const [k,[name,file]] of todo.entries()){tried.add(name);say(`Loading ${k+1} of ${todo.length}: ${name}`);
    try{const j=await(await cfetch('https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=800&titles='+encodeURIComponent('File:'+file))).json();
      const i=Object.values(j.query.pages)[0].imageinfo[0],m=i.extmetadata||{},lic=m.LicenseShortName?.value||'';if(!lic||/\b(nc|nd)\b/i.test(lic))continue;
      const pic=await new Promise((ok,no)=>{const t=new Image();t.crossOrigin='anonymous';t.onload=()=>ok(t);t.onerror=no;t.src=i.thumburl});
      const c=document.createElement('canvas');c.width=600;c.height=750;const z=Math.max(600/pic.width,750/pic.height);
      c.getContext('2d').drawImage(pic,(600-pic.width*z)/2,0,pic.width*z,pic.height*z);
      const who=new DOMParser().parseFromString(m.Artist?.value||'','text/html').body.textContent.trim(),image=c.toDataURL('image/jpeg',.82);
      ready.push({slot:pslug(name),image,credit:`Photo: ${who||'see source'}, ${lic}, via Wikimedia Commons (cropped)`});
      const l=document.createElement('label'),im=new Image(),box=document.createElement('input');im.src=image;box.type='checkbox';box.checked=true;l.append(im,box,' '+name);$('batch').append(l)}catch{}}
  b.disabled=false;$('saveall').hidden=!ready.length;say(ready.length?`${ready.length} photos ready. Check each face, then save.`:'No more free photos found in this group. Press the button again.')};
$('saveall').onclick=async()=>{const boxes=[...$('batch').querySelectorAll('input')],photos=ready.filter((_,i)=>boxes[i].checked);if(!photos.length)return say('Tick at least one photo.');
  $('saveall').disabled=true;say('Saving…');const r=await fetch('/api/site',{method:'POST',headers:{...H(),'content-type':'application/json'},body:JSON.stringify({photos})});$('saveall').disabled=false;
  if(!r.ok)return say('Could not save. Please try again.');photos.forEach(p=>have[p.slot]=1);$('batch').innerHTML='';$('saveall').hidden=true;list();size();say(photos.length+' photos saved.')};

const tslug=t=>'pg-t-'+(t.away+' '+t.home+(t.women?' women':'')).toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,38);
async function wide(words){const j=await(await cfetch('https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=12&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1600&gsrsearch='+encodeURIComponent(words+' filetype:bitmap'))).json();
  return Object.values(j.query?.pages||{}).sort((a,b)=>a.index-b.index).map(p=>p.imageinfo?.[0]).find(i=>{const l=i?.extmetadata?.LicenseShortName?.value||'';return l&&!/\b(nc|nd)\b/i.test(l)&&i.width>=1000&&i.width>i.height})}
let secReady=[];
$('autosec').onclick=async()=>{const b=$('autosec');b.disabled=true;secReady=[];$('secs').innerHTML='';$('savesec').hidden=true;
  const tours=((await(await fetch('/api/tours')).json().catch(()=>({}))).items||[]).filter(t=>t.start>Date.now()-10*864e5).slice(0,8);
  const todo=[...tours.map(t=>({slot:tslug(t),name:`${t.away} tour of ${t.home}${t.women?' (Women)':''}`,w:1600,h:900,q:[`${t.away} ${t.home} cricket`,`${t.away}${t.women?" women's":''} national cricket team`,`${t.home} cricket ground`]})),
    ...['Australia', 'India', 'England', 'Pakistan', 'South Africa', 'New Zealand', 'West Indies', 'Sri Lanka', 'Bangladesh', 'Afghanistan', 'Zimbabwe', 'Ireland'].map(n=>({slot:'pg-t-team-'+n.toLowerCase().replace(/ /g,'-'),name:n+' team',w:1600,h:900,q:[n+' national cricket team',n+' cricket team match']})),...[['basics', 'cricket pitch stadium'], ['scoring', 'cricket batsman shot'], ['dismissals', 'cricket stumps wicket'], ['formats', 'cricket trophy'], ['fielding-positions', 'cricket fielder'], ['umpire-signals', 'cricket umpire signal'], ['powerplays', 'cricket field stadium'], ['extras', 'cricket scoreboard'], ['reviews-rain-rules', 'cricket rain covers'], ['glossary', 'cricket bat and ball']].map(([k,q])=>({slot:'pg-t-learn-'+k,name:'Learn: '+k.replace(/-/g,' '),w:1200,h:600,q:[q]})),{slot:'pg-t-hero-players',name:'Players page banner',w:1600,h:500,q:['cricket batsman international match']},...SEC.map(([slot,name,r,q])=>({slot,name,w:1600,h:Math.round(1600/r),q:[q]}))].filter(x=>!have[x.slot]);
  for(const [k,x] of todo.entries()){say(`Looking ${k+1} of ${todo.length}: ${x.name}`);
    try{let i;for(const q of x.q)if(i=await wide(q))break;if(!i)continue;
      const pic=await new Promise((ok,no)=>{const t=new Image();t.crossOrigin='anonymous';t.onload=()=>ok(t);t.onerror=no;t.src=i.thumburl});
      const c=document.createElement('canvas');c.width=x.w;c.height=x.h;const z=Math.max(x.w/pic.width,x.h/pic.height);
      c.getContext('2d').drawImage(pic,(x.w-pic.width*z)/2,(x.h-pic.height*z)/3,pic.width*z,pic.height*z);
      const m=i.extmetadata,who=new DOMParser().parseFromString(m.Artist?.value||'','text/html').body.textContent.trim(),image=c.toDataURL('image/jpeg',.78);
      secReady.push({slot:x.slot,image,credit:`Photo: ${who||'see source'}, ${m.LicenseShortName.value}, via Wikimedia Commons (cropped)`});
      const l=document.createElement('label'),im=new Image(),box=document.createElement('input');im.src=image;box.type='checkbox';box.checked=true;l.append(im,box,' '+x.name);$('secs').append(l)}catch{}}
  b.disabled=false;$('savesec').hidden=!secReady.length;say(secReady.length?`${secReady.length} photos ready. Check them, then save.`:'No new free photos found.')};
$('savesec').onclick=async()=>{const boxes=[...$('secs').querySelectorAll('input')],photos=secReady.filter((_,i)=>boxes[i].checked);if(!photos.length)return say('Tick at least one photo.');
  $('savesec').disabled=true;const r=await fetch('/api/site',{method:'POST',headers:{...H(),'content-type':'application/json'},body:JSON.stringify({photos})});$('savesec').disabled=false;
  if(!r.ok)return say('Could not save. Please try again.');photos.forEach(p=>have[p.slot]=1);$('secs').innerHTML='';$('savesec').hidden=true;list();size();say(photos.length+' photos saved.')};
