// CrickAngle email templates: table layout and inline styles for Gmail, Outlook and Apple Mail
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const F="font-family:Arial,Helvetica,sans-serif",SIGN='Kind regards,\nCrickAngle Editorial Team\nCricket, through your angle.\nhttps://www.crickangle.com\ncontact@crickangle.com';
const sign=`<p style="${F};font-size:15px;line-height:23px;color:#172533;margin:24px 0 0">Kind regards,<br><strong>CrickAngle Editorial Team</strong></p>`;
const para=t=>String(t).split(/\n{2,}/).map(p=>`<p style="${F};font-size:15px;line-height:24px;color:#172533;margin:0 0 14px;word-break:break-word">${esc(p).replace(/\n/g,'<br>')}</p>`).join('');
const page=body=>`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"></head><body style="margin:0;padding:0">${body}</body></html>`;
// One branded template for all three emails
export const refNo=id=>'CA-'+String(id||Date.now().toString(36)).toUpperCase();
const W='https://crickangle.com';
const social=[['X','https://x.com/CrickAngle'],['Instagram','https://www.instagram.com/crick_angle'],['Facebook','https://www.facebook.com/share/1MkFBPckQW/']]
  .map(([n,u])=>`<a href="${u}" style="${F};display:inline-block;margin:0 4px 8px;padding:8px 16px;border:1px solid #35506a;border-radius:20px;color:#ffffff;font-size:12px;font-weight:bold;text-decoration:none">${n}</a>`).join('');
const links=[['About Us','/about'],['Contact','/contact'],['Privacy Policy','/privacy']]
  .map(([n,u])=>`<a href="${W+u}" style="color:#dbe7f0;text-decoration:none;white-space:nowrap">${n}</a>`).join(' &nbsp;<span style="color:#35BDE6">|</span>&nbsp; ');
const head=`<tr><td align="center" bgcolor="#071B29" style="padding:24px 20px 20px;border-bottom:4px solid #35BDE6"><a href="${W}" style="${F};font-size:28px;font-weight:bold;font-style:italic;color:#ffffff;text-decoration:none">CRICK<img src="${W}/bat.png" width="19" height="26" alt="/" style="vertical-align:-4px;border:0;margin:0 3px">ANGLE</a><div style="${F};font-size:12px;color:#a9bccd;margin-top:6px">Cricket, through your angle</div></td></tr>`;
const foot=()=>`<tr><td align="center" bgcolor="#071B29" style="padding:24px 18px 20px">${social}<p style="${F};font-size:13px;line-height:24px;margin:10px 0 14px;padding-top:14px;border-top:1px solid #23405a">${links}</p><p style="${F};font-size:12px;line-height:19px;color:#8fa5b8;margin:0"><a href="mailto:contact@crickangle.com" style="color:#8fa5b8">contact@crickangle.com</a><br>&copy; ${new Date().getFullYear()} CrickAngle. All rights reserved.</p></td></tr>`;
const branded=(title,inner,ref)=>page(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EDF2F6"><tr><td align="center" style="padding:24px 10px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff">${head}<tr><td style="padding:32px 30px"><h1 style="${F};font-size:23px;line-height:30px;color:#071B29;margin:0 0 8px">${esc(title)}</h1><p style="${F};font-size:12px;color:#5b6b7a;margin:0 0 22px;padding-bottom:16px;border-bottom:1px solid #dfe6ec">Reference ${esc(ref)}</p>${inner}<p style="margin:28px 0 0"><a href="${W}" style="${F};display:inline-block;background:#35BDE6;color:#071B29;font-weight:bold;font-size:14px;text-decoration:none;padding:13px 26px;border-radius:6px">Visit CrickAngle</a></p></td></tr>${foot()}</table></td></tr></table>`);
export function replyEmail(text,m){
  const head=`On ${new Date(m.at).toUTCString()}, ${m.name} wrote:`,ref=refNo(m.id);
  const quote=`<p style="${F};font-size:12px;color:#5b6b7a;margin:28px 0 8px">${esc(head)}</p><blockquote style="${F};font-size:13px;color:#5b6b7a;margin:0;padding:12px 14px;background:#F4F7FA;border-left:3px solid #35BDE6;word-break:break-word">${esc(m.message).replace(/\n/g,'<br>')}</blockquote>`;
  return{text:`${text}\n\n${SIGN}\n\nReference ${ref}\n\n${head}\n${String(m.message).split('\n').map(l=>'> '+l).join('\n')}`,html:branded('A reply from CrickAngle',para(text)+sign+quote,ref)};
}
// Acknowledgement, worded by topic. It never repeats what the visitor typed.
export function ackEmail(subject,id){
  const s=String(subject).toLowerCase(),ref=refNo(id);
  const [title,line]=/correct|feedback|error|mistake/.test(s)?['We have your feedback','Our team will check the information you sent against reliable sources. Sending a correction does not guarantee a change, but every one is read.']
    :/partner|business|advert|sponsor/.test(s)?['Your business enquiry has arrived','Our team will review your proposal.']
    :/editor|story|news|writ/.test(s)?['Your editorial enquiry has arrived','The editorial team will review it. Sending an enquiry does not guarantee publication.']
    :['We have received your message','Our team will review it and reply if a response is needed.'];
  const body=`Hello,\n\nThank you for contacting CrickAngle. ${line}\n\nIf you did not send us a message, you can ignore this email.`;
  return{subject:`CrickAngle: ${title} (${ref})`,text:`${title}\n\n${body}\n\nReference ${ref}\n\n${SIGN}`,html:branded(title,para(body)+sign,ref)};
}
// Your alert about a new message
export function alertEmail(m){
  const text=`New message ${refNo(m.id)}\n\nName: ${m.name}\nEmail: ${m.email}\nTopic: ${m.subject}\n\n${m.message}`;
  return{text,html:branded('New contact message',para(`Name: ${m.name}\nEmail: ${m.email}\nTopic: ${m.subject}`)+para(m.message),refNo(m.id))};
}
