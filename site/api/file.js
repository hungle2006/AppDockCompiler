import {db,session,uuid,headers,failure} from '../lib/core.js';
export default async function(req,res){headers(res);try{
 if(req.method!=='GET')return res.status(405).end();const id=uuid(req.query.id),s=await session(req);
 const rows=await db().query('SELECT v.url,v.filename,a.status FROM hub_versions v JOIN hub_apps a ON a.id=v.app_id WHERE v.id=$1',[id]);
 if(!rows.length||(!s.admin&&rows[0].status!=='published'))return res.status(404).json({ok:false,error:'Không tìm thấy tệp'});
 const u=new URL(rows[0].url);if(u.protocol!=='https:'||!(/\.blob\.vercel-storage\.com$/.test(u.hostname)||u.hostname==='res.cloudinary.com'))return res.status(400).json({ok:false,error:'Đường dẫn tệp không hợp lệ'});
 if(req.query.action==='preview'){return res.json({ok:true,url:u.href,filename:rows[0].filename})}
 if(req.query.action==='content'){
  if(!/\.html?$/i.test(rows[0].filename||''))return res.status(400).json({ok:false,error:'Chỉ mở tệp HTML trong trình chạy ứng dụng'});
  const r=await fetch(u,{redirect:'error',signal:AbortSignal.timeout(20000)});if(!r.ok)return res.status(502).end();
  const chunks=[];let size=0;for await(const chunk of r.body){size+=chunk.length;if(size>10000000)return res.status(413).end();chunks.push(chunk)}
  res.setHeader('Content-Type','text/plain; charset=utf-8');res.setHeader('Content-Security-Policy',"default-src 'none'; sandbox");return res.end(Buffer.concat(chunks));
 }
 res.setHeader('Referrer-Policy','no-referrer');return res.redirect(302,u.href);
 }catch(e){return failure(res,e)}}
