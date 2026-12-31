// Full pages, each with its own address, for the boxes on the site
import { DAYS, DAYMORE, FACTS, FACTMORE, RECORDS, NUMBER } from './content.js';

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const nice=k=>new Date(Date.UTC(2024,+k.slice(0,2)-1,+k.slice(3))).toLocaleDateString('en-GB',{day:'numeric',month:'long',timeZone:'UTC'});
const validDay=k=>/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(k||'');
const paras=t=>String(t||'').split(/\n+/).filter(x=>x.trim()).map(p=>`<p>${esc(p)}</p>`).join('');
const settings=async env=>(await env.CACHE.get('site:settings','json'))||{};
const WD={'user-agent':'CrickAngle/1.0 (contact@crickangle.com)'};

// Cricket events and cricketers' birthdays for any date, so the box always matches today
export function pickDay(events,births){
  const clip=s=>String(s||'').slice(0,240);
  return {
    events:(events||[]).filter(e=>/cricket/i.test(e.text||'')).map(e=>({year:e.year,text:clip(e.text)})).slice(0,6),
    born:(births||[]).filter(e=>/cricketer|cricket umpire/i.test(e.text||'')).map(e=>{const [name,...rest]=String(e.text).split(', ');return{year:e.year,name:name.slice(0,60),who:clip(rest.join(', '))}}).sort((a,b)=>b.year-a.year).slice(0,10)
  };
}
async function dayFeed(env,key){
  const ck='day:'+key,saved=await env.CACHE.get(ck,'json');
  if(saved&&Date.now()-saved.at<(saved.ok?7*864e5:36e5))return saved;
  const get=async t=>{const r=await fetch(`https://en.wikipedia.org/api/rest_v1/feed/onthisday/${t}/${key.replace('-','/')}`,{headers:WD,signal:AbortSignal.timeout(7000)});if(!r.ok)throw 0;return (await r.json())[t]};
  const [e,b]=await Promise.allSettled([get('events'),get('births')]);
  const out={at:Date.now(),ok:e.status==='fulfilled'&&b.status==='fulfilled',...pickDay(e.value,b.value)};
  await env.CACHE.put(ck,JSON.stringify(out),{expirationTtl:30*86400});
  return out;
}

export async function today(request,env){
  const url=new URL(request.url);
  let d=url.searchParams.get('d');if(!validDay(d))d=new Date().toISOString().slice(5,10);
  const c=await settings(env),n=Math.floor(Date.parse(new Date().toISOString().slice(0,10))/864e5)%FACTS.length;
  const mine=DAYS.filter(x=>x[0]===d);
  let otd=c.otdText?{text:c.otdText}:mine.length?{year:mine[0][1],text:mine[0][2]}:null,born=[];
  if(!otd){const f=await dayFeed(env,d);if(f.events[0])otd={year:f.events[0].year,text:f.events[0].text};born=f.born}
  return new Response(JSON.stringify({
    date:d,label:nice(d),otd,born:born.slice(0,3),url:'/on-this-day/'+d,
    fact:{text:c.factText||FACTS[n],url:c.factText?'/facts/today':'/facts/'+(n+1)},
    number:c.number?{n:c.number,text:c.numberText||'',url:'/number'}:{n:NUMBER.n,text:NUMBER.text,url:'/records/'+NUMBER.slug}
  }),{headers:{'content-type':'application/json','cache-control':'no-store'}});
}

// Puts a body inside the normal site frame
async function frame(env,url,{title,desc,body,image,status=200}){
  const shell=await (await env.ASSETS.fetch(new URL('/about',url))).text();
  const t=esc(title),d=esc(String(desc||'').slice(0,160)),self=esc(url.origin+url.pathname);
  const html=shell
    .replace(/<main[^>]*>[\s\S]*<\/main>/,()=>`<main id="main" class="w">${body}</main>`)
    .replace(/<title>.*?<\/title>/,()=>`<title>${t} | CrickAngle</title><link rel="canonical" href="${self}">`)
    .replace(/<meta name="description" content="[^"]*">/,()=>`<meta name="description" content="${d}">`)
    .replace(/<meta property="og:title" content="[^"]*">/,()=>`<meta property="og:title" content="${t}">`)
    .replace(/<meta property="og:description" content="[^"]*">/,()=>`<meta property="og:description" content="${d}">`)
    .replace('https://crickangle.com/og.png',()=>image?url.origin+image:'https://crickangle.com/og.png');
  return new Response(html,{status,headers:{'content-type':'text/html;charset=utf-8'}});
}
const img=(c,keys,alt)=>{for(const k of keys){const v=c.photos?.[k];if(v)return{src:`/api/img/slot-${k}?v=${v}`,alt}}return null};
const article=(env,url,c,{kicker,title,lead,html,keys=[],aside=''})=>{
  const pic=img(c,keys,title);
  return frame(env,url,{title,desc:lead,image:pic?.src,body:`<article class="ins"><p class="crumb"><a href="/">Home</a> › ${esc(kicker)}</p><span class="tag">${esc(kicker)}</span><h1>${esc(title)}</h1>${lead?`<p class="lead">${esc(lead)}</p>`:''}${pic?`<img class="ins-img" src="${pic.src}" alt="${esc(pic.alt)}">`:''}${html}${aside}</article>`});
};
const more=(title,links)=>`<nav class="ins-more"><h2>${title}</h2><div>${links.map(([h,t,s])=>`<a href="${h}"><b>${esc(t)}</b>${s?`<span>${esc(s)}</span>`:''}</a>`).join('')}</div></nav>`;
const recordLinks=skip=>more('More records',RECORDS.filter(r=>r.slug!==skip).slice(0,6).map(r=>['/records/'+r.slug,r.n+' · '+r.label,r.who]));

