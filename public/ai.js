const $=i=>document.getElementById(i),H=()=>({'x-admin':sessionStorage.pw||''}),say=t=>$('msg').textContent=t;
const story=['headline','summary','article','category','social_caption','source_urls'];
const T={article:['News article',story],preview:['Match preview',story],report:['Match report',story],profile:['Player profile',story],
spotlight:['Player spotlight',['player_name','team','role','headline','short_description','full_description','career_highlights','source_urls','social_caption']],
fact:['Fact of the day',['fact','detail','source_urls']],history:['On this day',['year','event','explanation','source_urls']],quote:['Quote of the day',['quote','speaker','source_urls']],
week:['Weekly plan',['days']],quiz:['Cricket quiz',['questions']],social:['Social captions and poster text',['instagram','x','facebook','poster_text']],
headline:['Better headlines',['headlines']],seo:['Search title and description',['seo_title','meta_description']],proof:['Proofread or rewrite',['text','changes']]};
$('task').innerHTML=Object.entries(T).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('');
const LIST=['source_urls','career_highlights','days','questions','headlines','changes'],NEED=['article','preview','report','profile','spotlight','fact','history','quote'];
function prompt_(){const k=$('task').value,shape=Object.fromEntries(T[k][1].map(f=>[f,LIST.includes(f)?[]:'']));
if(k==='week')shape.days=[{day:'Monday',player:'',quote:'',by:'',fact:'',story_idea:''}];if(k==='quiz')shape.questions=[{question:'',options:['','','',''],correct:'',explanation:''}];
return `You are helping CrickAngle, an independent cricket publication. Task: ${T[k][0]}.\nToday: ${new Date().toDateString()}.\nTopic or text: ${$('topic').value||'(choose a timely cricket topic)'}\nRules: search the web where facts are needed. Never invent scores, statistics, quotes, records or events. Put real source links in source_urls. If something cannot be verified, leave it empty and say so. Write in your own words.\nReply with JSON only, exactly this shape:\n${JSON.stringify(shape,null,2)}`}
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(prompt_());say('Request copied.')}catch{$('ans').value=prompt_();say('Copy the text from the box, then clear it.')}};
function parse(t){const a=t.indexOf('{'),b=t.lastIndexOf('}');if(a<0||b<a)throw new Error('There is no complete answer in the box. Ask the AI to "reply with the full JSON again".');
const s=t.slice(a,b+1);for(const c of [s,s.replace(/[“”]/g,'"').replace(/,\s*([}\]])/g,'$1')])try{return JSON.parse(c)}catch{}
throw new Error('The answer is not valid JSON. Ask the AI to "fix the JSON and reply with JSON only".')}
let data,kind;
$('check').onclick=()=>{$('out').innerHTML='';try{data=parse($('ans').value);kind=$('task').value;const miss=T[kind][1].filter(f=>!data[f]||(Array.isArray(data[f])&&!data[f].length));
if(miss.length)throw new Error('Missing: '+miss.join(', ')+'. Ask the AI to fill these in.');
if(NEED.includes(kind)&&!data.source_urls.some(u=>/^https?:\/\//.test(u)))throw new Error('No source link. Check the facts and ask for sources.');show();say('Read it carefully and open the source links before saving.')}catch(e){say(e.message)}};
function show(){const out=$('out');out.className='card';T[kind][1].forEach(f=>{const l=document.createElement('label'),x=document.createElement('textarea'),v=data[f];l.textContent=f.replace(/_/g,' ');x.dataset.f=f;x.style.width='100%';x.value=typeof v==='string'||typeof v==='number'?v:JSON.stringify(v,null,2);x.rows=Math.min(14,Math.ceil(x.value.length/70)+1);l.style.display='block';l.append(x);out.append(l)});
const btn=(t,fn)=>{const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=t;b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){say(e.message||'Could not finish.')}b.disabled=false};out.append(b,' ')};
const edited=()=>Object.fromEntries([...out.querySelectorAll('textarea')].map(x=>{let v=x.value;if(LIST.includes(x.dataset.f))v=JSON.parse(v);return[x.dataset.f,v]}));
btn('Copy result',async()=>{await navigator.clipboard.writeText(JSON.stringify(edited(),null,2));say('Copied.')});
if(T[kind][1]===story)btn('Save as draft',async()=>{const d=edited();await send('/api/news',{title:d.headline,category:d.category,summary:d.summary,body:d.article+'\n\nSources:\n'+d.source_urls.join('\n'),draft:true});keep(d.headline);say('Saved as a draft. Open Stories in admin to review it.')});
if(['fact','quote','spotlight','week'].includes(kind)){if(kind!=='week'){const s=document.createElement('select');s.id='day';s.innerHTML=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map((n,i)=>`<option value="${i}"${i===new Date().getDay()?' selected':''}>${n}</option>`).join('');out.append(s,' ')}
btn('Save to weekly plan',async()=>{const d=edited(),r=await fetch('/api/site');if(!r.ok)throw new Error('Could not read the current plan.');const old=(await r.json()).week||[],week=Array.from({length:7},(_,i)=>({player:'',quote:'',by:'',fact:'',...old[i]}));
if(kind==='week')for(const x of d.days){const i=['sun','mon','tue','wed','thu','fri','sat'].indexOf(String(x.day).slice(0,3).toLowerCase());if(i>=0)for(const k of ['player','quote','by','fact'])if(x[k])week[i][k]=x[k]}
else{const w=week[$('day').value];if(kind==='fact')w.fact=d.fact;if(kind==='quote'){w.quote=d.quote;w.by=d.speaker}if(kind==='spotlight')w.player=d.player_name}
await send('/api/site',{week});keep(T[kind][0]);say('Saved to the weekly plan.')})}}
async function send(u,body){const r=await fetch(u,{method:'POST',headers:{...H(),'content-type':'application/json'},body:JSON.stringify(body)});if(!r.ok)throw new Error('The site did not accept it. Check your login or the daily storage limit.')}
const hist=()=>{try{return JSON.parse(localStorage.aiHist||'[]')}catch{return[]}};
function keep(n){try{localStorage.aiHist=JSON.stringify([`${new Date().toLocaleDateString('en-GB')} · ${n}`,...hist()].slice(0,10))}catch{}list()}
function list(){$('hist').innerHTML='';hist().forEach(t=>{const l=document.createElement('li');l.textContent=t;$('hist').append(l)})}
async function open_(){if(!(await fetch('/api/auth',{headers:H()})).ok){say(sessionStorage.pw?'Wrong password.':'');return}say('');$('lg').hidden=true;$('app').hidden=false;list()}
$('lg').onsubmit=e=>{e.preventDefault();sessionStorage.pw=$('pw').value;open_()};if(sessionStorage.pw)open_();
