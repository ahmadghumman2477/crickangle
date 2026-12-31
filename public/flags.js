const CODES={india:'in',australia:'au',england:'gb-eng',scotland:'gb-sct',ireland:'ie',pakistan:'pk',bangladesh:'bd','sri lanka':'lk',afghanistan:'af','south africa':'za','new zealand':'nz',zimbabwe:'zw',netherlands:'nl',nepal:'np',oman:'om',namibia:'na',canada:'ca',usa:'us','united states':'us','united states of america':'us',uae:'ae','united arab emirates':'ae',italy:'it',uganda:'ug',kuwait:'kw',kenya:'ke','papua new guinea':'pg','hong kong':'hk',jersey:'je',denmark:'dk',germany:'de',singapore:'sg',malaysia:'my',bermuda:'bm',bhutan:'bt',bahrain:'bh',indonesia:'id',qatar:'qa','saudi arabia':'sa',myanmar:'mm',thailand:'th',japan:'jp',china:'cn',philippines:'ph',vanuatu:'vu',fiji:'fj',samoa:'ws',tanzania:'tz',nigeria:'ng',ghana:'gh',rwanda:'rw',botswana:'bw',mozambique:'mz',malawi:'mw','sierra leone':'sl',gambia:'gm','cayman islands':'ky',argentina:'ar',brazil:'br',mexico:'mx',bahamas:'bs',belize:'bz','costa rica':'cr',panama:'pa',peru:'pe',chile:'cl',france:'fr',spain:'es',portugal:'pt',austria:'at',belgium:'be',switzerland:'ch',sweden:'se',norway:'no',finland:'fi',estonia:'ee',romania:'ro',bulgaria:'bg',serbia:'rs',greece:'gr',cyprus:'cy',malta:'mt',israel:'il',turkey:'tr',hungary:'hu','czech republic':'cz',luxembourg:'lu','isle of man':'im',guernsey:'gg',gibraltar:'gi',maldives:'mv',iran:'ir',cambodia:'kh',lesotho:'ls',eswatini:'sz',zambia:'zm',seychelles:'sc',mali:'ml',cameroon:'cm',ethiopia:'et',sudan:'sd',poland:'pl',croatia:'hr',slovenia:'si',latvia:'lv',lithuania:'lt',ukraine:'ua',russia:'ru','south korea':'kr',mongolia:'mn',bolivia:'bo',colombia:'co',ecuador:'ec',uruguay:'uy',paraguay:'py',jamaica:'jm',barbados:'bb',guyana:'gy','trinidad and tobago':'tt'};
function flag(name){
  let n=String(name).toLowerCase(),o;do{o=n;n=n.replace(/\s+(women|men|under[- ]?\d+|u\d+|a|emerging|xi)$/i,'').trim()}while(n!==o);const c=CODES[n];
  return c?`<img class="fl" src="https://flagcdn.com/w40/${c}.png" alt="" width="24" height="18" loading="lazy">`:'';
}
function flags(m){const ti=m.teamInfo||[];return (m.teams||[]).map(n=>{const t=ti.find(x=>x.name===n),h=flag(n);return h||(t&&t.img?`<img class="fl" src="${t.img}" alt="" width="24" height="18" loading="lazy" onerror="this.remove()">`:'')}).join('')}

const _mt=m=>Date.parse((m.dateTimeGMT||m.date||'')+(/Z$/.test(m.dateTimeGMT||'')?'':'Z'))||0;
// How long a match can honestly stay "live" after its start time
function _maxLive(m){const n=(m.name||''),h=36e5,type=String(m.matchType||'').toLowerCase();
  if(type==='t20'||/\bt20|\bt10|premier league|super league|big bash/i.test(n))return 8*h;
  if(type==='odi'||/\bodi\b|vijay hazare|one[- ]day/i.test(n))return 14*h;
  if(type==='test'||/\btest\b|first[- ]class|\b[345][- ]day|ranji|sheffield|county championship|plunket|quaid/i.test(n))return 132*h;
  return 30*h}
function isLive(m){
  if(m.matchEnded)return false;
  if(m.admin)return m.admin==='live'; // set by hand in the Studio
  const t=_mt(m),now=Date.now();
  // no start time means we cannot tell how old it is, so it is never shown as live
  if(!t||t>now+18e5||now-t>_maxLive(m))return false;
  if((m.teams||[]).every(x=>/^tbc$/i.test(String(x).trim())))return false;
  if(m.matchStarted)return true;
  const s=m.status||'';return !!s&&!/start|not started|yet to|tbc|schedule/i.test(s)}
const isUpcoming=m=>!m.matchEnded&&!m.matchStarted&&!isLive(m)&&_mt(m)>Date.now()-36e5;
const _NAT=/^(afghanistan|australia|bangladesh|england|india|ireland|new zealand|pakistan|south africa|sri lanka|west indies|zimbabwe|usa|united states( of america)?|namibia|nepal|netherlands|scotland|oman|canada|uganda|kenya|hong kong|uae|united arab emirates|papua new guinea|italy)$/i;
function imp(m){const n=m.name||'',t=m.teams||[];if(m.admin)return 5;if(/softball/i.test(n))return 0;const women=/women|u19|under[- ]?19/i.test(n),nat=t.length>1&&t.every(x=>_NAT.test(String(x).trim()));
  if(!women&&(nat||/\bicc\b|world cup|tour of|tri[- ]?series|asia cup|champions trophy/i.test(n)))return 4;
  if(women&&(/\bicc\b|world cup|tour of|asia cup/i.test(n)||t.every(x=>_NAT.test(String(x).replace(/\s+(women|under[- ]?\d+|u\d+)$/i,'').trim()))))return 3;
  if(/premier league|big bash|super league|\b(ipl|psl|bbl|bpl|cpl|lpl|mlc|sa20|ilt20)\b|t20 league|ranji|vijay hazare|syed mushtaq/i.test(n))return 2;return 1}

// Site settings are downloaded once and shared by every script on the page
globalThis.siteInfo=()=>globalThis.siteData||(globalThis.siteData=fetch('/api/site').then(r=>r.ok?r.json():null).catch(()=>null));
