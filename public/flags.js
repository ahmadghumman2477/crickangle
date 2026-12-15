const CODES={india:'in',australia:'au',england:'gb-eng',scotland:'gb-sct',ireland:'ie',pakistan:'pk',bangladesh:'bd','sri lanka':'lk',afghanistan:'af','south africa':'za','new zealand':'nz',zimbabwe:'zw',netherlands:'nl',nepal:'np',oman:'om',namibia:'na',canada:'ca',usa:'us','united states':'us','united states of america':'us',uae:'ae','united arab emirates':'ae',italy:'it',uganda:'ug',kuwait:'kw',kenya:'ke','papua new guinea':'pg','hong kong':'hk',jersey:'je',denmark:'dk',germany:'de',singapore:'sg',malaysia:'my',bermuda:'bm'};
function flag(name){
  const c=CODES[String(name).toLowerCase().replace(/\s*(women|under[- ]?19|u19|a)$/i,'').trim()];
  return c?`<img class="fl" src="https://flagcdn.com/w40/${c}.png" alt="" width="24" height="18" loading="lazy">`:'';
}
