// Shared reader for player career figures
const API='https://en.wikipedia.org/w/api.php?format=json&origin=*&';
const pe=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const call=async q=>{const r=await fetch(API+q);if(!r.ok)throw 0;return r.json()};
function plain(v){
  let s=String(v||'').replace(/<!--[\s\S]*?-->/g,'').replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g,'').replace(/\{\{(?:nowrap|small)\|([^{}]*)\}\}/gi,'$1').replace(/\{\{(?:cr|crw|cr-rt)\|([^{}|]*)[^{}]*\}\}/gi,'$1');
  for(let i=0;i<4;i++)s=s.replace(/\{\{[^{}]*\}\}/g,'');
  return s.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g,'$1').replace(/<br\s*\/?>/gi,', ').replace(/<[^>]+>|'{2,}/g,'').replace(/&nbsp;/g,' ').replace(/&ndash;/g,'–').replace(/\s+/g,' ').trim();
}
function infobox(text){
  const at=text.search(/\{\{\s*Infobox cricketer/i);if(at<0)return null;
  const f={};let depth=0,link=0,part='',parts=[];
  for(let i=at;i<text.length;i++){const two=text.substr(i,2);
    if(two==='{{'){depth++;part+=two;i++}else if(two==='}}'){depth--;i++;if(!depth){parts.push(part);break}part+=two}
    else if(two==='[['){link++;part+=two;i++}else if(two===']]'){link--;part+=two;i++}
    else if(text[i]==='|'&&depth===1&&!link){parts.push(part);part=''}else part+=text[i]}
  for(const p of parts){const k=p.indexOf('=');if(k>0)f[p.slice(0,k).trim().toLowerCase()]=p.slice(k+1).trim()}
  return f;
}
function born(v){const m=String(v||'').match(/\{\{\s*birth[ _]date[^}]*?\|(\d{4})\|(\d{1,2})\|(\d{1,2})/i);return m?new Date(Date.UTC(+m[1],m[2]-1,+m[3])).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}):''}
