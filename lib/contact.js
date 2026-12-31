import { replyEmail, ackEmail, alertEmail } from '../functions/email.js';
import { json, authed } from './core.js';

export async function contact(request,env){
  const b=await request.json().catch(()=>null);if(!b)return json({error:'bad request'},400);
  if(b.website)return json({ok:true});
  if(env.TURNSTILE_SECRET&&env.TURNSTILE_SITE_KEY){
    const check=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:env.TURNSTILE_SECRET,response:String(b['cf-turnstile-response']||'')})}).then(r=>r.json()).catch(()=>null);
    if(!check?.success)return json({error:'Please complete the spam check and try again.'},400);
  }
  const name=String(b.name||'').trim().slice(0,80),email=String(b.email||'').trim().slice(0,120),subject=String(b.subject||'General question').replace(/[\r\n]/g,' ').slice(0,60),message=String(b.message||'').trim().slice(0,3000);
  if(!name||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)||message.length<10)return json({error:'Please enter your name, a valid email address and a message of at least 10 characters.'},400);
  const ip=request.headers.get('cf-connecting-ip')||'',h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode((env.IP_SALT||env.ADMIN_PASSWORD||'')+'c'+ip)))].slice(0,8).map(x=>x.toString(16)).join(''),k='rl:'+h,n=Number(await env.CACHE.get(k))||0;
  if(n>=5)return json({error:'Too many messages from your connection. Please try again later.'},429);
  await env.CACHE.put(k,String(n+1),{expirationTtl:3600});
  const m={id:Date.now().toString(36),at:Date.now(),name,email,subject,message};
  const list=(await env.CACHE.get('msg:list','json'))||[];list.unshift(m);await env.CACHE.put('msg:list',JSON.stringify(list.slice(0,100)));
  // one acknowledgement per address per day, so the form cannot be used to flood someone
  if(env.RESEND_API_KEY)try{const a='rl:ack:'+[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(email.toLowerCase())))].slice(0,8).map(x=>x.toString(16)).join('');
    if(!await env.CACHE.get(a)){await env.CACHE.put(a,'1',{expirationTtl:86400});await fetch('https://api.resend.com/emails',{method:'POST',headers:{authorization:'Bearer '+env.RESEND_API_KEY,'content-type':'application/json'},body:JSON.stringify({from:'CrickAngle <contact@crickangle.com>',to:[email],reply_to:'contact@crickangle.com',...ackEmail(subject,m.id)})})}}catch{}
  try{
    if(env.MAILER&&env.NOTIFY_TO){
      const {EmailMessage}=await import('cloudflare:email');
      const alert=alertEmail(m),edge='ca'+m.id,safe=t=>t.replace(/[\r\n]/g,' ');
      const raw=[`From: CrickAngle Website <contact@crickangle.com>`,`To: ${env.NOTIFY_TO}`,`Reply-To: ${email}`,`Subject: [CrickAngle] ${safe(subject)} from ${safe(name)}`,`Message-ID: <${m.id}@crickangle.com>`,`Date: ${new Date().toUTCString()}`,'MIME-Version: 1.0',`Content-Type: multipart/alternative; boundary="${edge}"`,'',`--${edge}`,'Content-Type: text/plain; charset=utf-8','',alert.text,`--${edge}`,'Content-Type: text/html; charset=utf-8','',alert.html,`--${edge}--`,''].join('\r\n');
      await env.MAILER.send(new EmailMessage('contact@crickangle.com',env.NOTIFY_TO,raw));
    }
  }catch{}
  return json({ok:true});
}
export async function messages(request,env,url){
  if(!authed(request,env))return json({error:'no'},401);
  const list=(await env.CACHE.get('msg:list','json'))||[];
  if(request.method==='DELETE'){const id=url.searchParams.get('id');await env.CACHE.put('msg:list',JSON.stringify(list.filter(m=>m.id!==id)));return json({ok:true})}
  return json({items:list});
}
export async function reply(request,env){
  if(!authed(request,env))return json({error:'no'},401);
  const b=await request.json().catch(()=>({})),list=(await env.CACHE.get('msg:list','json'))||[],m=list.find(x=>x.id===b.id);
  if(!m)return json({error:'Message not found.'},404);
  const text=String(b.text||'').trim().slice(0,5000);
  if(text.length<2)return json({error:'Write your reply first.'},400);
  if(!env.RESEND_API_KEY)return json({error:'Sending is not switched on yet. Add RESEND_API_KEY in Cloudflare (see the setup steps).'},503);
  const quoted=String(m.message).split('\n').map(l=>'> '+l).join('\n');
  try{
    const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{authorization:'Bearer '+env.RESEND_API_KEY,'content-type':'application/json'},body:JSON.stringify({from:'CrickAngle <contact@crickangle.com>',to:[m.email],reply_to:'contact@crickangle.com',subject:'Re: '+m.subject,...replyEmail(text,m)})});
    if(!r.ok)throw 0;
    m.replied=true;m.reply=text;m.repliedAt=Date.now();
    await env.CACHE.put('msg:list',JSON.stringify(list));
    return json({ok:true});
  }catch{return json({error:'The email could not be sent. Check your email setup and try again.'},502)}
}
