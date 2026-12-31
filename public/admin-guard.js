// Admin pages: swap the password for a 12-hour session, and confirm before publishing
(()=>{
  const real=window.fetch.bind(window);
  setInterval(async()=>{
    const pw=sessionStorage.pw;
    if(!pw||pw.startsWith('s.'))return;
    const r=await real('/api/session',{method:'POST',headers:{'x-admin':pw}}).catch(()=>null);
    if(r&&r.ok&&sessionStorage.pw===pw)sessionStorage.pw=(await r.json()).token;
  },3000);
  window.fetch=(url,opt={})=>{
    if(String(url).startsWith('/api/news')&&/^(POST|PUT)$/i.test(opt.method||'')){
      let body;try{body=JSON.parse(opt.body)}catch{}
      if(body&&body.draft!==true){
        if(!confirm('Before publishing, confirm all three:\n\n1. I checked the facts.\n2. I added my own view.\n3. I have the right to use the picture.'))
          return Promise.resolve(new Response(JSON.stringify({error:'Not published'}),{status:400}));
        opt={...opt,body:JSON.stringify({...body,confirmed:true})};
      }
    }
    return real(url,opt);
  };
})();