export async function page(request,env,url){
  const p=url.pathname.replace(/\/$/,''),c=await settings(env),own=k=>c.pages?.[k]||'';
  let m;
  if((m=p.match(/^\/records\/([a-z0-9-]+)$/))){
    const r=RECORDS.find(x=>x.slug===m[1]);
    if(r)return article(env,url,c,{kicker:'Cricket records',title:`${r.label}: ${r.who}, ${r.n}`,lead:r.paras[0],keys:['pg-rec-'+r.slug],html:paras(own('rec-'+r.slug)||r.paras.slice(1).join('\n')),aside:recordLinks(r.slug)});
  }
  if((m=p.match(/^\/on-this-day(?:\/(\d\d-\d\d))?$/))){
    const now=new Date().toISOString().slice(5,10),d=validDay(m[1])?m[1]:now;
    const list=DAYS.filter(x=>x[0]===d),f=await dayFeed(env,d),text=own('otd-'+d)||(d===now?c.otdMore||c.otdText:'')||'';
    let html=text?paras(text):list.map(x=>`<h2>${x[1]}</h2><p><b>${esc(x[2])}</b></p>${paras(DAYMORE[d])}`).join('');
    const others=f.events.filter(e=>!list.some(x=>x[1]===e.year));
    if(others.length)html+=`<h2>Also on this date</h2><ul class="ins-list">${others.map(e=>`<li><b>${e.year}</b><span>${esc(e.text)}</span></li>`).join('')}</ul>`;
    if(f.born.length)html+=`<h2>Born on ${nice(d)}</h2><ul class="ins-list">${f.born.map(b=>`<li><b>${b.year}</b><span><a href="/players?q=${encodeURIComponent(b.name)}">${esc(b.name)}</a>${b.who?' · '+esc(b.who):''}</span></li>`).join('')}</ul>`;
    const near=[...DAYS].sort((a,b)=>a[0].localeCompare(b[0])),i=near.findIndex(x=>x[0]>d),next=[0,1,2,3].map(k=>near[((i<0?0:i)+k)%near.length]);
    return article(env,url,c,{kicker:'On this day',title:`Cricket on ${nice(d)}`,lead:(d===now&&c.otdText)||list[0]?.[2]||f.events[0]?.text||`Cricket history and birthdays for ${nice(d)}.`,keys:['pg-otd-'+d,...(d===now?['otd']:[])],html:html||'<p>Nothing is listed for this date yet.</p>',aside:more('Coming dates in history',next.map(x=>['/on-this-day/'+x[0],nice(x[0])+' '+x[1],x[2]]))});
  }
  if((m=p.match(/^\/facts\/(today|\d{1,2})$/))){
    const i=m[1]==='today'?null:+m[1]-1,title=i===null?c.factText:FACTS[i];
    if(title)return article(env,url,c,{kicker:'Fact of the day',title:'Did you know?',lead:title,keys:i===null?['pg-fact']:['pg-fact-'+(i+1)],html:paras(i===null?c.factMore:own('fact-'+(i+1))||FACTMORE[i]),aside:more('More cricket facts',FACTS.map((t,k)=>['/facts/'+(k+1),t]).filter((_,k)=>k!==i).slice(0,5))});
  }
  if(p==='/number'){
    const r=c.number?null:RECORDS.find(x=>x.slug===NUMBER.slug);
    return article(env,url,c,{kicker:'Number crunching',title:c.number?`${c.number}: ${c.numberText||''}`:`${NUMBER.n}: ${NUMBER.text}`,lead:c.number?c.numberText:r.paras[0],keys:['pg-number'],html:paras(c.number?c.numberMore:r.paras.slice(1).join('\n')),aside:recordLinks(r?.slug)});
  }
  if(p==='/spotlight'&&!c.player)return Response.redirect(url.origin+'/players',302);
  if(p==='/spotlight'&&c.player){
    const s=c.player,pic=s.img?`<img class="ins-img tall" src="/api/img/player?v=${s.v}" alt="${esc(s.name)}">${s.credit?`<small>Photo: ${esc(s.credit)}</small>`:''}`:'';
    return frame(env,url,{title:s.name+' – player spotlight',desc:s.note,image:s.img?'/api/img/player?v='+s.v:'',body:`<article class="ins"><p class="crumb"><a href="/">Home</a> › Player spotlight</p><span class="tag">${esc(s.team||'Player spotlight')}</span><h1>${esc(s.name)}</h1>${s.note?`<p class="lead">${esc(s.note)}</p>`:''}${pic}${paras(s.more)}<p><a class="btn" href="/players?q=${encodeURIComponent(s.name)}">Career statistics</a></p></article>`});
  }
  if(p==='/breaking'&&c.breaking&&c.breakingStory)
    return article(env,url,c,{kicker:'Breaking news',title:c.breaking,lead:'',keys:['pg-breaking'],html:paras(c.breakingStory),aside:'<p><a class="btn" href="/latest">More cricket news</a></p>'});
  if(p==='/world-cup-2027')return worldCup(env,url,c);
  return frame(env,url,{title:'Page not found',desc:'',status:404,body:'<article class="ins"><h1>Page not found</h1><p><a class="btn" href="/">Back to the homepage</a></p></article>'});
}

