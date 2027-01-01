// CrickAngle email templates: table layout and inline styles for Gmail, Outlook and Apple Mail
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const F="font-family:Arial,Helvetica,sans-serif",SIGN='Kind regards,\nCrickAngle Editorial Team\nCricket, through your angle.\nhttps://www.crickangle.com\ncontact@crickangle.com';
const sign=`<p style="${F};font-size:15px;line-height:22px;color:#172533;margin:24px 0 0">Kind regards,<br><strong>CrickAngle Editorial Team</strong></p><table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:14px;border-top:2px solid #35BDE6"><tr><td style="${F};padding-top:10px;font-size:13px;line-height:20px;color:#5b6b7a"><strong style="font-size:17px;font-style:italic;color:#071B29">CRICK<img src="https://crickangle.com/bat.png" width="15" height="20" alt="/" style="vertical-align:-3px;border:0;margin:0 2px">ANGLE</strong><br>Cricket, through your angle.<br><a href="https://www.crickangle.com" style="color:#0b6f96">crickangle.com</a> &middot; <a href="mailto:contact@crickangle.com" style="color:#0b6f96">contact@crickangle.com</a></td></tr></table>`;
const para=t=>String(t).split(/\n{2,}/).map(p=>`<p style="${F};font-size:15px;line-height:24px;color:#172533;margin:0 0 14px;word-break:break-word">${esc(p).replace(/\n/g,'<br>')}</p>`).join('');
const page=body=>`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"></head><body style="margin:0;padding:0">${body}</body></html>`;
// One branded template for all three emails
export const refNo=id=>'CA-'+String(id||Date.now().toString(36)).toUpperCase();
const branded=(title,inner,ref)=>page(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4F7FA"><tr><td align="center" style="padding:20px 10px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #dfe6ec"><tr><td bgcolor="#071B29" style="padding:18px 22px;${F};font-size:22px;font-weight:bold;font-style:italic;color:#ffffff;border-bottom:3px solid #35BDE6">CRICK<span style="color:#35BDE6">/</span>ANGLE</td></tr><tr><td style="padding:24px 22px"><h1 style="${F};font-size:20px;color:#071B29;margin:0 0 6px">${esc(title)}</h1><p style="${F};font-size:12px;color:#5b6b7a;margin:0 0 18px">Reference ${esc(ref)}</p>${inner}<p style="margin:22px 0 0"><a href="https://crickangle.com" style="${F};display:inline-block;background:#35BDE6;color:#071B29;font-weight:bold;font-size:14px;text-decoration:none;padding:12px 20px;border-radius:6px">Visit CrickAngle</a></p></td></tr><tr><td style="padding:14px 22px;border-top:1px solid #dfe6ec;${F};font-size:12px;color:#5b6b7a">CrickAngle · Cricket, through your angle<br>contact@crickangle.com</td></tr></table></td></tr></table>`);
export function replyEmail(text,m){
  const head=`On ${new Date(m.at).toUTCString()}, ${m.name} wrote:`,ref=refNo(m.id);
  const quote=`<p style="${F};font-size:12px;color:#5b6b7a;margin:22px 0 6px">${esc(head)}</p><blockquote style="${F};font-size:13px;color:#5b6b7a;margin:0;padding-left:12px;border-left:2px solid #c9d4dd;word-break:break-word">${esc(m.message).replace(/\n/g,'<br>')}</blockquote>`;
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
