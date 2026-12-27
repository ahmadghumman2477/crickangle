const $=i=>document.getElementById(i),H=()=>({'x-admin':sessionStorage.pw||''}),say=t=>$('msg').textContent=t;
let pick=null,img=null,url='',design=0,published=false;
const STOP=new Set('the a an and or of to in on for with at as by from is are was be has have his her their after before over says said will new cricket vs'.split(' '));
const words=t=>new Set(String(t).toLowerCase().replace(/ - [^-]+$/,'').replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w.length>1&&!STOP.has(w)));
// same story when at least 3 key words and half of the shorter headline match
const same=(a,b)=>{const x=words(a),y=words(b),n=[...x].filter(w=>y.has(w)).length;return n>=3&&n/Math.min(x.size,y.size)>=.5};
const used=()=>{try{return JSON.parse(localStorage.usedNews||'[]')}catch{return[]}};
const mine=async()=>{const r=await fetch('/api/news',{headers:H(),cache:'no-store'}).catch(()=>null);return r?.ok?(await r.json()).items||[]:null};
const match=(title,link,list)=>used().some(u=>u.link===link||same(u.title,title))?{}:list.find(i=>same(i.title,title));
$('fetch').onclick=async()=>{say('Fetching…');try{const r=await fetch('/api/radar?q='+encodeURIComponent($('q').value),{headers:H()});if(!r.ok)throw 0;const items=(await r.json()).items||[];$('news').innerHTML='';pick=null;const site=await mine(),list=site||[];let hidden=0;
for(const i of items){const b=document.createElement('button');b.type='button';b.className='n';b.textContent=`${i.title} · ${i.source} · ${new Date(i.date).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}`;b.onclick=()=>{pick=i;document.querySelectorAll('.n').forEach(x=>x.classList.toggle('on',x===b));say('Selected. Now press Copy request.')};const old=match(i.title,i.link,list);if(old){hidden++;b.hidden=true;b.dataset.old=1;b.textContent='✓ Already on your website · '+b.textContent;b.style.opacity='.6'}$('news').append(b)}
if(hidden){const t=document.createElement('button');t.type='button';t.className='btn';t.textContent=`Show ${hidden} already posted`;t.onclick=()=>{$('news').querySelectorAll('[data-old]').forEach(x=>x.hidden=false);t.remove()};$('news').append(t)}
say(site===null?'Could not check your old stories, so repeats may show.':items.length?`Tap a headline. ${hidden} already on your website.`:'No headlines found.')}catch{say('Could not fetch news. Try again.')}};
$('copy').onclick=async()=>{if(!pick)return say('Tap a headline first.');const t=`You write for CrickAngle, an independent cricket publication. Search the web and verify this story.\nHeadline: ${pick.title}\nSource: ${pick.source} ${pick.link}\nRules: write in your own words; never invent quotes, scores or statistics; if you cannot confirm something leave it out; add your sources. Article 5 to 7 short paragraphs. X text under 230 characters. Do not add any website link.\nReply with JSON only:\n{"headline":"","category":"","summary":"","article":"","instagram":"","x":"","facebook":"","poster_headline":"max 8 words","poster_line":"short line","sources":[""]}`;
try{await navigator.clipboard.writeText(t);say('Copied. Paste it into ChatGPT.')}catch{$('ans').value=t;say('Copy the text from the box, then clear it.')}};
$('use').onclick=()=>{const s=$('ans').value,a=s.indexOf('{'),b=s.lastIndexOf('}');let d;try{d=JSON.parse(s.slice(a,b+1))}catch{return say('The answer is not complete. Ask ChatGPT to "reply with the full JSON only".')}
if(!d.headline||!d.article)return say('The headline or article is missing.');for(const k of ['headline','category','summary','article','instagram','x','facebook'])$(k).value=d[k]||'';
const src=(d.sources||[]).filter(u=>/^https?:/.test(u));if(!src.length)say('No source links were given. Check the facts carefully.');else say('Read it and check the facts before publishing.');if(src.length)$('article').value+='\n\nSources:\n'+src.join('\n');
$('ph').value=d.poster_headline||d.headline;$('pl').value=d.poster_line||'';published=false;url='';$('link').textContent='';$('pub').disabled=false;$('step').hidden=false;draw()};
function jpeg(){if(!img)return'';const z=Math.min(1,1400/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=img.width*z;c.height=img.height*z;c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.85)}
$('pub').onclick=async()=>{if(published||!confirm('Have you checked the facts? Publish this story now?'))return;$('pub').disabled=true;say('Checking for a repeat…');const list=await mine()||[],dup=list.find(i=>same(i.title,$('headline').value));
if(dup&&!confirm('A similar story is already on your website:\n\n'+dup.title+'\n\nPublish anyway?')){$('pub').disabled=false;return say('Not published.')}say('Publishing…');
const r=await fetch('/api/news',{method:'POST',headers:{...H(),'content-type':'application/json'},body:JSON.stringify({title:$('headline').value,category:$('category').value||'News',summary:$('summary').value,body:$('article').value,credit:$('credit').value,image:jpeg()||undefined,draft:false})}).catch(()=>null);
if(!r?.ok){$('pub').disabled=false;return say('Could not publish. Check your login or the daily storage limit.')}
published=true;try{localStorage.usedNews=JSON.stringify([{title:pick?.title||$('headline').value,link:pick?.link||''},...used()].slice(0,100))}catch{}url=location.origin+'/story/'+(await r.json()).id;const a=document.createElement('a');a.href=url;a.target='_blank';a.textContent=url;$('link').append(a);
$('facebook').value+='\n\nRead more: '+url;$('x').value+='\n'+url;$('instagram').value+='\n\nFull story: link in bio (crickangle.com)';say('Published. The link is added to your captions.')};
$('photo').onchange=async e=>{const f=e.target.files[0];try{img=f?await createImageBitmap(f):null}catch{img=null;say('That photo could not be read.')}draw()};
function wrap(g,text,w){const out=[];let l='';for(const word of text.split(/\s+/)){const t=l?l+' '+word:word;if(g.measureText(t).width>w&&l){out.push(l);l=word}else l=t}out.push(l);return out}
// background, accent, text, headline position, style
const D=[['#071827','#36BDF2','#fff','bottom','fade'],['#071827','#36BDF2','#fff','top','fade'],['#36BDF2','#071827','#071827','bottom','band'],['#ffffff','#1186bd','#071827','bottom','band'],['#8f0d17','#ffd24a','#fff','bottom','fade'],['#071827','#36BDF2','#fff','middle','frame'],['#0d2b1f','#7ee0a1','#fff','bottom','side'],['#111111','#ff7a1a','#fff','top','band']];
function paint(c,n){const [W,H]=$('size').value.split('x').map(Number),[bg,ac,tx,pos,style]=D[n],g=c.getContext('2d'),u=Math.min(W,H)/1080,p=64*u;c.width=W;c.height=H;g.fillStyle=bg;g.fillRect(0,0,W,H);
if(img){const z=Math.max(W/img.width,H/img.height);g.drawImage(img,(W-img.width*z)/2,0,img.width*z,img.height*z)}
let size=(W>H?84:100)*u,lines;do{g.font=`italic 800 ${size}px 'Barlow Condensed',sans-serif`;lines=wrap(g,$('ph').value.toUpperCase(),W-2*p);size-=4}while(lines.length>(W>H?3:4)&&size>30*u);
const lh=size*1.08,block=lines.length*lh+110*u,y=pos==='top'?120*u:pos==='middle'?(H-block)/2:H-block-90*u;
if(style==='band'){g.fillStyle=bg;g.fillRect(0,y-30*u,W,block+40*u)}else{const f=g.createLinearGradient(0,pos==='top'?y+block+200*u:y-250*u,0,pos==='top'?0:y+80*u);f.addColorStop(0,bg+'00');f.addColorStop(1,bg+'ee');g.fillStyle=img?f:bg+'00';g.fillRect(0,pos==='top'?0:y-250*u,W,pos==='top'?y+block+200*u:H-y+250*u)}
if(style==='frame'){g.fillStyle=bg+'cc';g.fillRect(p/2,y-30*u,W-p,block+40*u);g.strokeStyle=ac;g.lineWidth=8*u;g.strokeRect(p/2,y-30*u,W-p,block+40*u)}
if(style==='side'){g.fillStyle=ac;g.fillRect(p/2,y,12*u,block-30*u)}
g.textAlign='left';g.fillStyle=tx;g.font=`italic 800 ${size}px 'Barlow Condensed',sans-serif`;lines.forEach((l,i)=>g.fillText(l,p,y+(i+1)*lh));
g.fillStyle=ac;g.font=`700 ${34*u}px Inter,sans-serif`;g.fillText($('pl').value,p,y+lines.length*lh+60*u,W-2*p);
g.fillStyle='#071827';g.fillRect(p,pos==='top'?H-100*u:36*u,330*u,64*u);g.fillStyle='#fff';g.font=`italic 800 ${42*u}px 'Barlow Condensed',sans-serif`;g.fillText('CRICK/ANGLE',p+18*u,(pos==='top'?H-100*u:36*u)+46*u);
g.textAlign='right';g.fillStyle=style==='band'||!img?ac:'#fff';g.font=`600 ${28*u}px Inter,sans-serif`;g.fillText('crickangle.com',W-p,pos==='top'?H-55*u:H-34*u)}
function draw(){const box=$('dz');box.innerHTML='';D.forEach((_,i)=>{const c=document.createElement('canvas');paint(c,i);c.tabIndex=0;c.setAttribute('aria-label','Design '+(i+1));const sel=()=>{design=i;box.querySelectorAll('canvas').forEach(x=>x.style.outline=x===c?'4px solid #36BDF2':'')};c.onclick=sel;c.onkeydown=e=>{if(e.key==='Enter')sel()};if(i===design)c.style.outline='4px solid #36BDF2';box.append(c)})}
['ph','pl','size'].forEach(i=>$(i).oninput=draw);
const blob=()=>new Promise(o=>$('dz').children[design].toBlob(o,'image/png'));
$('dl').onclick=async()=>{const a=document.createElement('a');a.href=URL.createObjectURL(await blob());a.download='crickangle-post.png';a.click()};
$('share').onclick=async()=>{const file=new File([await blob()],'crickangle-post.png',{type:'image/png'});if(navigator.canShare?.({files:[file]}))try{await navigator.share({files:[file],text:$('instagram').value})}catch{}else say('Sharing is not available on this device. Use Download.')};
document.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{await navigator.clipboard.writeText($(b.dataset.copy).value);say('Copied.')});
$('tw').onclick=()=>window.open('https://x.com/intent/post?text='+encodeURIComponent($('x').value),'_blank','noopener');
$('fb').onclick=()=>window.open('https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(url||location.origin),'_blank','noopener');
async function open_(){if(!(await fetch('/api/auth',{headers:H()})).ok){say(sessionStorage.pw?'Wrong password.':'');return}say('');$('lg').hidden=true;$('app').hidden=false}
$('lg').onsubmit=e=>{e.preventDefault();sessionStorage.pw=$('pw').value;open_()};if(sessionStorage.pw)open_();
