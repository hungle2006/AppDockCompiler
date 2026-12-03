import {token,hash,cookies,cookie,db,headers,origin} from '../lib/core.js';
export default async function(req,res){headers(res);try{
 const callback='https://anh-app-hub.vercel.app/api/google?action=callback';
 if(req.query.error){res.setHeader('Set-Cookie',cookie('appdock_oauth','',0));return res.redirect('/?auth=cancelled')}
 if(!req.query.code){
  if(!process.env.GOOGLE_CLIENT_ID||!process.env.GOOGLE_CLIENT_SECRET)return res.redirect('/?auth=unavailable');
  const state=token();res.setHeader('Set-Cookie',cookie('appdock_oauth',state,600));
  const u=new URL('https://accounts.google.com/o/oauth2/v2/auth');u.search=new URLSearchParams({client_id:process.env.GOOGLE_CLIENT_ID,redirect_uri:callback,response_type:'code',scope:'openid email profile',state,prompt:'select_account'});return res.redirect(u.href);
 }
 const state=cookies(req).appdock_oauth;
 if(!state||state!==req.query.state)return res.redirect('/?auth=invalid');
 const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({code:String(req.query.code),client_id:process.env.GOOGLE_CLIENT_ID,client_secret:process.env.GOOGLE_CLIENT_SECRET,redirect_uri:callback,grant_type:'authorization_code'}),signal:AbortSignal.timeout(15000)});const credentials=await r.json();
 if(!r.ok||!credentials.access_token)return res.redirect('/?auth=failed');
 const p=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+credentials.access_token},signal:AbortSignal.timeout(15000)});const user=await p.json();
 if(!p.ok||!user.email_verified||!user.sub||!user.email)return res.redirect('/?auth=failed');
 const sql=db(),owners=await sql.query('SELECT sub,email FROM hub_google_owner WHERE id=1');
 const allowed=String(process.env.ADMIN_GOOGLE_EMAIL||'').trim().toLowerCase();
 if(owners.length?owners[0].sub!==user.sub:(!allowed||allowed!==user.email.toLowerCase()))return res.redirect('/?auth=denied');
 if(!owners.length)await sql.query('INSERT INTO hub_google_owner(id,sub,email) VALUES(1,$1,$2) ON CONFLICT(id) DO NOTHING',[user.sub,user.email]);
 const confirmed=await sql.query('SELECT sub FROM hub_google_owner WHERE id=1 AND sub=$1',[user.sub]);if(!confirmed.length)return res.redirect('/?auth=denied');
 const t=token();await sql.query("INSERT INTO hub_google_sessions(token,sub,expires_at) VALUES($1,$2,now()+interval '30 days')",[hash(t),user.sub]);
 res.setHeader('Set-Cookie',[cookie('appdock_owner',t),cookie('appdock_oauth','',0)]);return res.redirect('/#manage');
 }catch(e){console.error('AppDock OAuth:',e.name);return res.redirect('/?auth=failed')}}
