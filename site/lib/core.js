import {neon} from '@neondatabase/serverless';
import {createHash,randomBytes} from 'node:crypto';
export const hash=v=>createHash('sha256').update(v).digest('hex');
export const token=()=>randomBytes(32).toString('hex');
export function db(){if(!process.env.DATABASE_URL)throw Error('Chưa cấu hình cơ sở dữ liệu');return neon(process.env.DATABASE_URL)}
export function cookies(req){return Object.fromEntries(String(req.headers.cookie||'').split(';').map(x=>x.trim().split('=').map(decodeURIComponent)).filter(x=>x.length===2))}
export function cookie(name,value,age=86400*30){return `${name}=${encodeURIComponent(value)}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${age}`}
export function origin(req){return 'https://'+req.headers.host}
export function sameOrigin(req){if(req.headers.origin!==origin(req)){const e=Error('Yêu cầu không cùng nguồn');e.status=403;throw e}}
export function body(req){return typeof req.body==='string'?JSON.parse(req.body):req.body||{}}
export function uuid(v){if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(v||''))throw Error('Mã không hợp lệ');return v}
export async function session(req){const t=cookies(req).appdock_owner;if(!/^[a-f0-9]{64}$/.test(t||''))return {admin:false};const rows=await db().query('SELECT s.sub,o.email FROM hub_google_sessions s JOIN hub_google_owner o ON o.sub=s.sub WHERE s.token=$1 AND s.expires_at>now()',[hash(t)]);return rows.length?{admin:true,email:rows[0].email,sub:rows[0].sub}:{admin:false}}
export async function requireAdmin(req){const s=await session(req);if(!s.admin){const e=Error('Cần đăng nhập Google bằng tài khoản quản trị');e.status=403;throw e}return s}
export function failure(res,e){console.error('AppDock:',e.code||e.name);return res.status(e.status||400).json({ok:false,error:e.status?e.message:'Không thể xử lý yêu cầu. Vui lòng thử lại.'})}
export function headers(res){res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff')}
export async function audit(action,detail){await db().query('INSERT INTO hub_audit(action,detail) VALUES($1,$2)',[action,detail])}
