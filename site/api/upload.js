import {handleUpload} from '@vercel/blob/client';
import {randomUUID} from 'node:crypto';
import {db,body,requireAdmin,sameOrigin,headers,failure} from '../lib/core.js';
export default async function(req,res){headers(res);try{
 if(req.method!=='POST')return res.status(405).end();
 const result=await handleUpload({body:body(req),request:req,
 onBeforeGenerateToken:async(pathname)=>{sameOrigin(req);await requireAdmin(req);if(!/^appdock\/[a-f0-9-]{36}\/[A-Za-z0-9_.-]{1,160}$/.test(pathname))throw Error('Tên tệp không hợp lệ');const id=pathname.split('/')[1];await db().query('INSERT INTO hub_uploads(id,pathname,filename,provider) VALUES($1,$2,$3,$4)',[id,pathname,pathname.split('/').pop(),'blob']);return {maximumSizeInBytes:512*1024*1024,addRandomSuffix:false,tokenPayload:JSON.stringify({id})}},
 onUploadCompleted:async({blob,tokenPayload})=>{const {id}=JSON.parse(tokenPayload);const {head}=await import('@vercel/blob');const meta=await head(blob.url);await db().query('UPDATE hub_uploads SET url=$1,size=$2,completed=true WHERE id=$3 AND pathname=$4',[blob.url,meta.size,id,blob.pathname])}});return res.json(result);
 }catch(e){return failure(res,e)}}
