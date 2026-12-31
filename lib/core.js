export const json=(b,s=200)=>new Response(JSON.stringify(b),{status:s,headers:{'content-type':'application/json','cache-control':'no-store'}});
export const num=v=>Number.isFinite(+v)&&v!==null&&v!==''?Math.min(100,Math.max(0,+v)):null;
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
export const authed=(r,env)=>!!env.ADMIN_PASSWORD&&r.headers.get('x-admin')===env.ADMIN_PASSWORD;
export const readIndex=async env=>(await env.CACHE.get('news:index','json'))||[];
export const isPublic=i=>!i.draft&&i.at<=Date.now();
export const readMins=t=>Math.max(1,Math.round(String(t||'').split(/\s+/).length/220));
export const goLive=(v,fallback)=>{const t=Date.parse(v||'');return Number.isFinite(t)?t:fallback};
// A secret salt stops anyone working out an address from its saved code
let salt='bf';
export const setSalt=env=>{salt=env.IP_SALT||env.ADMIN_PASSWORD||'bf'};
export async function ipHash(request){const ip=request.headers.get('cf-connecting-ip')||'';return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(salt+ip)))].slice(0,8).map(x=>x.toString(16)).join('')}
