import {randomUUID} from 'node:crypto';
import {db,session,requireAdmin,sameOrigin,body,uuid,headers,failure,audit,cookie,cookies,hash} from '../lib/core.js';
const select='SELECT a.*,v.version,v.notes,v.filename,v.size,v.created_at AS version_date FROM hub_apps a LEFT JOIN hub_versions v ON v.id=a.current_version';
export default async function(req,res){headers(res);try{
 const action=String(req.query.action||'list'),sql=db();
 if(req.method==='GET'){
  if(action==='session'){const s=await session(req);return res.json({ok:true,admin:s.admin,email:s.email||null,googleReady:!!process.env.GOOGLE_CLIENT_ID})}
  if(action==='list'||action==='manage'){if(action==='manage')await requireAdmin(req);const apps=await sql.query(select+(action==='manage'?'':" WHERE a.status='published'")+' ORDER BY a.updated_at DESC');return res.json({ok:true,apps})}
  if(action==='versions'){const id=uuid(req.query.id),s=await session(req);const apps=await sql.query('SELECT status FROM hub_apps WHERE id=$1',[id]);if(!apps.length||(!s.admin&&apps[0].status!=='published'))return res.status(404).json({ok:false,error:'Không tìm thấy ứng dụng'});return res.json({ok:true,versions:await sql.query('SELECT id,version,notes,filename,size,created_at FROM hub_versions WHERE app_id=$1 ORDER BY created_at DESC',[id])})}
  if(action==='health'){await sql.query('SELECT 1');return res.json({ok:true,databaseReady:true})}
 }
 if(req.method!=='POST')return res.status(405).json({ok:false,error:'Phương thức không hỗ trợ'});
 sameOrigin(req);await requireAdmin(req);const input=body(req);
 if(action==='logout'){await sql.query('DELETE FROM hub_google_sessions WHERE token=$1',[hash(cookies(req).appdock_owner||'')]);res.setHeader('Set-Cookie',cookie('appdock_owner','',0));return res.json({ok:true})}
 if(action==='save'){
  const id=input.id?uuid(input.id):randomUUID(),name=String(input.name||'').trim(),description=String(input.description||'').trim(),category=String(input.category||'Công cụ').trim(),type=String(input.type||'html'),status=String(input.status||'draft');
  if(!name||name.length>120||description.length>3000||category.length>80||!['html','android','ios','desktop','archive','web'].includes(type)||!['draft','published','archived'].includes(status))return res.status(400).json({ok:false,error:'Thông tin ứng dụng không hợp lệ'});
  await sql.query('INSERT INTO hub_apps(id,name,description,category,type,status) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(id) DO UPDATE SET name=$2,description=$3,category=$4,type=$5,status=$6,updated_at=now()',[id,name,description,category,type,status]);await audit('app.save',id);return res.json({ok:true,id});
 }
 if(action==='delete'||action==='restore'){const id=uuid(input.id);if(action==='delete'&&input.confirmId!==id)return res.status(400).json({ok:false,error:'Mã xác nhận chưa đúng'});await sql.query('UPDATE hub_apps SET status=$2,updated_at=now() WHERE id=$1',[id,action==='delete'?'deleted':'draft']);await audit('app.'+action,id);return res.json({ok:true})}
 if(action==='version'){
  const appId=uuid(input.appId),uploadId=uuid(input.uploadId),version=String(input.version||'').trim(),notes=String(input.notes||'');
  if(!version||version.length>50||notes.length>4000)return res.status(400).json({ok:false,error:'Thông tin phiên bản không hợp lệ'});
  const files=await sql.query('SELECT * FROM hub_uploads WHERE id=$1 AND completed=true',[uploadId]);if(!files.length)return res.status(409).json({ok:false,error:'Tệp đang được xác nhận. Hãy thử lưu lại sau ít giây.'});const file=files[0],id=randomUUID();
  await sql.transaction([sql.query('INSERT INTO hub_versions(id,app_id,version,notes,url,pathname,filename,size,provider) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',[id,appId,version,notes,file.url,file.pathname,file.filename,file.size,file.provider],{arrayMode:false,fullResults:false}),sql.query('UPDATE hub_apps SET current_version=$1,updated_at=now() WHERE id=$2',[id,appId])]);await audit('version.add',appId);return res.json({ok:true,id});
 }
 return res.status(404).json({ok:false,error:'Chức năng không tồn tại'});
 }catch(e){return failure(res,e)}}
