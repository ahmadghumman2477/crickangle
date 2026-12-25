const $=i=>document.getElementById(i),cv=$('cv'),g=cv.getContext('2d');let img=null;
const xi='Player one (c)\nPlayer two\nPlayer three (wk)\nPlayer four\nPlayer five\nPlayer six\nPlayer seven\nPlayer eight\nPlayer nine\nPlayer ten\nPlayer eleven';
// name: [layout, headline, details, help]
const T={'Squad announcement':['list','SQUAD ANNOUNCED',xi,'One player on each line.'],'Playing XI':['list','PLAYING XI',xi,'One player on each line.'],
'Batter stats':['stats','PLAYER NAME','Runs|0\nBalls|0\nFours|0\nSixes|0\nStrike rate|0','Each line: label|number'],'Bowler stats':['stats','PLAYER NAME','Wickets|0\nRuns|0\nOvers|0\nMaidens|0\nEconomy|0','Each line: label|number'],
'Player milestone':['big','MILESTONE','0\nPlayer name\nWhat they achieved','First line is the big text.'],'Match result':['big','RESULT','Team A won\nby 0 runs\nTeam A 0/0 · Team B 0/0','First line is the big text.'],
'Upcoming match':['big','MATCH DAY','Team A v Team B\nTime\nGround','First line is the big text.'],'Toss update':['big','TOSS','Team A\nchose to bat first','First line is the big text.'],
'Breaking news':['big','BREAKING','Your headline here','First line is the big text.'],'Quote':['big','QUOTE','“Type the exact quote”\nSpeaker name','Use real quotes only.'],
'Points table':['list','POINTS TABLE','Team A|0\nTeam B|0\nTeam C|0\nTeam D|0','Each line: team|points'],'Top performers':['list','TOP PERFORMERS','Player one|0\nPlayer two|0\nPlayer three|0','Each line: name|figure'],
'Player comparison':['versus','PLAYER A v PLAYER B','Matches|0|0\nRuns|0|0\nAverage|0|0\nStrike rate|0|0','Each line: label|left|right']};
const S={'Instagram portrait':[1080,1350],'Instagram square':[1080,1080],'Story or reel':[1080,1920],'X or website':[1600,900],'Facebook':[1200,630]};
const opts=o=>Object.keys(o).map(k=>`<option>${k}</option>`).join('');$('type').innerHTML=opts(T);$('size').innerHTML=opts(S);
function fit(text,x,y,max,size,color='#fff',align='left'){g.textAlign=align;g.fillStyle=color;do{g.font=`italic 800 ${size}px 'Barlow Condensed',sans-serif`}while(g.measureText(text).width>max&&(size-=2)>10);g.fillText(text,x,y)}
function draw(){const [W,H]=S[$('size').value],[layout]=T[$('type').value];cv.width=W;cv.height=H;const u=Math.min(W,H)/1080,p=60*u;
g.fillStyle='#071827';g.fillRect(0,0,W,H);
if(img){const z=Math.max(W/img.width,H/img.height);g.drawImage(img,(W-img.width*z)/2,0,img.width*z,img.height*z);const f=g.createLinearGradient(0,0,0,H);f.addColorStop(0,'#07182788');f.addColorStop(.45,'#071827cc');f.addColorStop(1,'#071827f5');g.fillStyle=f;g.fillRect(0,0,W,H)}
g.textBaseline='alphabetic';fit('CRICK/ANGLE',p,p+38*u,W/2,46*u);g.fillStyle='#36BDF2';g.fillRect(p,p+56*u,110*u,8*u);
fit($('title').value,p,p+160*u,W-2*p,96*u);fit($('sub').value,p,p+215*u,W-2*p,38*u,'#36BDF2');
const L=$('rows').value.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,18).map(x=>x.split('|')),top=p+260*u,room=H-top-100*u;
if(layout==='list'){const two=L.length>8&&(W>H||L.length*70*u>room),n=two?Math.ceil(L.length/2):L.length,h=Math.min(84*u,room/(n||1)),cw=(W-2*p-(two?20*u:0))/(two?2:1);
L.forEach((r,i)=>{const x=p+(two&&i>=n?cw+20*u:0),y=top+(two?i%n:i)*h;g.fillStyle='#ffffff14';g.fillRect(x,y,cw,h-8*u);g.fillStyle='#36BDF2';g.fillRect(x,y,7*u,h-8*u);const by=y+h*.63,s=Math.min(42*u,h*.6);fit(r[0],x+24*u,by,cw-(r[1]?150*u:40*u),s);if(r[1])fit(r[1],x+cw-20*u,by,120*u,s,'#36BDF2','right')})}
else if(layout==='stats'){const c=W>H?L.length:2,rows=Math.ceil(L.length/(c||1)),bw=(W-2*p-(c-1)*16*u)/(c||1),bh=Math.min(220*u,room/(rows||1)-16*u),y0=H-90*u-rows*(bh+16*u);
L.forEach((r,i)=>{const x=p+(i%c)*(bw+16*u),y=y0+Math.floor(i/c)*(bh+16*u);g.fillStyle=i?'#ffffff1c':'#36BDF2';g.fillRect(x,y,bw,bh);const col=i?'#fff':'#071827';fit(r[1]||'',x+bw/2,y+bh*.62,bw-20*u,bh*.6,col,'center');fit((r[0]||'').toUpperCase(),x+bw/2,y+bh*.88,bw-20*u,bh*.18,col,'center')})}
else if(layout==='versus'){const h=Math.min(130*u,room/(L.length||1)),y0=H-90*u-L.length*h;L.forEach((r,i)=>{const y=y0+i*h;g.fillStyle='#ffffff14';g.fillRect(p,y,W-2*p,h-10*u);const by=y+h*.6;fit(r[1]||'',p+30*u,by,W*.25,h*.5,'#36BDF2');fit((r[0]||'').toUpperCase(),W/2,by,W*.36,h*.32,'#fff','center');fit(r[2]||'',W-p-30*u,by,W*.25,h*.5,'#36BDF2','right')})}
else{const h=Math.min(150*u,room/(L.length||1)),y0=H-110*u-(L.length-1)*h*.75;L.forEach((r,i)=>fit(r.join(' '),p,y0+i*h*.75,W-2*p,i?52*u:150*u,i?'#fff':'#36BDF2'))}
fit('crickangle.com',W-p,H-40*u,W/2,32*u,'#9fb3c2','right')}
function choose(){const t=T[$('type').value];$('title').value=t[1];$('rows').value=t[2];$('hint').textContent=t[3];draw()}
$('type').onchange=choose;['size','title','sub','rows'].forEach(i=>$(i).oninput=draw);
$('photo').onchange=async e=>{const f=e.target.files[0];try{img=f?await createImageBitmap(f):null}catch{img=null;$('hint').textContent='That file could not be read.'}draw()};
$('dl').onclick=()=>cv.toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`crickangle-${$('type').value.toLowerCase().replace(/ /g,'-')}.png`;a.click()});
choose();document.fonts.load("italic 800 40px 'Barlow Condensed'").then(draw).catch(()=>{});