function worldCup(env,url,c){
  const table=rows=>`<div class="scroll"><table class="ins-table">${rows.map((r,i)=>`<tr>${r.map(x=>i?`<td>${x}</td>`:`<th>${x}</th>`).join('')}</tr>`).join('')}</table></div>`;
  const teams=['South Africa','Zimbabwe','Australia','India','Pakistan','England','New Zealand','Sri Lanka','Bangladesh','Afghanistan'];
  const html=`<dl class="facts"><div><dt>Dates</dt><dd>2 Oct – 21 Nov 2027</dd></div><div><dt>Hosts</dt><dd>South Africa, Zimbabwe, Namibia</dd></div><div><dt>Teams</dt><dd>14</dd></div><div><dt>Matches</dt><dd>57</dd></div><div><dt>Venues</dt><dd>12</dd></div><div><dt>Final</dt><dd>21 Nov, Johannesburg</dd></div></dl>
<h2>How the tournament works</h2>
<p>The World Cup opens with a short Super Series between the three lowest seeded teams. They play three matches and the winner moves into the group stage.</p>
<p>The group stage runs from 7 to 24 October with 12 teams in two groups of six. The top three in each group go through, together with the best fourth placed side.</p>
<p>Those seven teams play each other once in the Super 7, which has 21 matches. The top four reach the semi-finals: first plays fourth and second plays third.</p>
<p>The semi-finals are at Newlands in Cape Town and in Centurion. The final is at the Wanderers in Johannesburg on 21 November.</p>
<h2>Teams</h2><p>Ten teams have their places. The other four will come from the qualifying tournament, played from 26 February to 21 March 2027. Namibia, one of the hosts, also has to qualify.</p>
<div class="ins-teams">${teams.map(t=>`<a href="/fixtures?team=${encodeURIComponent(t)}#schedule" data-team="${t}">${t}</a>`).join('')}</div>
<h2>Venues</h2>${table([['Country','City','Ground'],
['South Africa','Johannesburg','Wanderers'],['South Africa','Cape Town','Newlands'],['South Africa','Centurion','Centurion Park'],['South Africa','Durban','Kingsmead'],['South Africa','Gqeberha','St George’s Park'],['South Africa','Paarl','Boland Park'],['South Africa','Bloemfontein','Mangaung Oval'],['South Africa','KuGompo City','Buffalo Park'],['Zimbabwe','Harare','Harare Sports Club'],['Zimbabwe','Bulawayo','Queens Sports Club'],['Zimbabwe','Victoria Falls','Mosi-oa-Tunya'],['Namibia','Windhoek','Namibia Cricket Ground']])}
<h2>Holders</h2><p>Australia are the defending champions. They beat India in the 2023 final in Ahmedabad.</p>`;
  return article(env,url,c,{kicker:'ICC tournament',title:'Men’s Cricket World Cup 2027',lead:'The 50-over World Cup comes to southern Africa in October and November 2027, with 14 teams and 57 matches.',keys:['wc'],html:own(c,'wc')+html,aside:'<script src="/flags.js"></script><script>document.querySelectorAll(".ins-teams a").forEach(a=>a.insertAdjacentHTML("afterbegin",flag(a.dataset.team)))</script>'});
}
const own=(c,k)=>paras(c.pages?.[k]);

export const PAGE_PATHS=/^\/(records\/|on-this-day(\/|$)|facts\/|number\/?$|spotlight\/?$|breaking\/?$|world-cup-2027\/?$)/;
export const SITEMAP=['world-cup-2027','on-this-day',...[...new Set(DAYS.map(d=>d[0]))].map(d=>'on-this-day/'+d),...RECORDS.map(r=>'records/'+r.slug),...FACTS.map((_,i)=>'facts/'+(i+1))];
