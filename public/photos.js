const $=i=>document.getElementById(i),slug=n=>'pg-p-'+n.toLowerCase().replace(/[^a-z0-9]+/g,'-'),say=t=>$('msg').textContent=t,H=()=>({'x-admin':sessionStorage.pw||''});
const PL=['Babar Azam','Virat Kohli','MS Dhoni','Joe Root','Steve Smith','Rohit Sharma','Ben Stokes','Kane Williamson','Jasprit Bumrah','Pat Cummins','Shaheen Afridi','Rashid Khan','Kagiso Rabada','Smriti Mandhana'];
const cv=$('cv'),g=cv.getContext('2d');let img,x=0,y=0,drag;
async function open_(){const r=await fetch('/api/auth',{headers:H()});if(!r.ok){say(sessionStorage.pw?'Wrong password.':'');return}say('');$('lg').hidden=true;$('app').hidden=false;
  const s=await(await fetch('/api/site')).json().catch(()=>({})),has=k=>s.photos?.[k]?' (has photo)':' (no photo)';
  $('where').innerHTML=PL.map(n=>`<option value="${slug(n)}" data-n="${n}" data-r="0.8">Player: ${n}${has(slug(n))}</option>`).join('')+`<option value="wtc" data-r="2.6">Homepage: Test Championship background${has('wtc')}</option><option value="tours" data-r="1.78">Homepage: Upcoming tours${has('tours')}</option>`;size()}
$('lg').onsubmit=e=>{e.preventDefault();sessionStorage.pw=$('pw').value;open_()};if(sessionStorage.pw)open_();
const opt=()=>$('where').selectedOptions[0];
function size(){const r=+opt().dataset.r;cv.width=r<1?800:1600;cv.height=Math.round(cv.width/r);x=y=0;draw();$('find').hidden=!opt().dataset.n;$('res').innerHTML=''}
function draw(){g.fillStyle='#102d43';g.fillRect(0,0,cv.width,cv.height);if(!img)return;const s=Math.max(cv.width/img.width,cv.height/img.height)*$('zoom').value,w=img.width*s,h=img.height*s;
  x=Math.min(0,Math.max(cv.width-w,x));y=Math.min(0,Math.max(cv.height-h,y));g.drawImage(img,x,y,w,h)}
function load(src,credit){const i=new Image();i.crossOrigin='anonymous';i.onload=()=>{img=i;x=y=0;$('zoom').value=1;$('cr').value=credit;draw();say(i.width<600?'This photo is small and may look blurry.':'')};i.onerror=()=>say('That photo could not be opened.');i.src=src}
const file=f=>f&&load(URL.createObjectURL(f),'');
$('where').onchange=()=>{img=null;$('cr').value='';size()};$('file').onchange=e=>file(e.target.files[0]);$('zoom').oninput=draw;
$('drop').ondragover=e=>e.preventDefault();$('drop').ondrop=e=>{e.preventDefault();file(e.dataTransfer.files[0])};
cv.onpointerdown=e=>{drag=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)};cv.onpointerup=cv.onpointercancel=()=>drag=null;
cv.onpointermove=e=>{if(!drag)return;const k=cv.width/cv.clientWidth;x+=(e.clientX-drag[0])*k;y+=(e.clientY-drag[1])*k;drag=[e.clientX,e.clientY];draw()};
$('find').onclick=async()=>{say('Searching Wikimedia Commons…');try{const j=await(await fetch('https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=12&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1280&gsrsearch='+encodeURIComponent(opt().dataset.n+' cricketer filetype:bitmap'))).json();
  const list=Object.values(j.query?.pages||{}).map(p=>p.imageinfo?.[0]).filter(Boolean);$('res').innerHTML='';say(list.length?'Check that the picture really shows this player, then tap it.':'No free photo found.');
  for(const i of list){const m=i.extmetadata||{},who=new DOMParser().parseFromString(m.Artist?.value||'','text/html').body.textContent.trim(),t=new Image();t.src=i.thumburl;t.alt=who;t.onclick=()=>load(i.thumburl,`Photo: ${who||'see source'}, ${m.LicenseShortName?.value||''}, via Wikimedia Commons (cropped)`);$('res').append(t)}}catch{say('Search is not available right now.')}};
$('save').onclick=async()=>{if(!img)return say('Choose a photo first.');say('Saving…');const r=await fetch('/api/site',{method:'POST',headers:{...H(),'content-type':'application/json'},body:JSON.stringify({photo:{slot:$('where').value,image:cv.toDataURL('image/jpeg',.88),credit:$('cr').value}})});say(r.ok?'Saved. Refresh the website to see it.':'Could not save the photo.')};
