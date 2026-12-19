import postgres from 'postgres';
import {createHmac} from 'node:crypto';
const url=process.env.DATABASE_URL;
const db=url?postgres(url,{ssl:'require',max:2,prepare:false,connect_timeout:8,idle_timeout:20}):null;
const areas=new Set(['impor','analisis','rencana','laporan','tampilan','lainnya']);
export default async function(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method==='GET')return res.status(200).json({ready:!!db});
 if(req.method!=='POST'||req.headers.origin!==(process.env.PBD_BASE_URL||'https://pbd-mandiri.vercel.app')||!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return res.status(403).json({error:'Kirim masukan dari halaman resmi PBD Mandiri.'});
 if(!db)return res.status(503).json({error:'Masukan belum dapat dikirim. Coba lagi nanti.'});
 const {ease,section,message}=req.body||{};
 const body=typeof message==='string'?message.trim():'';
 if(!['mudah','cukup','sulit'].includes(ease)||!areas.has(section)||body.length<5||body.length>1200)return res.status(422).json({error:'Periksa penilaian, bagian aplikasi, dan isi masukan (5–1.200 karakter).'});
 try{
 const ip=String(req.headers['x-vercel-forwarded-for']||req.socket?.remoteAddress||'unknown').slice(0,80);
 const window=Math.floor(Date.now()/300000);
 const key=createHmac('sha256',process.env.PBD_FEEDBACK_SALT||url).update(ip+'|'+window).digest('hex');
 const [f]=await db`with throttle as (
   insert into public_trial_feedback_limit(window_key,n) values(${key},1)
   on conflict(window_key) do update set n=public_trial_feedback_limit.n+1 returning n
 ), cleanup as (
   delete from public_trial_feedback_limit where created_at < now()-interval '24 hours'
 ), recorded as (
   insert into public_trial_feedback(ease,section,message)
   select ${ease},${section},${body} from throttle where n<=20 returning id
 ) select id from recorded`;
 if(!f)return res.status(429).json({error:'Terlalu banyak masukan dari jaringan ini. Coba lagi sebentar.'});
 return res.status(201).json({ok:true});
 }catch(e){console.error('pbd_trial_feedback',e.code||e.name);return res.status(503).json({error:'Masukan belum terkirim. Coba lagi; tulisan Pak/Bu tidak dihapus.'});}
}
