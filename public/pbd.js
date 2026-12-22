const PBD=(function(){
 const $=s=>document.querySelector(s), E=x=>String(x??'').replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const f=x=>x===null||x===undefined||x===''?'—':Number(x).toLocaleString('id-ID',{maximumFractionDigits:2}), money=x=>x==null?'Belum dihitung':'Rp'+f(x), val=x=>x===''?null:Number(x);
 const clone=x=>JSON.parse(JSON.stringify(x)), uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
 const key='pbd-trial.v1', blank=()=>({version:1,schools:{},school:'',year:new Date().getFullYear()}), schoolForm=()=>({name:'',address:'',principal:'',chair:'',vision:'',mission:'',rapors:{},plans:{}}), planForm=()=>({priority:[],activities:[],budget:[],pagu:null,snapshots:[]});
 let db=blank(), page='home', tab='utama', search='', pending=null, selectedReport='', volatile=false;
 const scratch=new Map();
 const deviceKey='pbd-mandiri.preview.device.v1'; let persistent=false;
 const draftStore={getItem:k=>{try{return scratch.get(k)??sessionStorage.getItem(k);}catch{return scratch.get(k);}},setItem:(k,v)=>{sessionStorage.setItem(k,v);scratch.set(k,v);},removeItem:k=>{scratch.delete(k);sessionStorage.removeItem(k);}};
 function archiveDownload(name,body,type){return download(name,body,type);}
  const sch=()=>db.schools[db.school], plan=()=>sch()?.plans[db.year]||planForm(), rp=()=>Object.values(sch()?.rapors||{}).sort((a,b)=>b.release-a.release);
 const cur=()=>rp().find(r=>String(r.release)===(selectedReport||String(plan().edition||'')))||rp()[0], prev=()=>rp().find(r=>r.release<cur()?.release);
 const main=()=>cur()?.indicators.filter(r=>r.code.split('.').length===2)||[];
 const views={home:'Dashboard',school:'Sekolah',import:'Unggah Rapor',analysis:'Hasil Analisis',benahi:'Benahi',rkjm:'RKJM',rkt:'RKT (RKJP)',rkas:'RKAS / ARKAS',monev:'Monitoring & Evaluasi',review:'Telaah & Penetapan',report:'Laporan',doc:'Dokumen PBD',backup:'Cadangan Data',help:'Panduan & Acuan',feedback:'Beri Masukan'};
 const months=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
 const sourceUrls={"regulation":"https://jdih.kemendikdasmen.go.id/sjdih/siperpu/dokumen/salinan/Salinan%20Permendikdasmen%2026%202025%20Standar%20Pengelolaan%20%28JDIH%29.pdf#page=4","pbd":"https://pusatinformasi.rumahpendidikan.kemendikdasmen.go.id/hc/id/articles/52441785548441-Tentang-Perencanaan-Berbasis-Data-PBD","rapor":"https://pusatinformasi.rumahpendidikan.kemendikdasmen.go.id/hc/id/articles/55397295522073-Indikator-Baru-pada-Rapor-Pendidikan-Tahun-Data-2025","bosp":"https://ditsd.kemendikdasmen.go.id/upload/pages/permendikdasmen-8-2026_1770859958.pdf#page=45","arkas":"https://pusatinformasi.rumahpendidikan.kemendikdasmen.go.id/hc/id/articles/52435395200921-Tentang-ARKAS"};
 const states=['Belum mulai','Berjalan','Terlaksana','Perlu tindak lanjut','Selesai ditinjau'];
 function validate(x){
  if(x?.version!==1 || !x.schools || typeof x.schools!=='object' || Array.isArray(x.schools) || !Number.isInteger(x.year)||x.year<2000||x.year>2100) throw Error('Format cadangan tidak sesuai.');
  for(const [k,s] of Object.entries(x.schools)){
   if(!/^\d{8}$/.test(k)||typeof s?.name!=='string'||!s.plans||!s.rapors) throw Error('Profil dalam cadangan tidak valid.');
   for(const r of Object.values(s.rapors)) if(!Number.isInteger(r.release)||!Array.isArray(r.indicators)||!Array.isArray(r.recs)) throw Error('Data rapor dalam cadangan tidak valid.');
   for(const p of Object.values(s.plans)) if(!['priority','activities','budget','snapshots'].every(k=>Array.isArray(p[k]))) throw Error('Data rencana dalam cadangan tidak valid.');
   for(const p of Object.values(s.plans))if(p.programs!==undefined&&(!Array.isArray(p.programs)||p.programs.some(o=>!o||typeof o.id!=='string'||typeof o.name!=='string'||!Array.isArray(o.targets)||o.targets.length!==4)))throw Error('Program RKJM pada cadangan tidak valid.');
  }
  if(x.school&&!Object.hasOwn(x.schools,x.school)) throw Error('Sekolah aktif tidak ditemukan.');
  return x;
 }

 const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const raf=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 let paintTok=0, busy=false, toastTimer;
 function sweep(){if(reduce())return;const l=$('#topline');l.classList.remove('go');void l.offsetWidth;l.classList.add('go');}
 function setProgress(p,m){
  const f=$('#bz-f');f.classList.toggle('ind',p==null);
  f.style.width=p==null?'':Math.round(p)+'%';
  $('#bz-p').textContent=p==null?'':Math.round(p)+'%';
  if(m)$('#bz-m').textContent=m;
 }
 async function busyStart(title,message){
  busy=true;const b=$('#busy');
  $('#bz-t').textContent=title;$('#bz-m').textContent=message;setProgress(null);b.classList.add('on');b.setAttribute('aria-hidden','false');
  try{b.showPopover?.();}catch{}
  await raf();
 }
 async function busyEnd(){
  const b=$('#busy');
  if(!reduce())await wait(110);
  b.classList.remove('on');b.setAttribute('aria-hidden','true');
  try{b.hidePopover?.();}catch{}
  busy=false;
 }
 async function runVisual(title,desc,fn){
  if(busy)return;
  await busyStart(title,desc);
  try{const v=await fn(setProgress);setProgress(100);return v;}
  catch(e){toast(e.message||'Proses tidak dapat diselesaikan.',true);}
  finally{await busyEnd();}
 }
 function showView(c){
  c.innerHTML=render();c.classList.remove('enter');
  if(!reduce()){void c.offsetWidth;c.classList.add('enter');}
  count();

 }

 const IC={review:'M4 5h16v14H4zM8 10h8M8 14h8M8 18h5',help:'M3 5h7a2 2 0 012 2v13a3 3 0 00-3-3H3zM21 5h-7a2 2 0 00-2 2v13a3 3 0 013-3h6z',home:'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',school:'M3 9l9-5 9 5-9 5-9-5zM7 12v5c0 1.5 2.2 3 5 3s5-1.5 5-3v-5',import:'M12 3v12m0 0l-4-4m4 4l4-4M4 20h16',analysis:'M4 20V10m6 10V4m6 16v-7m4 7H2',benahi:'M9 18h6M10 22h4M12 2a7 7 0 00-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0012 2z',rkjm:'M3 12h4l3-8 4 16 3-8h4',rkt:'M4 5h16v15H4zM4 10h16M8 3v4m8-4v4',rkas:'M3 7h18v12H3zM3 11h18M7 15h3',monev:'M3 12a9 9 0 1018 0 9 9 0 00-18 0zM8 12l3 3 5-6',report:'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5',doc:'M4 6a2 2 0 012-2h4l2 2h6a2 2 0 012 2v10a2 2 0 01-2 2H6a2 2 0 01-2-2z',backup:'M12 3C7 3 4 4.5 4 6.5v11C4 19.5 7 21 12 21s8-1.5 8-3.5v-11C20 4.5 17 3 12 3zM4 6.5C4 8.5 7 10 12 10s8-1.5 8-3.5M4 12c0 2 3 3.5 8 3.5s8-1.5 8-3.5'};
IC.feedback='M4 4h16v12H9l-5 4zM8 8h8M8 12h6';
const groups=[['Mulai',['home','school','import']],['Perencanaan',['analysis','benahi','rkjm','rkt','rkas']],['Dokumen dan data',['report','doc','backup']],['Pelaksanaan dan telaah',['monev','review','help','feedback']]];
const SKEL='<div class="skel k1"></div><div class="cards">'+'<div class="skel k2"></div>'.repeat(4)+'</div><div class="skel k3"></div>';
const ROUTE='M28 168C60 168 70 92 100 92S140 136 172 136S212 62 244 62S284 104 300 104';
const ART=()=>`<svg viewBox="0 0 320 220" aria-hidden="true">
 <defs><linearGradient id="pbd-hero-ink"><stop stop-color="#7ff0dc"/><stop offset=".52" stop-color="#62e3fb"/><stop offset="1" stop-color="#b3a3ff"/></linearGradient></defs>
 <path d="${ROUTE}" fill="none" stroke="#69eaff" stroke-width="10" opacity=".1"/>
 <path class="hero-route" d="${ROUTE}" fill="none" stroke="url(#pbd-hero-ink)" stroke-width="3" stroke-dasharray="6 8"/>
 ${[[28,168,'Rapor',-19],[100,92,'Prioritas',-19],[172,136,'Kegiatan',28],[244,62,'Anggaran',-19],[300,104,'Evaluasi',28]].map(([x,y,l,o],i)=>`<circle class="hero-node-glow pulse-${i}" cx="${x}" cy="${y}" r="15" fill="#7ff0dc"/><circle cx="${x}" cy="${y}" r="9" fill="#0a2530" stroke="#7ff0dc" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="3" fill="#fff"/><text x="${x}" y="${y+o}" text-anchor="middle">${l}</text>`).join('')}
 <g class="hero-tracer"><animateMotion dur="4s" repeatCount="indefinite" path="${ROUTE}"/><circle r="13" fill="#48eaff" opacity=".35"/><circle r="7" fill="#63f3ff"/><circle r="3.5" fill="white"/></g>
 </svg>`;
function count(){if(reduce())return;document.querySelectorAll('[data-n]').forEach(el=>{const n=+el.dataset.n;if(!n)return;const s0=performance.now();(function s(now){const p=Math.min(1,(now-s0)/900);el.textContent=Math.round(n*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(s);})(s0);});}
 function toast(m,bad=false){const el=$('#notice');clearTimeout(toastTimer);el.textContent=m;el.classList.toggle('error',bad);if(m)toastTimer=setTimeout(()=>{el.textContent='';},bad?8000:4800);}
 function tx(fn,msg='Perubahan disimpan di sesi ini.'){
   const old=clone(db);
   try{fn(); const raw=JSON.stringify(db);if(persistent){localStorage.setItem(deviceKey,raw);scratch.set(key,raw);try{sessionStorage.setItem(key,raw);}catch{}}else draftStore.setItem(key,raw); volatile=false; paint(); toast(msg);return true;}
   catch(e){db=old;toast(e.name==='QuotaExceededError'?'Penyimpanan penuh. Buat cadangan atau kurangi lampiran. Perubahan belum tersimpan.':e.message,true);return false;}
 }
 function pwrite(){const s=sch();if(!s)throw Error('Tambahkan profil sekolah terlebih dahulu.');return s.plans[db.year]??=(planForm());}
 function nav(v){page=v;search='';document.body.classList.remove('nav-open');sweep();paint(true);window.scrollTo(0,0);}
 const btn=(s,a,id='',cls='')=>`<button type="button" class="${cls}" data-act="${E(a)}" data-id="${E(id)}">${E(s)}</button>`;
 const link=(s,v)=>btn(s,'go',v);
 const badge=(s,cls='')=>`<span class="badge ${cls}">${E(s)}</span>`;
 const t=(heads,rows)=>rows.length?`<div class="tablewrap"><table><thead><tr>${heads.map(h=>`<th>${E(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:`<div class="empty">Belum ada data pada bagian ini.</div>`;
 const section=(title,sub,content)=>`<section class="panel"><header><h2>${E(title)}</h2>${sub?`<p>${E(sub)}</p>`:''}</header>${content}</section>`;
 const opt=(value,label,current)=>`<option value="${E(value)}"${String(value)===String(current)?' selected':''}>${E(label)}</option>`;
 const field=(label,name,value='',type='text',attr='')=>`<label>${E(label)}<input name="${name}" type="${type}" value="${E(value)}" ${attr}></label>`;
 const area=(label,name,value='')=>`<label>${E(label)}<textarea name="${name}" rows="3">${E(value)}</textarea></label>`;
 const select=(label,name,options,current,attr='')=>`<label>${E(label)}<select name="${name}" ${attr}>${options.map(o=>Array.isArray(o)?opt(o[0],o[1],current):opt(o,o,current)).join('')}</select></label>`;
 const form=(id,parts,button='Simpan')=>`<form id="${id}">${parts}<div class="foot"><button class="primary">${button}</button></div></form>`;
 const safeFile=x=>x?.data && /^data:(image\/(jpeg|png|webp)|application\/pdf);base64,[a-z0-9+/=]+$/i.test(x.data);
 const actBy=id=>plan().activities.find(a=>a.id===id);
 const sum=()=>plan().budget.reduce((s,b)=>s+(total(b)??0),0);
 const total=b=>b.price==null||b.qty==null?null:Math.round(b.price*b.qty);
 function newActivity(code='',root='',name='',reason=''){return {id:uid(),code,root,name,reason,start:db.year,finish:db.year,person:'',target:'',baseline:'',measure:'',checks:[],milestones:['','','',''],month:months[0],fund:'Belum diputuskan',status:states[0],actual:'',spent:null,evaluation:'',follow:'',deadline:'',date:'',evidence:[]};}
 function safeTxt(raw){return String(raw??'').trim();}
 function asNumber(v){if(typeof v==='number') return Number.isFinite(v)?v:null;let x=safeTxt(v).replace(/%|\s/g,''); if(!/^-?(?:\d+[.,])?\d+$/.test(x)) return null;return Number(x.replace(',','.'));}
 const score=(value,unit)=>value==null?'Tidak tersedia':f(value)+(unit==='%'?'%':'');
 function delta(r){
  const current=cur(), previous=rp().find(other=>other.release===current?.oldRelease);
  const record=previous?.indicators.find(x=>x.code===r.code);
  const embedded=r.oldScore!=null?{score:r.oldScore,unit:r.oldUnit}:null;
  const old=embedded||record;
  const notes=[];
  if(old?.score==null||r.score==null)notes.push('Skor tahun ini atau skor pembanding tidak tersedia.');
  if(old&&r.unit!==old.unit)notes.push('Satuan skor berubah.');
  if(!current?.oldRelease)notes.push('Tahun skor pembanding tidak disebutkan dalam Rapor.');
  if(!/^(naik|turun|tetap|tidak berubah)/i.test(r.change||''))notes.push('Rapor tidak menyatakan perubahan yang bisa dihitung.');
  if(record){
   if(!previous.data||!current.data||previous.data>=current.data)notes.push('Urutan tahun data kedua berkas tidak dapat dipastikan.');
   if(record.label?.toLowerCase()!==r.label.toLowerCase()||(old&&record.unit!==old.unit))notes.push('Nama indikator atau satuan berbeda antarberkas.');
   if(record.score==null)notes.push('Skor pada berkas pembanding tidak tersedia.');
   if(embedded&&record.score!=null&&Math.abs(record.score-embedded.score)>.015)notes.push('Skor di kolom pembanding dan berkas tahun lalu berbeda.');
  }
  let d=null;
  if(!notes.length){
   const diff=Math.round((r.score-old.score)*100)/100;
   if((diff>0&&!/^naik/i.test(r.change))||(diff<0&&!/^turun/i.test(r.change)))notes.push('Arah perubahan pada sumber berbeda dari selisih skor.');
   else d=diff;
  }
  return {old,embedded,record,previous,notes,d};
 }
 function changeLabel(x,d){return d==null?'Tidak tersedia':d===0?'Tetap':`${d>0?'Naik':'Turun'} ${f(Math.abs(d))} ${x.unit==='%'?'pp':'poin'}`;}
 function priorityRows(r){
  const rows=new Map();
  for(const rec of r?.recs.filter(x=>x.prior).sort((a,b)=>(a.priorityLine??a.line)-(b.priorityLine??b.line))||[]){
   if(!rows.has(rec.code))rows.set(rec.code,[]);
   rows.get(rec.code).push(rec);
  }
  return [...rows.entries()];
 }
 function rootsFor(r,code,preferred=true){
  const own=r.recs.filter(x=>x.code===code), pri=own.filter(x=>x.prior);
  return preferred&&pri.length?pri:own;
 }
 function rootLabel(rapor,rec){
  const rootCode=rec.root.match(/^[A-Z]\.\d+(?:\.\d+)*/i)?.[0]?.toUpperCase();
  const indicator=rapor.indicators.find(i=>i.code===rootCode);
  return rec.root+(indicator?.score!=null?` (${score(indicator.score,indicator.unit)})`:'');
 }
 function priorPreview(r){
  return t(['Urutan','Prioritas','Capaian','Skor '+r.release,'Akar masalah'],priorityRows(r).map(([code,recs],i)=>{
   const x=r.indicators.find(j=>j.code===code);
   return [i+1,E(code+' '+(x?.label||'')),ratingBadge(x?.rating||recs[0].rating),E(score(x?.score??recs[0].score,x?.score!=null?x.unit:recs[0].unit)),rootList(r,recs)];
  }));
 }
 function rootList(r,recs){return recs.length?'<ul class="root-list">'+[...new Set(recs.map(rec=>rootLabel(r,rec)))].map(z=>'<li>'+E(z)+'</li>').join('')+'</ul>':'—';}
 function ratingBadge(label){
  return badge(label||'Tidak tersedia',/kurang|rendah/i.test(label)?'warn':/sedang/i.test(label)?'medium':!label||/tidak tersedia/i.test(label)?'neutral':'');
 }
 function alerts(){return main().filter(r=>/kurang/i.test(r.rating)||delta(r).d<=-5&&delta(r).d!==null).sort((a,b)=>(delta(a).d??0)-(delta(b).d??0));}
 function reason(r){const d=delta(r).d;return [(/kurang/i.test(r.rating)?'Capaian Kurang':''),(d!==null&&d<=-5?`Turun ${f(Math.abs(d))} ${r.unit==='%'?'poin persentase':'poin'}`:'')].filter(Boolean).join(' · ');}
 function actRows(list,mode){
  return list.map(a=>{
    const action=btn('Ubah','edit',a.id)+btn('Hapus','delete-act',a.id,'quiet');
    if(mode==='rkjm')return [E(a.code),E(a.program||a.name),E(a.baseline||'—'),...[0,1,2,3].map(i=>E(activityYears(a).includes(db.year+i)?(a.milestones[i]||'Direncanakan'):'—')),action];
    if(mode==='rkt')return [E(a.code),E(a.name)+(a.carryFrom?'<br><small>Draf dari rencana '+E(a.carryFrom)+'</small>':''),E(a.person||'—'),E(a.target||'—'),E(a.month||'Belum dijadwalkan'),badge(a.fund),action];
    if(mode==='monev')return [E(a.name),E(a.person||'—'),badge(a.status),E(a.actual||'—'),money(a.spent),E(a.follow||'—'),E(a.deadline||'—'),String(a.evidence.length),btn('Catat','log',a.id)+btn('Riwayat evaluasi','history',a.id)];
    return [E(a.code),E(a.root||'—'),E(a.program||a.name),E(a.reason||a.name),E(activityYears(a).join(', ')||'Belum dijadwalkan'),action];
  });
 }
 function paint(animated=false){const token=++paintTok;
  $('#nav').innerHTML=groups.map(([g,ks])=>`<p class="ng">${g}</p>`+ks.map(v=>`<button type="button" data-act="go" data-id="${v}" ${page===v?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[v]}"/></svg>${E(views[v])}</button>`).join('')).join('');
  $('#bar').innerHTML=`<button type="button" class="mobile" data-act="menu" aria-label="Menu">☰</button><span class="barlabel">Ruang kerja sekolah</span><div class="scope"><select id="school-picker" aria-label="Sekolah aktif">${opt('','Pilih sekolah',db.school)}${Object.entries(db.schools).map(([id,s])=>opt(id,s.name,db.school)).join('')}</select>${rp().length&&page!=='analysis'?'<select id="rapor-picker" aria-label="Rapor aktif">'+rp().map(x=>opt(x.release,'Rapor '+x.release,cur()?.release)).join('')+'</select>':''}<input type="number" id="year-picker" aria-label="Tahun rencana" min="2000" max="2100" value="${db.year}">${db.school?btn('Mulai baru','new-session'):''}</div>`;
  $('#school-picker').disabled=Object.keys(db.schools).length<=1;
  $('#page-title').textContent=views[page];
  $('#tag').textContent=sch()?`${sch().name} • Tahun rencana ${db.year}`:'Uji coba terbuka · tanpa akun';
  $('#notice').textContent=volatile?'Penyimpanan tab belum dapat dibaca. Pulihkan cadangan jika diperlukan.':'';
  $('#notice').className='';
  const c=$('#content');if(animated&&!reduce()){c.className='';c.innerHTML=SKEL;setTimeout(()=>{if(token===paintTok)showView(c);},210);}else showView(c);
 }
 // Smart planner: deterministic local recommendations, never official ARKAS codes.
 const components=[['','Belum dipetakan'],['books','Penyediaan buku (perpustakaan)'],['library','Pengembangan perpustakaan lainnya'],['admission','Penerimaan murid baru'],['learning','Pembelajaran dan ekstrakurikuler'],['assessment','Asesmen dan evaluasi pembelajaran'],['admin','Administrasi kegiatan sekolah'],['teacher','Pengembangan profesi guru dan tenaga kependidikan'],['utility','Langganan daya dan jasa'],['maintenance','Pemeliharaan sarana/prasarana sekolah'],['multimedia','Penyediaan alat multimedia pembelajaran'],['honor','Pembayaran honor'],['other','Lainnya / perlu verifikasi']];
 const compName=c=>components.find(([k])=>k===c)?.[1]||components[0][1];
 const norm=x=>String(x??'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,' ').trim();
 const moneyInput=x=>{if(x==null||String(x).trim()==='')return null;const n=Number(String(x).trim().replace(/^Rp\s*/i,'').replace(/[.](?=\d{3}(?:[.\s]|$))/g,''));return Number.isFinite(n)&&n>=0&&n<=1e12?n:null;};
 function classify(text){
  const n=norm(text);
  const rules=[
   [/\b(honor|honorarium|upah bulanan)\b/,'honor','Berbiaya','', 'Periksa kelayakan penerima dan jenis honor'],
   [/\b(pemeliharaan|perawatan|perbaikan|rehab ringan|pengecatan)\b/,'maintenance','Berbiaya','', 'Periksa hasil pemeriksaan kondisi dan batas perbaikan ringan'],
   [/\b(buku bacaan|buku teks|pengadaan buku|pembelian buku|buku pengayaan)\b/,'books','Berbiaya','A.1','Pastikan buku sesuai kebutuhan dan ketentuan'],
   [/\b(perpustakaan|pojok baca)\b/,'library','Perlu telaah','A.1','Tentukan kebutuhan dan biaya nyata'],
   [/\b(spmb|ppdb|penerimaan murid|penerimaan peserta didik)\b/,'admission','Perlu telaah','','Rinci kebutuhan kegiatan penerimaan'],
   [/\b(tka|asesmen|evaluasi pembelajaran|penilaian)\b/,'assessment','Perlu telaah','','Tentukan jenis asesmen dan kebutuhan'],
   [/\b(internet|listrik|langganan air|telepon|daya)\b/,'utility','Berbiaya','','Periksa rekening dan periode tagihan'],
   [/\b(proyektor|laptop|komputer|multimedia|printer)\b/,'multimedia','Berbiaya','','Periksa kebutuhan dan spesifikasi'],
   [/\b(kkg|mgmp|pelatihan guru|workshop guru|komunitas belajar|pengembangan kompetensi)\b/,'teacher','Perlu telaah','D.1','Utamakan kegiatan internal; biaya hanya bila diperlukan'],
   [/\b(literasi|membaca)\b/,'learning','Perlu telaah','A.1','Hubungkan kegiatan dengan kompetensi literasi'],
   [/\b(numerasi|matematika)\b/,'learning','Perlu telaah','A.2','Hubungkan kegiatan dengan kompetensi numerasi'],
   [/\b(ekstrakurikuler|lomba|pembelajaran|keagamaan|pramuka|karakter)\b/,'learning','Perlu telaah','','Tentukan indikator yang benar dan kebutuhan biaya'],
   [/\b(atk|administrasi|rapat|pelaporan)\b/,'admin','Perlu telaah','','Rinci kebutuhan administrasi']
  ];
  const hit=rules.find(([rx])=>rx.test(n));return hit?{component:hit[1],fund:hit[2],code:hit[3],note:hit[4]}:{component:'',fund:'Perlu telaah',code:'',note:'Tidak ada padanan yang cukup jelas; pilih komponen dan indikator secara manual.'};
 }
 const bank=[
  ['Pembiasaan membaca 15 menit dan diskusi bacaan','learning','Tanpa biaya','A.1','Januari','Memanfaatkan bahan bacaan yang sudah tersedia'],
  ['Latihan numerasi kontekstual dan permainan matematika','learning','Tanpa biaya','A.2','Februari','Gunakan alat dan benda di sekitar sekolah'],
  ['Refleksi pembelajaran dan observasi antarguru','teacher','Tanpa biaya','D.1','Februari','Komunitas belajar internal dan tindak lanjut'],
  ['Pembiasaan akhlak mulia, ibadah sesuai agama dan toleransi','learning','Tanpa biaya','A.3','Januari','Pembiasaan inklusif dan sesuai karakteristik sekolah'],
  ['Pemetaan risiko keselamatan dan sosialisasi budaya aman','learning','Tanpa biaya','D.4','Januari','Gunakan fasilitas dan tim sekolah'],
  ['Pengadaan buku bacaan bermutu sesuai kebutuhan','books','Berbiaya','A.1','Maret','Daftar judul dan harga perlu diverifikasi'],
  ['Pengembangan kompetensi guru sesuai refleksi Rapor','teacher','Berbiaya','D.1','April','Pilih kegiatan yang layak dan diperlukan'],
  ['Pemeriksaan dan pemeliharaan ringan ruang kelas','maintenance','Berbiaya','','Juni','Gunakan hasil inventarisasi kerusakan; bukan pembangunan baru'],
  ['Pemeliharaan toilet, sanitasi dan fasilitas air','maintenance','Berbiaya','','Juni','Rincian berdasarkan kondisi aktual'],
  ['Perawatan perangkat komputer, printer dan proyektor','maintenance','Berbiaya','','Juli','Rincian jasa dan bahan berdasarkan kondisi aktual'],
  ['Pelaksanaan penerimaan murid baru','admission','Perlu telaah','','Juni','Kebutuhan sesuai proses penerimaan'],
  ['Kegiatan asesmen dan evaluasi pembelajaran','assessment','Perlu telaah','','Maret','Gunakan instrumen dan sumber daya yang tersedia'],
  ['Langganan listrik, internet, dan jasa operasional','utility','Berbiaya','','Januari','Rinci tagihan per bulan; bukan nilai tahunan otomatis'],
  ['Administrasi sekolah dan pengelolaan laporan','admin','Perlu telaah','','Januari','Identifikasi kebutuhan administrasi'],
  ['Pembayaran honor bulanan sesuai persyaratan','honor','Perlu telaah','','Januari','Verifikasi kelayakan setiap penerima sebelum menetapkan biaya']
 ];
 const smartDefaults=()=>({bos:null,status:sch()?.schoolStatus||'',bookMin:10,maintMax:20,honorPublic:20,honorPrivate:40,referenceYear:2026,reference:'Permendikdasmen Nomor 8 Tahun 2026, Pasal 42–43',maintenanceTarget:10});
 const smartSettings=()=>({...smartDefaults(),...(plan().smartSettings||{})});
 const isBos=b=>['bos reguler','dana bos reguler','bosp reguler','dana bosp reguler'].includes(norm(b.source));
 function smartTotals(p=plan(),cfg=smartSettings()){
  const rows=p.budget.filter(isBos), counts={books:0,maintenance:0,honor:0};let used=0,unknown=0,incomplete=0;
  for(const b of rows){const n=total(b);if(n===null){incomplete++;continue;}used+=n;if(Object.hasOwn(counts,b.component))counts[b.component]+=n;if(!b.component||b.component==='other')unknown++;}
  return {...counts,used,unknown,incomplete,unclassified:p.budget.filter(b=>!b.source||norm(b.source)==='bos'||norm(b.source)==='bosp').length,bos:cfg.bos};
 }
 function smartLimits(){
  const c=smartSettings(),m=smartTotals(),cap=c.status==='negeri'?c.honorPublic:c.status==='swasta'?c.honorPrivate:null, bos=c.bos;
  const row=(label,n,v,min=false)=>[E(label),E(money(n)),bos==null||v==null?'—':E(money(Math.round(bos*v/100))+' ('+v+'%)'),bos==null||v==null?badge('Belum ditetapkan','neutral'):badge((min?n<bos*v/100:n>bos*v/100)?(min?'Di bawah minimum':'Melebihi batas'):'Dalam batas draf',(min?n<bos*v/100:n>bos*v/100)?'warn':'')];
  return section('Smart RKAS Planner','Draft rekomendasi lokal; bukan ARKAS resmi. Harga harus ditinjau berdasarkan kebutuhan, SSH/SBU dan penawaran yang berlaku.',
   '<div class="actions">'+btn('Generator kegiatan','smart-open','','primary')+btn('Impor / tempel daftar','smart-import')+btn('Atur pagu dan aturan BOS','smart-config')+'</div><div class="smart-audit"><p><strong>Referensi '+E(c.referenceYear)+':</strong> '+E(c.reference)+' · '+(db.year===c.referenceYear?'Tahun referensi sama dengan tahun rencana.':'Simulasi tahun '+db.year+' memakai acuan tahun '+E(c.referenceYear)+'; konfirmasi juknis yang berlaku.')+' <a href="'+E(sourceUrls.bosp.replace(/#page=\d+$/,'#page=15'))+'" target="_blank" rel="noopener">Juknis 2026</a></p>'+
   t(['Komponen BOS Reguler','Terhitung','Batas referensi','Status sementara'],[row('Penyediaan buku',m.books,c.bookMin,true),row('Pemeliharaan (maksimum)',m.maintenance,c.maintMax),row('Honor (maksimum)',m.honor,cap)])+
   '<p>Pagu BOS Reguler: <strong>'+money(bos)+'</strong> · Terhitung: <strong>'+money(m.used)+'</strong> · Sisa sementara: '+(bos==null?'—':money(bos-m.used))+'</p>'+
   (bos!=null&&m.used>bos?'<p class="warning">Belanja BOS tercatat melebihi pagu.</p>':'')+
   ((m.incomplete||m.unknown||m.unclassified)?'<p class="warning">Belum lengkap: '+m.incomplete+' baris BOS tanpa nominal, '+m.unknown+' baris BOS belum terpetakan, '+m.unclassified+' sumber dana belum spesifik. Status bukan bukti kepatuhan.</p>':'')+'</div>');
 }
 let smartDraft=null;
 function smartCandidate(name,extras={}){
  const z=classify(name), x={name,...z,month:'',qty:null,unit:'',price:null,description:'',source:'BOS Reguler',arkasActivity:'',codeProgram:'',snp:'',activityCode:'',accountCode:'',...extras};if(!main().some(i=>i.code===x.code))x.code='';return x;
 }
 function smartCandidates(mode='all',envelope=false){
  const p=plan(),cfg=smartSettings(),r=cur(),prior=new Set(p.priority.map(o=>o.code)),out=[];
  if(mode!=='bank')for(const a of rktActs()){
   if(p.budget.some(b=>b.activity===a.id)||a.fund==='Tanpa biaya')continue;
   const q=smartCandidate(a.name,{...classify([a.name,a.program,a.mapping].filter(Boolean).join(' ')),activity:a.id,code:a.code,root:a.root,fund:a.fund==='Berbiaya'?'Berbiaya':'Perlu telaah',month:a.month||'',arkasActivity:a.mapping||'',note:'Kegiatan dari RKT; status, rincian dan padanan perlu ditelaah.'});out.push(q);
  }
  if(mode!=='rkt')for(const [name,component,fund,code,month,note] of bank) {
   if(mode==='prior'&&(!code||!prior.has(code)))continue;
   if(p.activities.some(a=>norm(a.name)===norm(name)))continue;
   out.push(smartCandidate(name,{component,fund,code,month,note,description:fund==='Berbiaya'?name:'',unit:fund==='Berbiaya'?'paket':'',qty:fund==='Berbiaya'?1:null,root:code&&prior.has(code)&&r?rootsFor(r,code).map(z=>rootLabel(r,z)).join('; '):''}));
  }
  if(envelope&&cfg.bos>0){
   const m=smartTotals(),remaining=Math.max(0,cfg.bos-m.used);
   const book=Math.min(remaining,Math.max(0,Math.ceil(cfg.bos*cfg.bookMin/100-m.books)));
   const maint=Math.min(Math.max(0,remaining-book),Math.max(0,Math.floor(cfg.bos*Math.min(cfg.maintenanceTarget,cfg.maintMax)/100-m.maintenance)));
   // One envelope each, with explanatory placeholder; do not count twice.
   for(const [name,component,amount,code] of [['Pagu indikatif penyediaan buku','books',book,'A.1'],['Pagu indikatif pemeliharaan sarpras','maintenance',maint,'']]){
    if(amount<=0||p.activities.some(a=>norm(a.name)===norm(name)))continue;
    out.unshift(smartCandidate(name,{component,fund:'Berbiaya',code,qty:1,unit:'paket estimasi',price:amount,description:'Alokasi sementara — ganti dengan rincian barang/jasa',note:'Simulasi alokasi, bukan harga satuan pasar; pecah/ganti sebelum final.',envelope:true}));
   }
  }
  return out.slice(0,180);
 }
 function smartOpen(){
  modal('Generator kegiatan dan anggaran',form('smart-gen-form',select('Sumber usulan','mode',[['all','RKT + bank kegiatan SD'],['prior','RKT + bank sesuai prioritas Rapor'],['rkt','Hanya kegiatan dari RKT'],['bank','Bank kegiatan SD']],'all')+'<label class="inline"><input type="checkbox" name="envelope"> Sertakan estimasi pagu buku dan pemeliharaan berdasarkan pengaturan BOS</label><p>Kegiatan tanpa biaya hanya masuk RKT. Kegiatan berbiaya dapat ditambahkan ke RKAS. Usulan belum mengubah data.</p>','Tampilkan usulan'));
 }
 function smartConfig(){
  const c=smartSettings();modal('Pengaturan simulasi BOS Reguler',form('smart-config-form','<div class="fields">'+field('Pagu BOS Reguler (Rp)','bos',c.bos,'number','min="0" step="1"')+select('Status sekolah','status',[['','Belum dikonfirmasi'],['negeri','Negeri'],['swasta','Swasta']],c.status)+field('Minimum penyediaan buku (%)','bookMin',c.bookMin,'number','min="0" max="100" step="0.1" required')+field('Maksimum pemeliharaan (%)','maintMax',c.maintMax,'number','min="0" max="100" step="0.1" required')+field('Target indikatif pemeliharaan (%)','maintenanceTarget',c.maintenanceTarget,'number','min="0" max="100" step="0.1" required')+field('Maksimum honor negeri (%)','honorPublic',c.honorPublic,'number','min="0" max="100" step="0.1" required')+field('Maksimum honor swasta (%)','honorPrivate',c.honorPrivate,'number','min="0" max="100" step="0.1" required')+field('Tahun aturan referensi','referenceYear',c.referenceYear,'number','min="2000" max="2100" required')+'</div>'+field('Dasar aturan yang diverifikasi sekolah','reference',c.reference,'text','required')+'<p>20% adalah batas maksimum pemeliharaan menurut acuan 2026, bukan kewajiban belanja. Atur hanya berdasarkan juknis yang berlaku; parameter di luar acuan 2026 merupakan simulasi pengguna.</p>','Simpan pengaturan'));
 }
 function smartImport(){
  modal('Impor daftar kegiatan sekolah',form('smart-import-form','<p>Tempel satu kegiatan per baris, atau unggah Excel/CSV dengan header Kegiatan, Volume, Satuan, Harga Satuan, Bulan, Biaya, Sumber Dana, Kegiatan ARKAS, Kode Program, Program SNP, Kode Kegiatan, Kode Rekening (kolom lain opsional).</p>'+area('Daftar kegiatan (satu per baris)','list','')+'<label>File XLSX / CSV (maks. 2 MB)<input type="file" name="file" accept=".xlsx,.csv"></label><p>Kode hanya diambil dari file atau isian sendiri; tidak dibuat otomatis. Pemetaan kata kunci adalah usulan.</p>'+btn('Unduh contoh Excel','smart-template'),'Petakan kegiatan'));
 }
 function smartParseRows(rows){
  const aliases={name:['kegiatan','nama kegiatan','program kegiatan','nama program','uraian kegiatan'],qty:['volume','jumlah','kuantitas'],unit:['satuan'],price:['harga satuan','harga satuan rp','harga'],month:['bulan','waktu'],fund:['biaya','pembiayaan','status biaya'],source:['sumber dana'],arkasActivity:['kegiatan arkas'],codeProgram:['kode program'],snp:['program snp','snp'],activityCode:['kode kegiatan'],accountCode:['kode rekening'],description:['uraian barang jasa','uraian','barang jasa']};
  const h=rows.findIndex((row,i)=>i<15&&row.some(x=>aliases.name.includes(norm(x))));
  if(h<0)throw Error('Header Kegiatan tidak ditemukan dalam 15 baris awal. Gunakan contoh Excel.');
  const ix={};for(const [k,list] of Object.entries(aliases))ix[k]=rows[h].findIndex(x=>list.includes(norm(x)));
  return rows.slice(h+1).filter(row=>String(row[ix.name]??'').trim()).slice(0,180).map(row=>{
   const v=k=>ix[k]>=0?String(row[ix[k]]??'').trim():'',name=v('name').slice(0,400),extras={};
   for(const k of ['unit','source','arkasActivity','codeProgram','snp','activityCode','accountCode','description'])if(v(k))extras[k]=v(k).slice(0,500);
   const funding=norm(v('fund'));if(/^(tanpa biaya|tidak|gratis|non biaya|non berbayar)$/.test(funding))extras.fund='Tanpa biaya';else if(/^(berbiaya|ya|berbayar)$/.test(funding))extras.fund='Berbiaya';
   const qty=moneyInput(v('qty')),price=moneyInput(v('price'));if(qty!==null)extras.qty=qty;if(price!==null)extras.price=price;if(!extras.fund&&price>0)extras.fund='Berbiaya';
   const m=months.find(x=>norm(x)===norm(v('month')));if(m)extras.month=m;
   return smartCandidate(name,extras);
  });
 }
 function smartPreview(items){
  if(!items.length)throw Error('Tidak ada usulan baru. Ubah sumber atau masukkan daftar kegiatan.');
  smartDraft={school:db.school,year:db.year,items};const codes=[['','Tidak ditautkan'],...main().map(i=>[i.code,indicatorName(i.code)])];
  modal('Telaah usulan kegiatan',form('smart-apply-form','<p>Centang usulan yang akan diterapkan. Ubah komponen, status pembiayaan, bulan, dan harga. Kode belum tersedia tetap kosong. Data lama tidak ditimpa.</p>'+items.map((x,i)=>'<section class="smart-candidate"><label class="inline smart-check"><input type="checkbox" name="pick'+i+'" '+(x.fund==='Perlu telaah'?'':'checked')+'> '+E(x.name)+'</label><p>'+E(x.note||'')+(x.envelope?' · ALokasi simulasi, wajib dirinci.':'')+'</p><div class="fields">'+select('Indikator','indicator'+i,codes,x.code)+select('Komponen BOS (usulan)','component'+i,components,x.component)+select('Pembiayaan','fund'+i,['Tanpa biaya','Berbiaya','Perlu telaah'],x.fund)+select('Bulan','month'+i,[['','Belum dijadwalkan'],...months],x.month)+field('Uraian barang/jasa','description'+i,x.description)+field('Volume','qty'+i,x.qty,'number','min="0" step="any"')+field('Satuan','unit'+i,x.unit)+field('Harga satuan / alokasi Rp','price'+i,x.price,'number','min="0" step="1"')+field('Sumber dana','source'+i,x.source)+'</div><details><summary>Kegiatan ARKAS dan kode (bila tersedia)</summary><div class="fields">'+field('Kegiatan ARKAS','arkas'+i,x.arkasActivity)+field('Kode program','program'+i,x.codeProgram)+field('Program SNP','snp'+i,x.snp)+field('Kode kegiatan','activityCode'+i,x.activityCode)+field('Kode rekening','accountCode'+i,x.accountCode)+'</div></details></section>').join(''),'Terapkan kegiatan terpilih'));
 }
 function smartApply(p,items){
  let added=0,skipped=0,spent=0;
  for(const x of items){
   let a=x.activity?p.activities.find(z=>z.id===x.activity&&activityYears(z).includes(db.year)):p.activities.find(z=>norm(z.name)===norm(x.name)&&activeThisYear(z));
   if(a&&(a.smartLocked||a.fund!=='Belum diputuskan'&&a.fund!==x.fund||p.budget.some(b=>b.activity===a.id)||!x.activity)){skipped++;continue;}
   if(!a){a=newActivity(x.code,x.root||'',x.name,x.note||'Usulan kegiatan; telaah bersama tim sekolah.');a.years=[db.year];a.program=x.name;a.inspiration=x.name;a.mapping=x.arkasActivity;a.smartOrigin='planner';a.fund=x.fund==='Perlu telaah'?'Belum diputuskan':x.fund;a.month=x.month;p.activities.push(a);added++;}
   else if(a.fund==='Belum diputuskan'){a.fund=x.fund==='Perlu telaah'?'Belum diputuskan':x.fund; if(!a.month)a.month=x.month;added++;}
   if(x.fund==='Berbiaya'&&!p.budget.some(b=>b.activity===a.id)){p.budget.push({id:uid(),activity:a.id,sourceName:a.name,sourceMonth:a.month,description:x.description||x.name,arkasActivity:x.arkasActivity||a.mapping||'',month:x.month||a.month,qty:x.qty,unit:x.unit,price:x.price,source:x.source,code:x.codeProgram,snp:x.snp,activityCode:x.activityCode,accountCode:x.accountCode,component:x.component,smartEnvelope:!!x.envelope,justification:'Draf Smart RKAS. '+(x.note||'')+' Kode dan harga wajib diverifikasi.'});spent++;}
  }return {added,skipped,spent};
 }
 // Document recommendations use actual active report/priority data, not invented school facts.
 function smartNarrative(s=sch()||{},r=cur(),p=plan(),year=db.year){
  const name=s.name||'satuan pendidikan',loc=[s.village,s.district,s.region].filter(Boolean).join(', '),pri=(p.priority||[]).slice(0,8).map(o=>{const i=r?.indicators.find(i=>i.code===o.code);return [o.code,i?.label,i?.score!=null?'(skor '+score(i.score,i.unit)+')':''].filter(Boolean).join(' ');});
  const issues=pri.length?pri.join('; '):'prioritas yang akan ditetapkan melalui penelaahan data bersama tim sekolah';
  const roots=r?[...new Set((p.priority||[]).flatMap(o=>rootsFor(r,o.code).map(z=>z.root)))].slice(0,6):[];
  const actions=(p.activities||[]).filter(a=>activityYears(a).includes(year)).slice(0,5).map(a=>a.program||a.name);
  const intro=s.religiousTone==='neutral'?'Puji dan syukur kami panjatkan ke hadirat Tuhan Yang Maha Esa':'Alhamdulillah, puji dan syukur kami panjatkan ke hadirat Allah Swt., Tuhan Yang Maha Esa';
  return {
   foreword:intro+' atas rahmat dan karunia-Nya sehingga rancangan Dokumen Perencanaan Berbasis Data '+name+' Tahun '+year+' dapat disusun sebagai bahan telaah bersama. Dokumen ini dimaksudkan untuk mengarahkan pengelolaan sekolah secara terencana, transparan, berkeadilan, dan bertanggung jawab, dengan menempatkan kepentingan serta perkembangan murid sebagai pertimbangan utama.\n\n'+
   (r?'Rapor Pendidikan edisi '+r.release+' menjadi salah satu sumber identifikasi kebutuhan sekolah. Fokus yang tercatat pada rancangan ini meliputi '+issues+'. ':'Rapor Pendidikan belum tersedia pada ruang kerja ini; hasil analisis dan penetapan prioritas perlu dilengkapi setelah berkas diunggah. ')+
   'Rencana kegiatan diharapkan menjadi rangkaian langkah nyata yang menghubungkan identifikasi masalah, refleksi akar masalah, pembenahan, pembiayaan, serta pemantauan keberhasilan. Penetapan target dan anggaran tetap memerlukan pembahasan bersama kepala sekolah, guru, tenaga kependidikan, dan komite sekolah sesuai perannya.\n\nKami berharap rancangan ini mendukung penguatan budaya religius, akhlak mulia, sikap saling menghormati, pembelajaran yang bermakna, serta layanan pendidikan yang aman dan inklusif bagi seluruh murid. Masukan dari pengawas pembina dan seluruh warga sekolah sangat diperlukan agar dokumen ini semakin sesuai dengan kondisi nyata. Semoga ikhtiar bersama ini membawa manfaat dan keberkahan bagi peningkatan mutu pendidikan.',
   background:'Pendidikan yang bermutu memerlukan perencanaan yang tidak hanya berorientasi pada kelengkapan administrasi, tetapi juga pada perbaikan proses pembelajaran dan hasil belajar murid. '+name+(loc?' yang berlokasi di '+loc:'')+' perlu menyelaraskan kebutuhan sekolah, karakteristik lingkungan, potensi sumber daya, serta kebijakan pendidikan dengan rencana kerja tahunan dan jangka menengah.\n\n'+
   (r?'Berdasarkan data Rapor Pendidikan edisi '+r.release+(r.data?' (tahun data AN literasi '+r.data+')':'')+', rancangan prioritas yang tercatat adalah '+issues+'. '+(roots.length?'Akar masalah dalam rekomendasi yang terhubung meliputi '+roots.join('; ')+'. ':''):'Data Rapor belum diunggah; kondisi capaian dan akar masalah belum dapat disimpulkan. ')+
   'Informasi tersebut merupakan bahan awal refleksi, bukan pengganti verifikasi lapangan. Tim sekolah perlu menelaah bukti pembelajaran, kesiapan guru, sarana prasarana, kondisi lingkungan, suara murid dan masukan orang tua sebelum menetapkan rencana.\n\n'+
   (actions.length?'Kegiatan yang telah tercatat untuk tahun rencana meliputi '+[...new Set(actions)].join('; ')+'. ':'Daftar kegiatan tahun rencana perlu dilengkapi berdasarkan hasil identifikasi dan refleksi. ')+
   'Kegiatan yang dapat dilakukan melalui sumber daya sekolah tanpa tambahan biaya perlu dibedakan dari kegiatan yang memerlukan pembiayaan. Anggaran disusun berdasarkan kelayakan, kebutuhan nyata, sumber dana, serta regulasi yang berlaku pada tahun anggaran. Usulan biaya tidak merupakan harga resmi.\n\nPerencanaan diarahkan pula pada penguatan budaya religius yang tercermin dalam kejujuran, tanggung jawab, kedisiplinan, kepedulian, pembiasaan ibadah sesuai agama masing-masing, serta toleransi. Seluruh program perlu mendukung lingkungan yang aman, nyaman, inklusif, dan menghargai keragaman. Keberhasilan ditinjau melalui indikator yang dapat diukur, monitoring berkala, dokumentasi bukti dan tindak lanjut yang konsisten.',
   vision:'Terwujudnya '+name+' yang bermutu, berlandaskan keimanan dan ketakwaan kepada Tuhan Yang Maha Esa, berakhlak mulia, berbudaya religius, unggul dalam literasi dan numerasi, adaptif terhadap perkembangan teknologi, serta aman, inklusif dan peduli lingkungan, melalui pembelajaran yang bermakna dan kolaboratif.',
   mission:['Menumbuhkan keimanan, ketakwaan dan akhlak mulia melalui pembiasaan budaya religius, keteladanan, toleransi dan kepedulian sosial.','Mewujudkan pembelajaran yang berkesadaran, bermakna dan menggembirakan serta berpusat pada kebutuhan murid.','Meningkatkan literasi, numerasi, kreativitas, kemandirian dan kemampuan berpikir kritis secara berkelanjutan.','Memprioritaskan pembenahan pada '+issues+' berdasarkan verifikasi dan refleksi tim sekolah.','Mengembangkan kompetensi pendidik melalui komunitas belajar, refleksi, kolaborasi dan pemanfaatan teknologi yang bertanggung jawab.','Mewujudkan lingkungan belajar yang aman, sehat, nyaman, inklusif, bebas diskriminasi dan menghargai keberagaman.','Mengoptimalkan sarana prasarana, sumber pendanaan serta kemitraan dengan keluarga dan masyarakat secara transparan.','Melaksanakan evaluasi berkala dan tindak lanjut berbasis bukti untuk meningkatkan mutu layanan.'].join('\n'),
   goals:['Jangka pendek — tahun '+year+': memvalidasi prioritas '+issues+', menetapkan indikator keberhasilan, penanggung jawab, jadwal dan kegiatan pembenahan yang realistis.','Jangka pendek: melaksanakan pembiasaan religius dan karakter secara inklusif, memperkuat literasi dan numerasi, serta membangun budaya refleksi pembelajaran.','Jangka pendek: menyusun RKT dan rancangan RKAS yang terhubung dengan kebutuhan nyata; meninjau bukti pelaksanaan secara berkala.','Jangka menengah — periode '+year+'–'+(year+3)+': meningkatkan capaian indikator prioritas berdasarkan target yang disepakati, memperkuat praktik pembelajaran, kompetensi guru, keamanan dan tata kelola sekolah.','Jangka menengah: meningkatkan pemanfaatan sumber daya, teknologi dan sarana prasarana sesuai kebutuhan serta memperkuat partisipasi orang tua dan masyarakat.','Jangka panjang: membangun budaya mutu yang berkelanjutan dan menghasilkan lulusan yang beriman, berakhlak mulia, mandiri, cakap, kritis, kreatif, mampu bekerja sama dan bertanggung jawab.'].join('\n')
  };
 }
 function narrativeFields(s){
  const d=smartNarrative(s);return '<p class="draftbar">Kolom kosong tetap bertanda BELUM DIISI. Pratinjau dan cetak menyertakan draf rekomendasi yang disesuaikan dengan data. Gunakan draf untuk menerima isian, lalu sunting dan simpan.</p>'+select('Pembuka religius','religiousTone',[['islam','Nuansa Islami formal'],['neutral','Religius umum'] ],s.religiousTone||'islam')+[['Kata pengantar','foreword'],['Pendahuluan / latar belakang','background'],['Visi','vision'],['Misi (satu butir per baris)','mission'],['Tujuan sekolah (satu butir per baris)','goals']].map(([l,k])=>'<div class="narrative-field">'+area(l,k,s[k]||'')+(!String(s[k]||'').trim()?'<details><summary>BELUM DIISI — lihat draf rekomendasi</summary><p class="narrative-text">'+E(d[k])+'</p>'+btn('Gunakan draf','use-narrative',k)+'</details>':'')+'</div>').join('');
 }
 function docNarratives(s,draft){
  const out={};for(const k of ['foreword','background','vision','mission','goals']){const v=String(s[k]||'').trim();out[k]={text:v||draft[k],draft:!v};}return out;
 }

 function schoolPage(s){
  const fields=(spec)=>'<div class="fields">'+spec.map(([label,k,type,attr])=>field(label,k,s[k],type||'text',attr||'')).join('')+'</div>';
  const card=(title,body)=>'<section class="profile-card"><h2>'+E(title)+'</h2>'+body+'</section>';
  return form('school-form',card('Logo satuan pendidikan','<div class="school-logo">'+(s.logo&&safeFile({data:s.logo})?'<img alt="Logo sekolah" src="'+E(s.logo)+'">':'<div class="cover-mark">PBD</div>')+'<div><label>Logo sekolah (PNG, JPG, WEBP, maks. 300 KB)<input type="file" name="logo" accept="image/png,image/jpeg,image/webp"></label>'+ (s.logo?'<label class="inline"><input type="checkbox" name="removeLogo"> Hapus logo</label>':'')+'</div></div>')+
   card('Identitas satuan pendidikan', '<div class="fields">'+field('Nama satuan pendidikan','name',s.name,'text','required')+field('NPSN','npsn',db.school,'text','required pattern="[0-9]{8}" maxlength="8"'+(db.school?' readonly':''))+'</div>'+fields([['NSS','nss'],['Akreditasi','accreditation'],['Alamat jalan','address'],['Desa / Kelurahan','village'],['Kecamatan','district'],['Kabupaten / Kota','region'],['Provinsi','province'],['Kode pos','postal'],['Telepon','phone','tel'],['Email','email','email'],['Website','website']]))+
   card('Instansi pembina',fields([['Nama pemerintah daerah','government'],['Nama dinas','department'],['Kepala dinas','departmentHead']])+area('Ucapan terima kasih (satu pihak per baris)','acknowledgments',s.acknowledgments))+
   card('Penanda tangan dan tim',fields([['Kepala sekolah','principal'],['NIP kepala sekolah','principalNip'],['Pengawas pembina','supervisor'],['NIP pengawas','supervisorNip'],['Ketua komite','committee'],['Bendahara BOS','treasurer'],['NIP bendahara','treasurerNip'],['Ketua tim penyusun','chair']])+area('Tim penyusun (nama – jabatan, satu per baris)','team',s.team))+
   card('Pengesahan dan verifikasi',fields([['Tempat pengesahan','approvalPlace'],['Tanggal pengesahan','approvalDate','date'],['Verifikasi mulai','verifyStart','date'],['Verifikasi selesai','verifyEnd','date']]))+
   card('Smart Document Generator',narrativeFields(s)), 'Simpan profil sekolah');
 }
 function indicatorName(code){return [code,cur()?.indicators.find(i=>i.code===code)?.label].filter(Boolean).join(' ');}
 function exportsFor(part){return '<div class="actions page-exports">'+btn('Cetak PDF','print','part:'+part)+btn('Excel','excel','part:'+part)+'</div>';}
 function dash(){
  const p=plan(), r=cur(), items=main(), priorities=p.priority.map(o=>items.find(i=>i.code===o.code)).filter(Boolean);
  const bucket=[['Baik',items.filter(i=>/baik|tinggi/i.test(i.rating)).length],['Sedang',items.filter(i=>/sedang/i.test(i.rating)).length],['Kurang',items.filter(i=>/kurang|rendah/i.test(i.rating)).length],['Lainnya / belum tersedia',items.filter(i=>!/baik|tinggi|sedang|kurang|rendah/i.test(i.rating)).length]];
  const cap=items.length||1, max=Math.max(100,...items.map(i=>Math.max(i.score||0,delta(i).old?.score||0)));
  const bars=items.map(i=>{const d=delta(i),color=/kurang|rendah/i.test(i.rating)?'low':/sedang/i.test(i.rating)?'mid':'high';return '<div class="score-col" title="'+E(indicatorName(i.code)+' · '+score(i.score,i.unit)+' · '+changeLabel(i,d.d))+'"><span class="score-track">'+(i.score==null?'': '<i class="'+color+'" style="height:'+Math.max(0,Math.min(100,i.score/max*100))+'%"></i>')+(d.d!=null&&d.old?.score!=null?'<b style="bottom:'+Math.max(0,Math.min(100,d.old.score/max*100))+'%"></b>':'')+'</span><small>'+E(i.code)+'</small></div>';}).join('');
  const ms=months.map(m=>p.budget.filter(b=>b.month===m).reduce((n,b)=>n+(total(b)||0),0)), top=Math.max(1,...ms);
  return '<div class="dash-grid"><div>'+section('Indikator prioritas','Rapor '+r.release,'<div class="priority-grid">'+(priorities.slice(0,3).map(i=>{const d=delta(i);return '<div class="priority-card"><small>'+E(indicatorName(i.code))+'</small><strong>'+E(score(i.score,i.unit))+'</strong>'+ratingBadge(i.rating)+'<small>'+E(changeLabel(i,d.d))+'</small></div>';}).join('')||'<p>Belum ada prioritas. '+link('Buka analisis','analysis')+'</p>')+'</div>')+
   section('Perlu perhatian, di luar prioritas','Sinyal penurunan atau capaian rendah. Tinjau sebelum memilih prioritas.',t(['Indikator','Skor','Perubahan','Aksi'],alerts().filter(i=>!p.priority.some(o=>o.code===i.code)).slice(0,8).map(i=>[E(indicatorName(i.code)),E(score(i.score,i.unit)),E(reason(i)),btn('Tambah ke rencana','prior',i.code)])))+
   section('Skor indikator '+r.release,'Batang = skor sekarang · garis = pembanding setara. Skala mengikuti nilai terbesar.', '<div class="score-scroll"><div class="score-chart">'+bars+'</div></div><div class="chart-legend"><span>● Baik / lainnya</span><span class="mid-text">● Sedang</span><span class="low-text">● Kurang</span></div>')+
   section('RKT '+db.year,'Kegiatan aktif tahun ini.',t(['Indikator','Kegiatan','Biaya'],rktActs().slice(0,5).map(a=>[E(indicatorName(a.code)),E(a.program||a.name),E(a.fund)]))+link('Buka RKT','rkt'))+'</div><div>'+
   section('Sebaran capaian','Indikator utama',bucket.map(([k,v])=>'<div class="distribution"><span>'+E(k)+'</span><strong>'+v+'</strong><div><i style="width:'+v/cap*100+'%"></i></div></div>').join(''))+
   section('Rancangan anggaran '+db.year,'Total terhitung','<div class="budget-number">'+money(sum())+'</div><p>Pagu: '+money(p.pagu)+' · Sisa sementara: '+(p.pagu==null?'—':money(p.pagu-sum()))+'</p><div class="month-chart">'+ms.map((v,i)=>'<div title="'+E(months[i]+' '+money(v))+'"><i style="height:'+v/top*100+'%"></i><small>'+months[i].slice(0,3)+'</small></div>').join('')+'</div>'+link('Buka RKAS','rkas'))+
   section('Status dokumen','Ruang kerja saat ini', [['Rapor',rp().length],['Benahi',p.activities.length],['RKJM',programs().length],['RKT',rktActs().length],['RKAS',p.budget.length],['Versi dokumen',p.snapshots.length]].map(([k,v])=>'<div class="status-line"><span>'+k+'</span>'+badge(v+' data',v?'':'neutral')+'</div>').join('')+link('Buka dokumen','doc'))+'</div></div>';
 }
 function programs(){return plan().programs||[];}
 function programSeed(){
  const p=pwrite(),r=cur(); if(!r)throw Error('Unggah Rapor terlebih dahulu.');
  p.programs??=[];
  for(const pr of p.priority){
   if(p.programs.some(o=>o.code===pr.code))continue;
   const i=r.indicators.find(x=>x.code===pr.code); const roots=rootsFor(r,pr.code);
   p.programs.push({id:uid(),code:pr.code,name:'Penguatan '+(i?.label||pr.code)+(roots.length?' melalui '+[...new Set(roots.map(x=>x.root))].join('; '):''),baseline:i?.score??'',targets:[0,1,2,3].map(n=>p.activities.find(a=>a.code===pr.code&&a.milestones?.[n])?.milestones[n]||'')});
  }
 }
 function editProgram(o){
  modal('Program RKJM',form('program-form','<input type="hidden" name="id" value="'+E(o.id)+'">'+select('Indikator','code',[['','Pilih indikator'],...main().map(i=>[i.code,indicatorName(i.code)]),...(o.code&&!main().some(i=>i.code===o.code)?[[o.code,o.code]]:[])],o.code)+area('Program','name',o.name)+field('Skor awal','baseline',o.baseline,'text')+'<div class="fields">'+[0,1,2,3].map(i=>field('Target '+(db.year+i)+'/'+(db.year+i+1),'t'+i,o.targets[i])).join('')+'</div><p>Target merupakan keputusan sekolah, bukan angka resmi otomatis.</p>'));
 }
 function render(){
  const s=sch(), p=plan(), r=cur();
  if(page==='help')return refPage();
  if(page==='feedback')return section('Beri masukan untuk PBD Mandiri','Ceritakan langkah yang terasa mudah atau membingungkan. Tidak perlu menulis nama, email, atau menempel data Rapor.',form('feedback-form',`<div class="fields">${select('Seberapa mudah digunakan?','ease',[['','Pilih'],['mudah','Mudah'],['cukup','Cukup mudah'],['sulit','Masih sulit']],'','required')}${select('Bagian yang dicoba','section',[['','Pilih'],['impor','Impor Rapor'],['analisis','Hasil analisis'],['rencana','Rencana dan anggaran'],['laporan','Unduh atau cetak laporan'],['tampilan','Tampilan HP atau komputer'],['lainnya','Lainnya']],'','required')}</div><label>Masukan<textarea name="message" rows="4" minlength="5" maxlength="1200" required placeholder="Contoh: Nama sekolah langsung terbaca, tetapi tombol unduh sulit ditemukan."></textarea></label><p class="trial-note">Hanya isi formulir ini yang dikirim. Berkas dan dokumen tetap ada di perangkat.</p><p id="feedback-status" role="status"></p>`,'Kirim masukan'));

  if(page==='review'&&s)return reviewPage();
  if(page==='home'){
   if(s&&r)return exportsFor('dashboard')+dash();
   const next=!s?['Mulai: unggah Rapor','import']:!r?['Lanjutkan: impor Rapor','import']:!p.priority.length?['Lanjutkan: pilih prioritas','analysis']:!p.activities.length?['Lanjutkan: susun Benahi','benahi']:['Lanjutkan: tinjau draf Benahi','benahi'];
   return `<div class="hero"><div class="hero-t"><div class="eyebrow">Dari Rapor ke tindak lanjut</div><h2>Rencana kerja yang bisa ditelusuri.</h2><p>Unggah Rapor Pendidikan Excel. Nama sekolah, NPSN, dan indikator dibaca dari berkas. Lanjutkan menyusun rencana, lalu unduh hasilnya.</p>${btn(next[0],'go',next[1],'primary')}</div><div class="hero-art">${ART()}</div></div><div class="cards">${[['Rapor dibaca',rp().length],['Prioritas sekolah',p.priority.length],['Kegiatan rencana',p.activities.length],['Belanja terhitung',money(sum())]].map(([l,v])=>`<div class="tile"><span>${l}</span><strong${typeof v==='number'?` data-n="${v}"`:''}>${v}</strong></div>`).join('')}</div>`+
    section('Perlu perhatian','Sinyal awal, bukan prioritas resmi atau keputusan sekolah.',t(['Indikator','Skor','Alasan'],alerts().slice(0,10).map(x=>[E(x.code+' '+x.label),E(f(x.score)+(x.unit==='%'?'%':'')),E(reason(x))])))+
    section('Prioritas kerja tim','Pilih tahap sesuai pekerjaan sekolah. Telaah dan penetapan dilakukan setelah rencana siap.',`<div class="actions">${link('1. Cek Rapor','import')}${link('2. Susun rencana','analysis')}${link('3. Catat pelaksanaan','monev')+link('Cek kesiapan dokumen','review')}</div>`)+section('Bantu uji coba','Coba impor Rapor, lihat analisis, atau unduh satu laporan. Ceritakan bagian yang masih membuat ragu.',btn('Beri masukan','go','feedback'));
  }
  if(page==='school')return (s?exportsFor('profile'):'')+schoolPage(s||schoolForm());
  if(page==='backup')return section('Penyimpanan perangkat','Gunakan hanya pada perangkat pribadi. Data tersimpan lokal, bukan sinkronisasi server.',btn(persistent?'Nonaktifkan penyimpanan perangkat':'Aktifkan penyimpanan perangkat','persist','','primary')+'<p>'+ (persistent?'Aktif — data tetap ada setelah tab ditutup.':'Mode sesi — data hilang ketika tab ditutup.')+'</p>')+section('Cadangkan atau pindahkan data','Isian disimpan selama tab ini terbuka, termasuk saat halaman dimuat ulang. Unduh cadangan JSON untuk melanjutkan setelah menutup tab atau pindah perangkat.',`<div class="actions">${btn('Unduh cadangan lengkap','backup','','primary')}${btn('Pulihkan cadangan','restore')}</div><p>Cadangan berisi data sekolah dan lampiran. Bagikan hanya kepada pihak berwenang.</p>`);
  if(page==='import')return section('Impor Rapor Pendidikan','Pilih Excel (.xlsx) asli dari Rapor Pendidikan. Bisa memilih beberapa edisi untuk sekolah yang sama. Berkas tidak dikirim ke server.',`<div class="upload-zone"><strong>Unggah file Rapor Pendidikan (.xlsx)</strong><p>Excel asli, dapat memilih lebih dari satu edisi.</p><input id="xlsx" type="file" accept=".xlsx" multiple></div><div id="preview"></div>`)+section('Arsip Rapor','Edisi mengikuti judul kolom skor. Tahun AN dan tanggal pemutakhiran ditampilkan terpisah; tahun terbit hanya dicatat jika diketahui.',t(['Edisi di berkas','Tahun AN literasi','Tahun terbit (konfirmasi)','Berkas diperbarui','Indikator','Sumber'],rp().map(x=>[x.release,x.data??'—',x.publication??'—',E(x.updated||'—'),x.indicators.length,E(x.filename)])))+rp().map(x=>section('Pratinjau prioritas Rapor '+x.release,'Urutan, skor, dan akar masalah dari lembar rekomendasi prioritas.',priorPreview(x))).join('');
  if(!s)return section('Unggah Rapor terlebih dahulu','Nama sekolah, indikator dan rekomendasi diambil dari berkas Excel Rapor Pendidikan.',btn('Unggah Rapor','go','import','primary'));
  if(page==='analysis'){
   if(!r)return section('Rapor belum tersedia','Impor Rapor untuk melihat indikator dan rekomendasi.',link('Impor Rapor','import'));
   const controls=`<div class="actions analysis-tools">${btn('Cetak PDF','print','current-analysis')}${btn('Excel','excel','current-analysis')}<input id="query" aria-label="Cari indikator atau akar masalah" placeholder="Cari indikator atau akar masalah" value="${E(search)}"><select id="rapor-picker" aria-label="Rilis Rapor">${rp().map(x=>opt(x.release,`Rapor ${x.release}`,r.release)).join('')}</select></div><div class="actions tabs analysis-tabs">${[['utama','Indikator utama'],['sub','Subindikator'],['rek','Rekomendasi'],['prior','Prioritas']].map(([k,l])=>`<button type="button" data-act="tab" data-id="${k}" aria-pressed="${tab===k}">${l}</button>`).join('')}</div>`;
   return section('Edisi Rapor '+r.release,`Tahun AN literasi: ${r.data??'belum dikonfirmasi'} · Skor tahun lalu mengikuti kolom pembanding pada Rapor. Perubahan tampil hanya jika dapat dibandingkan.`,controls+'<div id="analysis-table">'+analysisTable()+'</div>');
  }
  const toolbar=`<div class="actions">${btn('Tambah kegiatan','edit','','primary')}${btn('Ambil dari prioritas','from-prior')}</div>`;
  if(page==='benahi')return exportsFor('benahi')+section('Identifikasi, Refleksi, Benahi','Draf dari rekomendasi prioritas Rapor. Sesuaikan program, kegiatan, dan tahun pelaksanaan bersama tim sekolah.',toolbar+t(['Identifikasi','Akar masalah','Program Benahi','Kegiatan Benahi','Tahun','Aksi'],actRows(p.activities,'benahi')));
  if(page==='rkjm')return exportsFor('rkjm')+section(`RKJM ${db.year}/${db.year+1} – ${db.year+3}/${db.year+4}`,'Program per indikator; target empat tahun dapat disunting.','<div class="actions">'+btn('Buat dari prioritas','seed-program','','primary')+btn('Tambah program','program')+btn('Simulasi target','target-sim')+'</div>'+t(['Indikator','Program','Awal',...[0,1,2,3].map(i=>(db.year+i)+'/'+(db.year+i+1)),'Aksi'],programs().map(o=>[E(indicatorName(o.code)),E(o.name),E(o.baseline),...o.targets.map(E),btn('Ubah','program',o.id)+btn('Hapus','delete-program',o.id,'quiet')]))+(programs().length?'':'<p>Gunakan tombol Buat dari prioritas atau tambah program. Target lama pada Benahi tetap tersimpan.</p>'));
  if(page==='rkt')return exportsFor('rkt')+section('Smart Planner','Usulkan kegiatan dari data sekolah atau bank kegiatan.','<div class="actions">'+btn('Generator kegiatan','smart-open','','primary')+btn('Impor / tempel daftar','smart-import')+'</div>')+section('Rencana Kerja Tahunan '+db.year,'Kegiatan lintas tahun tetap terhubung ke Benahi; edit rincian pelaksanaan untuk tahun aktif.',toolbar+t(['No','Identifikasi','Akar masalah','Kegiatan Benahi','Implementasi','Sasaran / PIC','Waktu','Biaya','Aksi'],rktActs().map((a,i)=>[i+1,E(indicatorName(a.code)),E(a.root),E(a.program||a.name),E(a.reason||a.name),E([a.target,a.person].filter(Boolean).join(' · ')),E(a.schedule||a.month||'—'),badge(a.fund),btn('Ubah','edit',a.id)+btn('Hapus','delete-act',a.id,'quiet')])));
  if(page==='rkas'){
   const b=p.budget.filter(x=>total(x)===null).length;
   return exportsFor('rkas')+smartLimits()+`<div class="cards">${[['Pagu',p.pagu==null?'Belum diisi':money(p.pagu)],['Terhitung',b===p.budget.length&&b>0?'Belum dihitung':money(sum())],['Sisa sementara',p.pagu==null||b>0?'—':money(p.pagu-sum())],['Harga / volume belum lengkap',b]].map(([k,v])=>`<div class="tile"><span>${k}</span><strong>${v}</strong></div>`).join('')}</div>`+
    section('Rancangan RKAS '+db.year,'Hanya rancangan kerja, bukan input atau dokumen resmi ARKAS.',`<div class="actions">${btn('Tarik dari RKT','from-rkt','','primary')}${btn('Tambah belanja','budget')}${btn('Atur pagu','pagu')}${btn('Pagu per sumber','cap')}</div>`+(p.pagu!==null&&sum()>p.pagu?'<p class="warning">Total tercatat melebihi pagu.</p>':'')+
    t(['Kegiatan Benahi','Kegiatan ARKAS','Uraian barang/jasa','Bulan','Volume','Harga satuan','Total','Sumber / kode','Status','Aksi'],p.budget.map(b=>{
     const a=actBy(b.activity), stale=b.activity&&(!a||a.fund!=='Berbiaya'||a.name!==b.sourceName||a.month!==b.sourceMonth||!activeThisYear(a));return [E(a?.program||a?.name||b.sourceName||'Belanja manual'),E(b.arkasActivity||b.mapping||'—'),E(b.description),E(b.month),E(b.qty==null?'—':f(b.qty)+' '+b.unit),money(b.price),money(total(b)),E([b.source,b.code,compName(b.component)].filter(Boolean).join(' / ')),stale?badge('Tinjau perubahan RKT','warn'):b.smartEnvelope?badge('Alokasi simulasi','warn'):!b.component?badge('Perlu verifikasi','warn'):badge('Draf'),(b.smartLocked?btn('Buka kunci','smart-lock',b.id):btn('Ubah','budget',b.id)+btn('Kunci','smart-lock',b.id)+btn('Hapus','delete-budget',b.id,'quiet'))];
    })))+section('Ringkasan per sumber dana','Bandingkan pagu dan belanja. Nama sumber diambil dari baris belanja; pagu yang belum diisi tidak dihitung nol.',t(['Sumber','Pagu','Belanja terhitung','Sisa','Belum dihitung'],fundRows().map(x=>[E(x[0]),money(x[1]),money(x[2]),x[3]===null?'—':money(x[3]),x[4]])));
  }
  if(page==='monev')return section('Monitoring, evaluasi, dan tindak lanjut','Pisahkan bukti realisasi dari rencana. Isi refleksi dan tindak lanjut setelah kegiatan.',t(['Kegiatan','PJ','Status','Realisasi','Biaya nyata','Tindak lanjut','Batas waktu','Bukti','Aksi'],actRows(rktActs(),'monev')));
  if(page==='report'||page==='doc'){
   const names=reportSections();
   return section(page==='doc'?'Paket Dokumen PBD':'Laporan per bagian','Simpan versi jika ingin mempertahankan salinan yang tidak berubah saat rencana disunting.',`<div class="actions">${page==='report'?`<select id="part" aria-label="Bagian laporan">${opt('all','Semua bagian','all')}${names.map(([k,n])=>opt(k,n,'' )).join('')}</select>`:''}${btn('Cetak / Simpan PDF','print','','primary')}${btn('Word (.docx)','word')}${btn('Excel (.xlsx)','excel')}${btn('Simpan versi','snapshot')}${page==='doc'?btn('Impor data perencanaan (.json)','restore'):''}</div><div class="doc-preview">${documentHtml(model(),null)}</div>`)+
    section('Versi tersimpan','Versi mengikuti kondisi saat disimpan.',t(['Tanggal','Sekolah / tahun','Aksi'],p.snapshots.map(x=>[E(new Date(x.date).toLocaleString('id-ID')),E(x.doc.name+' / '+x.doc.year)+'<br>'+badge(x.doc.stage||'Draf arsip lama'),btn('PDF','print',x.id)+btn('Word','word',x.id)+btn('Excel','excel',x.id)])));
  }
  return '';
 }
 function analysisTable(){
  const r=cur(), priorities=plan().priority; if(!r)return '';
  const match=(...xs)=>xs.join(' ').toLowerCase().includes(search.trim().toLowerCase());
  if(tab==='prior')return t(['Indikator','Akar masalah','Program Benahi','Kegiatan Benahi','Aksi'],priorities.flatMap(p=>rootsFor(r,p.code)).filter(x=>match(x.code,x.root,x.title,x.reason)).map(x=>[E(indicatorName(x.code)),E(rootLabel(r,x)),E(x.title),E(x.reason||x.title),plan().activities.some(a=>(a.origin===x.id||a.originKey===recKey(x))&&activeThisYear(a))?badge('Ada di RKT'):btn('Jadikan kegiatan','rec',x.id)]));
  if(tab==='rek')return t(['Kode','Akar masalah','Program Benahi','Kegiatan Benahi','Aksi'],r.recs.filter(x=>match(x.code,x.root,x.title,x.reason)).sort((a,b)=>Number(b.prior)-Number(a.prior)).map(x=>[E(x.code)+(x.prior?' <br>'+badge('Prioritas Rapor'):''),E(rootLabel(r,x)),E(x.title),E(x.reason||x.title),btn('Jadikan kegiatan','rec',x.id)+(x.mapping?' <small>Padanan ARKAS tersedia</small>':'')]));
  const selected=tab==='prior'?priorities.map(p=>r.indicators.find(x=>x.code===p.code)).filter(Boolean):r.indicators.filter(x=>tab==='sub'?x.code.split('.').length>2:x.code.split('.').length===2);
  const heads=['Kode','Indikator','Capaian','Skor '+r.release,r.oldRelease?'Tahun lalu · '+r.oldRelease:'Tahun lalu','Perubahan',...(tab==='prior'?['Akar masalah']:[]),'Aksi'];
  return '<div class="analysis-data">'+t(heads,selected.filter(x=>match(x.code,x.label,...rootsFor(r,x.code).map(rec=>rec.root))).map(x=>{
   const d=delta(x), p=priorities.find(o=>o.code===x.code), status=d.d==null?'neutral':d.d===0?'neutral':d.d<0?'warn':'';
   return [E(x.code),E(x.label),ratingBadge(x.rating),E(score(x.score,x.unit)),E(score(d.old?.score,d.old?.unit)),badge(changeLabel(x,d.d),status),...(tab==='prior'?[rootList(r,rootsFor(r,x.code))]:[]),((x.score!=null||p)?btn(p?'Lepas prioritas':'Jadikan prioritas','prior',x.code,p?'quiet':''):'')+btn('Jejak data','trace',x.code,'quiet')+(p?btn('Telaah','edit-prior',x.code)+`<br><small>${E(p.note)}</small>`:'')];
  }))+'</div>';
 }
 function modal(title,markup){const d=$('#dialog');$('#dialog-title').textContent=title;$('#dialog-body').innerHTML=markup;if(!d.open)d.showModal();setDraft();}
 function close(){if($('#dialog').open)$('#dialog').close();}
 function getInputs(form){return Object.fromEntries(new FormData(form));}
 function draftKey(form){
   const id=form?.getAttribute('id');
   if(!['activity-form','log-form'].includes(id)||!db.school)return '';
   const value=form.elements.namedItem('id')?.value;
   return 'pbd-trial.draft:'+db.school+':'+db.year+':'+id+':'+(actBy(value)?value:(form.elements.namedItem('origin')?.value||'new'));
 }
 function draftFields(form){return [...form.elements].filter(x=>x.name&&!['hidden','file','checkbox','submit','button'].includes(x.type));}
 function setDraft(){
  const form=$('#dialog-body form'), k=draftKey(form);if(!k)return;
  const p=document.createElement('div');p.className='draftbar';p.innerHTML='<span class="draft-status" role="status">Isian sementara disimpan otomatis. Klik Simpan untuk menerapkan ke dokumen.</span> '+btn('Buang isian sementara','discard','','quiet');form.prepend(p);
  try{const d=JSON.parse(draftStore.getItem(k)||'null');if(!d)return;for(const x of draftFields(form))if(Object.hasOwn(d,x.name))x.value=d[x.name];p.querySelector('span').textContent='Isian sementara dipulihkan. Belum masuk ke dokumen sampai disimpan.';}catch{}
 }
 function captureDraft(form){
  const k=draftKey(form);if(!k)return;
  try{draftStore.setItem(k,JSON.stringify(Object.fromEntries(draftFields(form).map(x=>[x.name,x.value]))));const status=form.querySelector('.draft-status');if(status)status.textContent='Isian sementara tersimpan. Belum diterapkan ke dokumen.';}
  catch{const status=form.querySelector('.draft-status');if(status)status.textContent='Isian sementara gagal disimpan. Coba Simpan atau cadangkan data.';}
 }
 function editActivity(a){
  const r=cur(), years=activityYears(a), opts=[...new Set([...(r?.indicators||[]).filter(x=>x.code.split('.').length===2||x.code===a.code).map(x=>x.code),...(a.code?[a.code]:[])])];
  const period=[...new Set([[0,1,2,3].map(i=>db.year+i),years].flat())].sort((a,b)=>a-b);
  modal(page==='rkt'?'Rincian RKT':a.origin?'Ubah Benahi':'Kegiatan Benahi',form('activity-form',
   `<input type="hidden" name="id" value="${E(a.id)}"><input type="hidden" name="origin" value="${E(a.origin||'')}"><input type="hidden" name="period" value="${period.join(',')}">
   ${select('Identifikasi masalah','code',[['','Pilih indikator (opsional)'],...opts.map(c=>[c,c+' '+(r?.indicators.find(x=>x.code===c)?.label||'')])],a.code)}
   ${area('Refleksi / akar masalah (L2)','root',a.root)}${area('Program Benahi','program',a.program||a.name)}${area('Kegiatan Benahi','reason',a.reason||a.name)}${field('Nama singkat kegiatan (untuk RKT)','name',a.name,'text','required')}
   <div class="fields">${period.map(y=>select('Dilaksanakan '+y+'/'+(y+1),'do'+y,['Ya','Tidak'],years.includes(y)?'Ya':'Tidak')).join('')}</div>
   <details class="planning-detail" ${page==='rkt'?'open':''}><summary>Jadwal, penanggung jawab, target, dan anggaran</summary><div class="fields">${field('Sasaran','audience',a.audience)}${field('Penanggung jawab (PIC)','person',a.person)}${field('Waktu pelaksanaan','schedule',a.schedule)}${field('Sumber daya','resources',a.resources)}${area('Kegiatan inspirasi','inspiration',a.inspiration||a.program)}${select('Bulan','month',[['','Belum dijadwalkan'],...months],a.month)}${select('Kebutuhan anggaran','fund',['Belum diputuskan','Tanpa biaya','Berbiaya'],a.fund)}${field('Target kegiatan','target',a.target)}${field('Ukuran keberhasilan / cara mengukur','measure',a.measure)}${field('Skor awal','baseline',a.baseline)}${a.milestones.map((x,i)=>field('Target '+(db.year+i),'m'+i,x)).join('')}</div></details>`));
 }
 function editBudget(b){
  const acts=plan().activities.filter(a=>(a.fund==='Berbiaya'&&activeThisYear(a))||a.id===b.activity);
  modal('Belanja rancangan RKAS',form('budget-form',`<input type="hidden" name="id" value="${E(b.id)}"><div class="fields">${select('Terkait kegiatan','activity',[['','Belanja manual'],...acts.map(a=>[a.id,a.name])],b.activity)}${field('Kegiatan ARKAS','arkasActivity',b.arkasActivity||actBy(b.activity)?.mapping||'')}${field('Uraian barang/jasa','description',b.description,'text','required')}${select('Bulan','month',months,b.month)}${field('Volume','qty',b.qty,'number','min="0" step="any"')}${field('Satuan','unit',b.unit)}${field('Harga satuan (Rp)','price',b.price,'number','min="0" step="1"')}${field('Sumber dana','source',b.source)}${select('Komponen BOS Reguler','component',components,b.component||'')}${field('Kode program','code',b.code)}${field('Program (SNP)','snp',b.snp)}${field('Kode kegiatan','activityCode',b.activityCode)}${field('Kode rekening','accountCode',b.accountCode)}</div>${b.smartEnvelope?'<p class="warning">Baris merupakan alokasi indikatif. Rinci atau ganti dengan barang/jasa aktual sebelum penetapan; jangan dihitung ganda.</p><label class="inline"><input name="resolvedEnvelope" type="checkbox"> Saya telah mengganti alokasi dengan rincian biaya nyata</label>':''}${area('Rujukan komponen / alasan belanja manual','justification',b.justification)}${actBy(b.activity)?.mapping?`<details><summary>Padanan kegiatan dari Rapor (perlu ditinjau)</summary><p style="white-space:pre-line">${E(actBy(b.activity).mapping)}</p></details>`:''}`));
 }
 function editLog(a){
  modal('Catat pelaksanaan',form('log-form',`<input type="hidden" name="id" value="${E(a.id)}"><p>${E(a.name)}</p><div class="fields">${select('Status','status',states,a.status)}${field('Tanggal pelaksanaan','date',a.date,'date')}${field('Realisasi anggaran (Rp)','spent',a.spent,'number','min="0" step="1"')}${field('Batas tindak lanjut','deadline',a.deadline,'date')}</div>${area('Realisasi kegiatan','actual',a.actual)}${area('Temuan dan refleksi','evaluation',a.evaluation)}${area('Tindak lanjut','follow',a.follow)}<label>Bukti JPG, PNG, WebP, atau PDF (maks. 300 KB per berkas)<input type="file" name="evidence" accept="image/jpeg,image/png,image/webp,application/pdf" multiple></label>`+
   a.evidence.map((x,i)=>`<div class="actions"><label class="inline"><input type="checkbox" name="remove" value="${i}"> Hapus ${E(x.name)}</label>${safeFile(x)?`<a href="${E(x.data)}" download="${E(x.name)}">Unduh bukti</a>`:''}</div>`).join('')));
 }
 
 const refs=[
  ['Standar Pengelolaan • Permendikdasmen 26/2025','Sekolah menyusun rencana bersama komite, kepala sekolah menetapkan; rencana empat tahunan dijabarkan dalam rencana kerja tahunan, lalu dipantau dan dievaluasi.','regulation'],
  ['Perencanaan Berbasis Data • Rumah Pendidikan','Rapor menjadi titik berangkat untuk identifikasi dan refleksi. Keputusan kegiatan tetap menyesuaikan kondisi sekolah.','pbd'],
  ['Penamaan dan perubahan indikator Rapor • Rumah Pendidikan','Nama edisi, tahun data/AN, dan tahun terbit tidak selalu sama. Tahun pemutakhiran berkas juga tidak otomatis menjadi tahun terbit.','rapor'],
  ['Juknis BOSP 2026 • Permendikdasmen 8/2026, Lampiran II','Rujukan khusus tahun 2026; untuk tahun anggaran lain cek aturan, sumber dana, kode, dan ketentuan daerah yang berlaku.','bosp'],
  ['Tentang ARKAS • Rumah Pendidikan','Gunakan PBD Mandiri untuk rancangan dan telaah. Pengajuan dan proses keuangan resmi tetap melalui ARKAS.','arkas']
 ];
 function reviewData(){return plan().review||{date:'',committee:'',participants:'',reference:'',leader:'',notes:'',purpose:''};}
 function activityYears(a){
  if(Array.isArray(a.years))return a.years;
  return Number.isInteger(a.start)&&Number.isInteger(a.finish)&&a.finish>=a.start&&a.finish-a.start<=100?Array.from({length:a.finish-a.start+1},(_,i)=>a.start+i):[];
 }
 function activeThisYear(a){return activityYears(a).includes(db.year);}
 function rktActs(){return plan().activities.filter(activeThisYear);}
 function outstanding(){
  const p=plan(), m=reviewData(), issues=[];
  const put=(t,v)=>issues.push([t,v]);
  if(!sch()?.vision?.trim()||!sch()?.mission?.trim()||!m.purpose?.trim())put('Isi visi, misi, dan tujuan rencana.','school');
  if(!cur())put('Impor Rapor dan periksa sumbernya.','import');
  if(!p.priority.length)put('Tetapkan minimal satu prioritas sekolah beserta alasan.','analysis');
  for(const x of p.priority){
   if(!x.reflection?.trim()||!x.evidence?.trim())put(`${x.code}: lengkapi refleksi akar masalah dan rujukan bukti.`,'analysis');
   if(!rktActs().some(a=>a.code===x.code))put(`${x.code}: belum ada kegiatan RKT yang terkait.`,'rkt');
   if(cur()&&x.release!==cur().release)put(`${x.code}: tinjau kembali prioritas untuk edisi Rapor yang aktif.`,'analysis');
  }
  if(!rktActs().length)put('Isi kegiatan RKT yang dijadwalkan pada tahun rencana.','rkt');
  for(const a of rktActs()){
   if(!a.person?.trim()||!a.target?.trim()||!a.measure?.trim())put(`${a.name}: isi penanggung jawab, target, dan cara mengukurnya.`,'rkt');
   if(!a.month)put(`${a.name}: tentukan bulan kegiatan.`,'rkt');
   if(a.fund==='Belum diputuskan')put(`${a.name}: putuskan kebutuhan biaya.`,'rkt');
   if(a.fund==='Berbiaya'&&!p.budget.some(b=>b.activity===a.id))put(`${a.name}: belum ada baris di rancangan RKAS.`,'rkas');
  }
  for(const b of p.budget){
   if(total(b)===null||!b.source?.trim()||!b.code?.trim())put(`${b.description||b.sourceName||'Baris belanja'}: lengkapi volume, harga, sumber dan kode.`,'rkas');
   if(staleBudget(b))put(`${b.description||b.sourceName||'Baris belanja'}: tinjau perubahan kegiatan RKT.`,'rkas');
   if(!b.activity&&!b.justification?.trim())put(`${b.description||'Belanja manual'}: isi alasan atau tautkan ke kegiatan RKT.`,'rkas');
  }
  if(p.budget.length&&p.pagu===null)put('Masukkan pagu jika ada belanja yang direncanakan.','rkas');
  if(p.pagu!==null&&sum()>p.pagu)put('Rancangan belanja melebihi pagu keseluruhan.','rkas');
  for(const r of fundRows())if(r[1]!==null&&r[2]>r[1])put(`Belanja ${r[0]} melebihi pagu sumber dana tersebut.`,'rkas');
  if(!m.date||!m.committee?.trim()||!m.participants?.trim()||!m.leader?.trim()||!m.reference?.trim())put('Catat rapat, perwakilan komite, peserta, hasil keputusan dan rujukan penetapan.','review');
  return issues;
 }
 function staleBudget(b){
  const a=actBy(b.activity);
  return !!b.activity&&(!a||a.fund!=='Berbiaya'||a.name!==b.sourceName||a.month!==b.sourceMonth||!activeThisYear(a));
 }
 function fundRows(){
  const p=plan(), entries=Object.entries(p.fundCaps||{}), caps=new Map(entries), keys=new Set([...entries.map(([k])=>k),...p.budget.map(b=>b.source?.trim()||'Belum ditetapkan')]);
  return [...keys].map(k=>{const rows=p.budget.filter(b=>(b.source?.trim()||'Belum ditetapkan')===k),used=rows.reduce((s,b)=>s+(total(b)??0),0),v=caps.get(k)??null;return [k,v,used,v===null?null:v-used,rows.filter(b=>total(b)===null).length];});
 }
 function reviewPage(){
  const m=reviewData(), issues=outstanding();
  return section('Cek kesiapan rencana','Daftar ini membantu tim sekolah menelaah dokumen. Bukan validator resmi atau tanda tangan digital.',issues.length?
   `<p class="warning">${issues.length} hal perlu ditinjau sebelum rencana dicatat sebagai ditetapkan.</p>${t(['Pemeriksaan','Tindakan'],issues.map(([l,v])=>[E(l),link('Buka '+views[v],v)]))}`:
   `<p>${badge('Siap ditelaah','')}</p>`)+
   section('Rapat, komite, dan keputusan','Isi catatan berdasarkan rapat dan dokumen sekolah yang sebenarnya.',form('review-form',`<div class="fields">${field('Tanggal rapat','date',m.date,'date')}${field('Perwakilan komite sekolah','committee',m.committee)}${field('Peserta / unsur yang terlibat','participants',m.participants)}${field('Kepala sekolah yang menetapkan','leader',m.leader)}${field('Nomor / rujukan berita acara atau penetapan','reference',m.reference)}</div>${area('Tujuan satuan pendidikan / rencana','purpose',m.purpose)}${area('Ringkasan keputusan rapat','notes',m.notes)}`))+
   section('Arsip versi penetapan','Gunakan setelah penetapan yang sebenarnya. Perubahan setelah itu tetap menjadi draf sampai dicatat kembali.',`<div class="actions">${btn('Catat penetapan dan arsipkan','approve','','primary')}${link('Buka arsip laporan','doc')}</div>${plan().snapshots.filter(x=>x.doc.stage==='Ditetapkan sekolah').length} versi penetapan tercatat.`);
 }
 function refPage(){
  return section('Acuan dan cara pakai','Rujukan resmi, dibuka hanya saat tautan dipilih. Aplikasi tetap berfungsi tanpa internet.',
   refs.map(([title,description,k])=>`<article class="import-item"><strong>${E(title)}</strong><p>${E(description)}</p><a href="${E(sourceUrls[k])}" target="_blank" rel="noopener noreferrer">Buka sumber resmi ↗</a></article>`).join(''))+
   section('Prinsip pembacaan data','Rapor tidak otomatis menentukan keputusan sekolah.',`<p>Data tidak tersedia berbeda dari nol. Data yang menurut sumber tidak sebanding tidak dibuatkan tren. Sinyal penurunan dipakai untuk membuka diskusi, bukan untuk memberi peringkat antar sekolah.</p><p>Jangan sertakan nama murid atau data kasus individual ketika bukti dapat diberikan dalam bentuk rekap anonim. Cadangan JSON tidak dienkripsi oleh aplikasi.</p>`);
 }
 function inspectIndicator(code){
  const r=cur(), x=r?.indicators.find(i=>i.code===code);
  if(!x)return;
  const d=delta(x);
  const rows=[
   ['Berkas aktif',E(r.filename)],['Posisi pada Excel',E('LAPORAN RAPOR · baris '+x.line)],
   ['Tahun sesuai judul skor',E(r.release)],['Sumber data per indikator',E(x.source||'Tidak dicantumkan pada baris')],
   ['Skor tahun ini',E(score(x.score,x.unit))],['Kolom pembanding'+(r.oldRelease?' '+r.oldRelease:''),E(score(d.embedded?.score,d.embedded?.unit))],
   ['Berkas pembanding terpisah',E(d.previous?(d.previous.filename+' · '+score(d.record?.score,d.record?.unit)):'Belum diunggah untuk tahun pembanding')],
   ['Keterangan perubahan dari Excel',E(x.change||'Tidak dicantumkan')],
   ['Kesimpulan aplikasi',E(d.d!==null?changeLabel(x,d.d):d.notes.join(' '))]
  ];
  modal('Jejak indikator '+x.code,'<p><strong>'+E(x.label)+'</strong></p>'+t(['Keterangan','Sumber'],rows));
 }
 function priorityForm(id,old=null){
  const rec=cur()?.indicators.find(x=>x.code===id);
  modal(old?'Telaah prioritas sekolah':'Tetapkan prioritas sekolah',form('prior-form',`<input name="code" type="hidden" value="${E(id)}"><p>${E(id+' '+(rec?.label||'Indikator dari Rapor sebelumnya'))}</p>${field('Alasan dipilih / kondisi yang perlu diperbaiki','note',old?.note,'text','required')}${area('Refleksi tim: dugaan atau akar masalah yang disepakati','reflection',old?.reflection)}${area('Rujukan bukti (baris Rapor, observasi, asesmen kelas, atau notulen)','evidence',old?.evidence)}${field('Tanggal refleksi','reviewed',old?.reviewed,'date')}${old&&cur()&&old.release!==cur().release?`<label class="inline"><input name="reconfirm" type="checkbox"> Hasil telaah berlaku untuk edisi ${cur().release} yang aktif</label>`:''}<p><small>Gunakan temuan yang tersedia. Tidak perlu mengumpulkan data murid baru jika sumber yang ada sudah cukup.</small></p>`));
 }
 function followHistory(a){
  const checks=a.checks||[];
  modal('Riwayat evaluasi',`<p><strong>${E(a.name)}</strong> · Target: ${E(a.target||'belum diisi')}</p><div class="actions">${btn('Tambah evaluasi berkala','check',a.id,'primary')}</div>`+
   t(['Tanggal / petugas','Hasil dan pembanding','Sumber bukti','Keputusan dan tindak lanjut','PIC / batas'],checks.map(o=>[E([o.date,o.by].join(' · ')),E(`${o.metric} · ${o.result} · ${o.judgment}`),E(o.source),E(o.follow),E([o.owner,o.due].filter(Boolean).join(' / '))])));
 }
 function checkForm(a){
  modal('Evaluasi berkala',form('check-form',`<input type="hidden" name="aid" value="${E(a.id)}"><p>${E(a.name)} · Target: ${E(a.target||'belum diisi')}</p><div class="fields">${field('Tanggal evaluasi','date','','date','required')}${field('Petugas / tim','by','','text','required')}${field('Ukuran hasil yang dinilai','metric',a.measure||'','text','required')}${field('Hasil terukur / nilai aktual','result','','text','required')}${select('Penilaian terhadap target','judgment',['Belum dapat dinilai','Belum tercapai','Tercapai','Melampaui'],'Belum dapat dinilai')}${field('Rujukan bukti','source','','text','required')}${field('Penanggung jawab tindak lanjut','owner')}${field('Batas tindak lanjut','due','','date')}</div>${area('Keputusan dan tindak lanjut','follow')}`));
 }
 function fundEditor(){
  const rows=fundRows();modal('Pagu per sumber dana',form('cap-form',`<p>Isi pagu untuk sumber yang digunakan. Boleh kosong jika belum diketahui. Pagu ini bukan persetujuan resmi.</p><div class="fields">${rows.map(([name,cap],i)=>field(name,'amt'+i,cap,'number','min="0" step="1"')).join('')}</div><h3>Tambah sumber</h3><div class="fields">${field('Nama sumber','sourceNew')}${field('Pagu sumber baru (Rp)','amtNew','','number','min="0" step="1"')}</div>`));
 }
 function readinessSnapshot(){
  const issues=outstanding();
  if(issues.length){toast(`Masih ada ${issues.length} hal yang harus ditinjau. Lihat daftar di atas.`,true);return;}
  if(!confirm('Catat penetapan sesuai dokumen sekolah yang sebenarnya dan simpan versi tetap?'))return;
  tx(()=>{const d=model();d.stage='Ditetapkan sekolah';pwrite().snapshots.unshift({id:uid(),date:new Date().toISOString(),doc:d});},'Versi penetapan tersimpan. Dokumen aktif tetap draf kerja.');
 }

 function reportSections(){return [['analysis','Analisis Rapor'],['benahi','Identifikasi, Refleksi, Benahi'],['rkjm','Rencana Kerja Jangka Menengah'],['rkt','Rencana Kerja Tahunan'],['rkas','Rancangan RKAS'],['monthly','Rekap Bulanan'],['monev','Monitoring, Evaluasi, dan Tindak Lanjut'],['review','Refleksi, Rapat, dan Penetapan'],['fund','Ringkasan per Sumber Dana'],['follow','Riwayat Evaluasi Berkala']];}
 function model(){
  const s=sch(), p=plan();
  const out={name:s.name,npsn:db.school,year:db.year,release:cur()?.release??'Belum tersedia',data:cur()?.data??'Belum dikonfirmasi',address:s.address,principal:s.principal,chair:s.chair,vision:s.vision,mission:s.mission,profile:Object.fromEntries(Object.entries(s).filter(([k])=>!['rapors','plans'].includes(k))),blocks:{}};
  out.blocks.profile=[['Identitas','Keterangan'],['Nama sekolah',s.name],['NPSN',db.school],...Object.entries(s).filter(([k,v])=>!['name','logo','rapors','plans'].includes(k)&&typeof v==='string'&&v).map(([k,v])=>[{address:'Alamat',principal:'Kepala sekolah',principalNip:'NIP kepala sekolah',supervisor:'Pengawas pembina',supervisorNip:'NIP pengawas',committee:'Ketua komite',treasurer:'Bendahara BOS',treasurerNip:'NIP bendahara',chair:'Ketua tim',goals:'Tujuan sekolah',vision:'Visi',mission:'Misi',district:'Kecamatan',region:'Kabupaten / Kota',province:'Provinsi',village:'Desa / Kelurahan',government:'Pemerintah daerah',department:'Dinas',departmentHead:'Kepala dinas',team:'Tim penyusun',approvalPlace:'Tempat pengesahan',approvalDate:'Tanggal pengesahan',verifyStart:'Verifikasi mulai',verifyEnd:'Verifikasi selesai',postal:'Kode pos',phone:'Telepon',email:'Email',website:'Website',nss:'NSS',accreditation:'Akreditasi',background:'Latar belakang',acknowledgments:'Ucapan terima kasih'}[k]||k,v])];
  out.blocks.dashboard=[['Indikator','Skor','Capaian','Perubahan'],...main().map(i=>[indicatorName(i.code),score(i.score,i.unit),i.rating,changeLabel(i,delta(i).d)])];
  out.blocks.analysis=[['Kode','Indikator','Capaian','Skor '+out.release,'Tahun lalu','Perubahan','Akar masalah prioritas / alasan'],...(cur()?.indicators||[]).map(r=>{const d=delta(r), pr=p.priority.find(x=>x.code===r.code);return [r.code,r.label,r.rating||'Tidak tersedia',r.score==null?'Tidak tersedia':f(r.score)+(r.unit==='%'?'%':''),score(d.old?.score,d.old?.unit),changeLabel(r,d.d),pr?[pr.note,...rootsFor(cur(),r.code).map(rec=>rootLabel(cur(),rec))].join(' • '):''];})];
  out.blocks.benahi=[['Indikator','Akar masalah','Program Benahi','Kegiatan Benahi','Tahun'],...p.activities.map(a=>[a.code,a.root,a.program||a.name,a.reason||a.name,activityYears(a).join(', ')||'Belum dijadwalkan'])];
  out.blocks.rkjm=[['Indikator','Program','Awal',...[0,1,2,3].map(i=>(db.year+i)+'/'+(db.year+i+1))],...(programs().length?programs().map(o=>[indicatorName(o.code),o.name,o.baseline,...o.targets]):p.activities.map(a=>[indicatorName(a.code),a.program||a.name,a.baseline,...[0,1,2,3].map(i=>activityYears(a).includes(db.year+i)?(a.milestones[i]||'Direncanakan'):'—')]))];
  out.blocks.rkt=[['No','Identifikasi','Akar masalah','Kegiatan Benahi','Kegiatan inspirasi','Penjelasan kegiatan','Biaya','Sasaran / target','PIC','Waktu','Sumber daya'],...rktActs().map((a,i)=>[i+1,indicatorName(a.code),a.root,a.program||a.name,a.inspiration||a.program,a.reason||a.name,a.fund,[a.audience,a.target,a.measure].filter(Boolean).join(' / '),a.person,a.schedule||a.month,a.resources||''])];
  out.blocks.rkas=[['Kegiatan Benahi','Kegiatan ARKAS','Uraian','Bulan','Jumlah / satuan','Harga satuan','Total','Sumber dana','Program / kode / rekening'],...p.budget.map(b=>[actBy(b.activity)?.name||b.sourceName,b.arkasActivity||'',b.description,b.month,[b.qty,b.unit].filter(x=>x!=null).join(' '),b.price??'Belum diisi',total(b)??'Belum dihitung',b.source,[b.snp,b.code,b.activityCode,b.accountCode,compName(b.component),b.smartEnvelope?'ALOKASI SIMULASI — perlu rincian':''].filter(Boolean).join(' / ')])];
  out.blocks.monthly=[['Bulan','Jumlah kegiatan RKT','Jumlah belanja','Total terhitung (Rp)','Belum dihitung'],...[...months,''].map(m=>{const b=p.budget.filter(x=>x.month===m);return [m||'Belum dijadwalkan',p.activities.filter(a=>a.month===m&&activeThisYear(a)).length,b.length,b.reduce((s,x)=>s+(total(x)??0),0),b.filter(x=>total(x)===null).length];})];
  out.blocks.monev=[['Kegiatan','PJ','Status','Tanggal','Realisasi','Realisasi Rp','Refleksi','Tindak lanjut','Batas','Bukti'],...rktActs().map(a=>[a.name,a.person,a.status,a.date,a.actual,a.spent??'Belum dicatat',a.evaluation,a.follow,a.deadline,a.evidence.map(x=>x.name).join('; ')])];
  const rev=reviewData();
  out.stage='Draf kerja';out.dataEdition=cur()?.release??'—';out.publication=cur()?.publication??'Belum dikonfirmasi';out.purpose=rev.purpose;
  out.blocks.review=[['Butir','Isi'],...p.priority.map(x=>['Prioritas '+x.code,[x.note,x.reflection,x.evidence,x.reviewed].filter(Boolean).join('\n')]),['Tanggal rapat',rev.date],['Perwakilan komite',rev.committee],['Peserta',rev.participants],['Kepala sekolah',rev.leader],['Rujukan dokumen',rev.reference],['Keputusan',rev.notes]];
  out.blocks.fund=[['Sumber dana','Pagu (Rp)','Belanja (Rp)','Sisa (Rp)','Belum dihitung'],...fundRows()];
  out.blocks.follow=[['Kegiatan','Tanggal','Petugas','Ukuran hasil','Hasil / penilaian','Bukti dan tindak lanjut','PIC / batas'],...p.activities.flatMap(a=>(a.checks||[]).map(o=>[a.name,o.date,o.by,o.metric,[o.result,o.judgment].join(' / '),[o.source,o.follow].filter(Boolean).join(' / '),[o.owner,o.due].filter(Boolean).join(' / ')]))];
  out.evidence=p.activities.flatMap(a=>a.evidence.filter(x=>safeFile(x)&&/^data:image\//.test(x.data)).map(x=>({...x,activity:a.name})));
  out.narratives=docNarratives(s,smartNarrative(s,cur(),p,db.year));
  out.summary=`Pagu: ${p.pagu==null?'belum diisi':money(p.pagu)}. Total sementara: ${money(sum())}. Belanja belum lengkap: ${p.budget.filter(b=>total(b)===null).length}.`;
  return out;
 }
 const docWidths={profile:[30,70],dashboard:[52,14,16,18],review:[24,76],fund:[30,18,18,18,16],follow:[20,11,12,15,13,15,14],analysis:[9,34,16,10,10,10,11],benahi:[9,24,29,27,11],rkjm:[9,42,9,10,10,10,10],rkt:[4,9,11,15,12,16,6,8,6,6,7],rkas:[20,16,10,8,8,10,9,10,9],monthly:[20,20,18,22,20],monev:[18,9,10,8,11,9,9,10,8,8]};
 function documentHtml(d,part){
  const q=d.profile||{}, narratives=d.narratives||null, list=(x)=>String(x||'').split(/\n/).map(x=>x.trim()).filter(Boolean);
  const lines=x=>list(x).length?'<ol>'+list(x).map(z=>'<li>'+E(z)+'</li>').join('')+'</ol>':'<p>Belum diisi</p>';
  const narrative=(k,fallback='',asList=false)=>{const v=narratives?.[k];const text=v?.text||fallback;return (v?.draft?'<p class="paper-draft">BELUM DIISI — DRAF REKOMENDASI</p>':'')+(asList?lines(text):String(text||'Belum diisi').split(/\n\s*\n/).map(x=>'<p class="narrative-text">'+E(x)+'</p>').join(''));};
  const date=E([q.approvalPlace,q.approvalDate].filter(Boolean).join(', ')||'Tempat dan tanggal pengesahan: belum diisi');
  const logo=q.logo&&/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(q.logo)?'<img class="paper-logo" src="'+E(q.logo)+'" alt="Logo sekolah">':'<div class="paper-emblem">PBD</div>';
  const paper=(cls,body)=>'<section class="paper '+cls+'">'+body+'</section>';
  const sign=(label,name,nip='')=>'<div>'+E(label)+'<div class="sign-space"></div><strong>'+E(name||'_____________________')+'</strong>'+(nip?'<br>NIP '+E(nip):'')+'</div>';
  let cover=part?'':paper('paper-cover','<div class="paper-frame"><h1>DOKUMEN<br>PERENCANAAN BERBASIS DATA</h1><h2>RKJM · RKT · RANCANGAN RKAS</h2><p>RAPOR PENDIDIKAN EDISI '+E(d.release)+'</p>'+logo+'<h2>'+E(d.name)+'</h2><p>NPSN '+E(d.npsn)+'<br>'+E([q.district,q.region,q.province].filter(Boolean).join(' · '))+'</p><p>TAHUN RENCANA '+E(d.year)+'</p><small>'+E(d.stage||'Draf kerja')+'</small></div>')+
   paper('paper-front','<h2>LEMBAR PENGESAHAN DAN VERIFIKASI</h2><p>Dokumen perencanaan '+E(d.name)+' tahun '+E(d.year)+' disusun untuk ditelaah dan ditetapkan oleh satuan pendidikan.</p><p>Periode verifikasi: '+E(q.verifyStart||'—')+' s.d. '+E(q.verifyEnd||'—')+'</p><p class="paper-date">'+date+'</p><div class="sign">'+sign('Ketua komite',q.committee)+sign('Kepala sekolah',d.principal,q.principalNip)+sign('Pengawas pembina',q.supervisor,q.supervisorNip)+sign('Ketua tim penyusun',d.chair)+'</div><p>Dokumen ini merupakan draf hingga pengesahan dilakukan.</p>')+
   paper('paper-front','<h2>KATA PENGANTAR</h2>'+narrative('foreword','Dokumen ini disusun sebagai pedoman perencanaan berbasis data '+d.name+'.')+'<p>Ucapan terima kasih kepada pihak yang mendukung penyusunan dokumen:</p>'+lines(q.acknowledgments)+'<p class="paper-date">'+date+'</p><div class="sign">'+sign('Kepala sekolah',d.principal,q.principalNip)+'</div>')+
   paper('paper-front','<h2>DAFTAR ISI</h2><ol><li>Profil satuan pendidikan</li><li>Pendahuluan, visi, misi, dan tujuan</li>'+reportSections().map(([k,n])=>'<li>'+E(n)+'</li>').join('')+'</ol>')+
   paper('paper-front','<h2>PROFIL SATUAN PENDIDIKAN</h2>'+t(['Identitas','Keterangan'],[['Nama',d.name],['NPSN',d.npsn],['NSS',q.nss],['Akreditasi',q.accreditation],['Alamat',[d.address,q.village,q.district,q.region,q.province,q.postal].filter(Boolean).join(', ')],['Kontak',[q.phone,q.email,q.website].filter(Boolean).join(' · ')],['Instansi',[q.government,q.department,q.departmentHead].filter(Boolean).join(' · ')],['Kepala sekolah',d.principal],['Pengawas pembina',q.supervisor],['Bendahara',q.treasurer]].map(row=>row.map(E)))+'<h3>Tim penyusun</h3>'+lines(q.team))+
   paper('paper-front','<h2>PENDAHULUAN</h2><h3>Latar belakang</h3>'+narrative('background',q.background)+'<h3>Rujukan dan ruang lingkup</h3><p>Rapor Pendidikan, hasil refleksi dan dokumen sekolah yang tersedia merupakan bahan penyusunan. Ketentuan pengelolaan satuan pendidikan, pembiayaan, dan pengadaan yang berlaku pada tahun rencana perlu diverifikasi sebelum pengesahan.</p><h3>Visi</h3>'+narrative('vision',d.vision)+'<h3>Misi</h3>'+narrative('mission',d.mission,true)+'<h3>Tujuan sekolah</h3>'+narrative('goals',q.goals||d.purpose,true));
  return cover+(part==='profile'?[['profile','Profil satuan pendidikan']]:part==='dashboard'?[['dashboard','Ringkasan indikator utama']]:reportSections()).filter(([k])=>!part||k===part).map(([k,n])=>{
   const rows=d.blocks[k]||[], cols=rows[0]?.length||1, widths=docWidths[k]?.length===cols?docWidths[k]:Array(cols).fill(100/cols);
   return paper('report-block '+(['rkt','rkas','monev'].includes(k)?'paper-wide':''),'<div class="paper-running">'+E(d.name)+' · '+E(d.year)+'</div><h2>'+E(n)+'</h2>'+(k==='rkas'?'<p>'+E(d.summary)+' Dokumen rancangan, bukan dokumen ARKAS resmi.</p>':'')+t(rows[0]||[],rows.slice(1).map(row=>row.map(E))).replace('<table>','<table><colgroup>'+widths.map(w=>'<col style="width:'+w+'%">').join('')+'</colgroup>'));
  }).join('')+((!part||part==='monev')&&d.evidence?.length?paper('report-block','<h2>Lampiran foto</h2><div class="photos">'+d.evidence.filter(safeFile).map(x=>'<figure><img src="'+E(x.data)+'" alt="'+E(x.name)+'"><figcaption>'+E(x.activity+' · '+x.name)+'</figcaption></figure>').join('')+'</div>'):'');
 }
 function reportNav(){
  const id=db.school; return id?`${id}-${db.year}`:'pbd';
 }
 function download(name,body,type){
  const url=URL.createObjectURL(new Blob([body],{type})), a=document.createElement('a'); a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 }
 function parseBook(bytes,filename){
  const w=XLSX.read(bytes,{type:'array',cellFormula:false,cellHTML:false,bookVBA:false});
  const sn=w.SheetNames.find(n=>/laporan rapor/i.test(n));
  if(!sn) throw Error('Lembar “LAPORAN RAPOR” tidak ditemukan: '+filename);
  const rows=name=>name?XLSX.utils.sheet_to_json(w.Sheets[name],{header:1,raw:false,defval:'',blankrows:true,range:'A1:O2000'}):[];
  const a=rows(sn), h=a.findIndex(r=>/^indikator$/i.test(safeTxt(r[1]))&&/skor rapor/i.test(r[3]));
  const release=Number(a[h]?.[3]?.match(/\b20\d\d\b/)?.[0]);
  if(h<0||!release)throw Error('Judul kolom “Skor Rapor [tahun]” tidak dikenali.');
  const idRows=[sn,...w.SheetNames.filter(n=>n!==sn&&/lembar kerja (rkt|rkjp)|profil/i.test(n))].flatMap(n=>rows(n).slice(0,25));
  const lookup=(labels,test=()=>true)=>{
   for(const row of idRows)for(let i=0;i<row.length;i++){
    const k=safeTxt(row[i]);const colon=k.indexOf(':');const label=(colon>=0?k.slice(0,colon):k).trim();
    if(!labels.test(label))continue;
    const options=[colon>=0?k.slice(colon+1).trim():'',...row.slice(i+1).map(safeTxt)];
    const match=options.find(x=>x&&test(x));if(match)return match.slice(0,200);
   }return '';
  };
  const title=safeTxt(a[0]?.[0]), caption=title.match(/^LAPORAN RAPOR PENDIDIKAN\s+(.+)/i)?.[1]?.replace(/\s+TAHUN\s+20\d\d\s*$/i,'')||'';
  const name=lookup(/^(?:nama sekolah|nama satuan pendidikan|nama satdik)$/i,x=>x!==':')||caption;
  const tagged=filename.match(/\bNPSN[ _-]*([0-9]{8})(?![0-9])/i)?.[1]||'';
  const patterned=filename.match(/^RAPOR[-_ ].*?[-_ ]([0-9]{8})[-_ ](?:DATA|TAHUN)[-_ ]20[0-9]{2}/i)?.[1]||'';
  const npsnFiles=tagged||patterned;
  const npsnCell=lookup(/^NPSN$/i,x=>/^[0-9]{8}$/.test(x));
  if(npsnCell&&npsnFiles&&npsnCell!==npsnFiles)throw Error('NPSN pada lembar kerja berbeda dari nama berkas.');
  const profile={address:lookup(/^alamat(?: sekolah| satuan pendidikan)?$/i,x=>x!==':'),principal:lookup(/^nama kepala sekolah$/i,x=>x!==':'),district:lookup(/^kecamatan$/i,x=>x!==':'),region:lookup(/^kabupaten(?:\/kota)?$/i,x=>x!==':')};
  let parent='', detail=0;
  const indicators=a.slice(h+1).flatMap((r,i)=>{
   const code=safeTxt(r[0]).replace(/\.$/,''), label=safeTxt(r[1]).split('\n')[0];
   if(!label || !/^[A-Z]\.\d+(?:\.\d+)*$/i.test(code)&&(!parent||!/^Proporsi|^Persentase/i.test(label)||(!r[2]&&!r[3])))return [];
   const coded=/^[A-Z]\.\d+(?:\.\d+)*$/i.test(code);
   if(coded){parent=code.toUpperCase();detail=0;}
   const v=safeTxt(r[3]), old=safeTxt(r[6]), change=safeTxt(r[5]), source=safeTxt(r[9]);
   return [{code:coded?parent:`${parent}.R${++detail}`,label,rating:safeTxt(r[2]),score:asNumber(v),unit:v.includes('%')?'%':'skor',oldScore:asNumber(old),oldUnit:old.includes('%')?'%':'skor',change,source,line:i+h+2,detail:!coded}];
  });
  if(!indicators.some(x=>x.code==='A.1')||indicators.length<3)throw Error('Indikator Rapor tidak terbaca. Tidak ada data yang disimpan.');
  const data=Number(indicators.find(x=>x.code==='A.1')?.source.match(/Asesmen Nasional\s+(20\d\d)/i)?.[1])||null;
  const oldRelease=Number(safeTxt(a[h][6]).match(/\b20\d\d\b/)?.[0])||null;
  const recs=new Map();
  for(const n of w.SheetNames.filter(x=>/rekom.*(keseluruhan|prioritas)/i.test(x))){
   let lastCode='';
   for(const [i,row] of rows(n).entries()){
    if(i<7)continue;
    const match=safeTxt(row[1]).match(/^([A-Z]\.\d+(?:\.\d+)*)\b/i);
    if(match)lastCode=match[1].toUpperCase();
    const root=safeTxt(row[5])||safeTxt(row[4]), title=safeTxt(row[6]), reason=safeTxt(row[7]);
    if(!lastCode||!title||!root)continue;
    const k=[lastCode,root,title].join('|'), prior=/prioritas/i.test(n);
    if(recs.has(k)){if(prior)Object.assign(recs.get(k),{prior,priorityLine:i+1});continue;}
    recs.set(k,{id:`${release}-${recs.size+1}`,code:lastCode,root,title,reason,prior,priorityLine:prior?i+1:null,rating:safeTxt(row[2]).split(' (')[0],score:asNumber(row[3]),unit:safeTxt(row[3]).includes('%')?'%':'skor',mapping:safeTxt(row[9]),line:i+1,sheet:n});
   }
  }
  const updated=a.slice(0,7).flat().map(safeTxt).find(t=>/laporan diperbarui/i.test(t))?.replace(/laporan diperbarui\s*/i,'')||'';
  return {name,profile,updated,publication:null,npsn:npsnCell||npsnFiles,identity:npsnCell?'Lembar kerja':npsnFiles?'Nama berkas':'Konfirmasi pengguna',release,data,oldRelease,filename,indicators,recs:[...recs.values()]};
 }
 function renderImport(list){
  const node=$('#preview'); if(!node)return;
  if(!list.length){node.innerHTML='';return;}
  node.innerHTML=form('import-form',list.map((item,i)=>`<div class="import-item"><strong>${E(item.filename)}</strong><p>${E(item.name||'Nama belum ditemukan')} · Rapor ${item.release} · ${item.indicators.length} baris indikator · ${item.recs.filter(r=>r.prior).length} rekomendasi prioritas</p>
    <div class="fields">${!item.name?field('Nama sekolah (tidak tercantum di Excel)','schoolname'+i,'','text','required maxlength="160"'): ''}${field('NPSN sumber ('+item.identity+')','n'+i,item.npsn,'text','required maxlength="8" pattern="[0-9]{8}"'+(item.npsn?' readonly':''))}${field('Tahun AN literasi dari sumber','y'+i,item.data,'number','min="2000" max="2100"'+(item.data?' readonly':''))}${field('Tahun terbit (opsional, hanya jika diketahui)','pub'+i,item.publication,'number','min="2000" max="2100"')}</div>
    ${sch()&&item.name&&!sameName(sch().name,item.name)?`<label class="inline"><input name="nameok${i}" type="checkbox"> Sudah cek: selisih penulisan nama, satu sekolah yang sama.</label>`:''}
    ${sch()?.rapors[item.release]?`<label class="inline"><input name="replace${i}" type="checkbox"> Ganti Rapor ${item.release} yang sudah ada (rencana tidak ditimpa)</label>`:''}
    <h3>Pratinjau prioritas · Rapor ${item.release}</h3>${priorPreview(item)}</div>`).join(''),'Simpan Rapor');
 }
 function sameName(a,b){return a.toLowerCase().replace(/\bsd\s*n\b/g,'sdn').replace(/[^a-z0-9]/g,'');}
 function recKey(r){return [r.code,r.root,r.title].join('|');}
 function fromRec(r,rapor=cur()){
  const name=(r.reason||r.title).replace(/^\s*1[.)]\s*/,'').split(/\n|(?<=\.)\s/)[0].trim().slice(0,160)||r.title;
  const a=newActivity(r.code,rootLabel(rapor,r),name,r.reason||r.title);
  const x=rapor.indicators.find(i=>i.code===r.code);
  a.autoDraft=true;a.origin=r.id;a.originKey=recKey(r);a.program=r.title;a.inspiration=r.title;a.mapping=r.mapping;a.baseline=x?.score==null?'':score(x.score,x.unit);a.month='';a.years=[db.year];
  return a;
 }
 function addActivities(p,r,recs){
  const adds=recs.filter(x=>!p.activities.some(a=>a.origin===x.id||a.originKey===recKey(x))&&!(p.skippedActivities||[]).includes(recKey(x)));
  p.activities.push(...adds.map(x=>fromRec(x,r)));return adds.length;
 }
 function seedPlan(p,r){
  if(!r)return;
  const canAdvance=Boolean(p.seededFromRapor&&r.release>p.seededFromRapor&&p.edition===p.seededFromRapor&&!p.manualEdition&&
    p.priority.length&&p.priority.every(x=>x.auto)&&p.activities.every(a=>a.autoDraft&&a.status===states[0]&&!a.date&&!a.evaluation&&!a.follow&&!a.actual&&a.spent==null&&!a.evidence.length&&!a.checks.length)&&
    !p.skippedActivities?.length&&!p.removedPriority&&!p.budget.length&&!p.snapshots.length&&!p.review&&p.pagu==null);
  if(!canAdvance&&(p.seededFromRapor||p.edition||p.priority.length||p.activities.length))return;
  const groups=priorityRows(r);
  if(!groups.length)return;
  if(canAdvance){p.priority=[];p.activities=[];}
  p.edition=r.release;p.seededFromRapor=r.release;
  for(const [code,recs] of groups){
   p.priority.push({code,note:'Usulan dari rekomendasi prioritas Rapor '+r.release,reflection:[...new Set(recs.map(x=>rootLabel(r,x)))].join(' • '),evidence:'Rapor Pendidikan '+r.release+' · Rekomendasi Prioritas',reviewed:'',release:r.release,auto:true});
   addActivities(p,r,recs);
  }
 }
 function ensureBudget(p,a,manual=false){
  if(a.fund!=='Berbiaya'||!activeThisYear(a)||p.budget.some(b=>b.activity===a.id)||(!manual&&(p.skippedBudget||[]).includes(a.id)))return false;
  p.budget.push({id:uid(),activity:a.id,sourceName:a.name,sourceMonth:a.month,description:a.name,arkasActivity:a.mapping||'',month:a.month,qty:null,unit:'',price:null,source:'',code:''});
  return true;
 }
 function prepareAnnualPlan(rapor=cur()){
  const school=sch();
  if(!school||(!rapor&&!Object.keys(school.plans).length))return;
  const p=pwrite();
  seedPlan(p,rapor);
  const annualEntries=Object.entries(school.plans)
    .filter(([y])=>Number(y)<db.year).sort((a,b)=>Number(b[0])-Number(a[0]));
  for(const [sourceYear,previous] of annualEntries){
   for(const src of previous.activities){
    if(src.carryFrom||!activeThisYear(src)||(p.skippedAnnual||[]).includes(src.id))continue;
    if((p.skippedActivities||[]).includes(src.originKey||src.origin)||p.activities.some(a=>a.id===src.id))continue;
    const same=src.originKey||src.origin;
    const idx=same?p.activities.findIndex(a=>(a.originKey||a.origin)===same):-1;
    const local=idx<0?null:p.activities[idx];
    const untouched=local?.autoDraft&&!local.carryFrom&&local.status===states[0]&&local.spent==null&&!local.date&&!local.evaluation&&!local.follow&&!local.actual&&!local.deadline&&!local.evidence?.length&&!local.checks?.length&&!p.budget.some(b=>b.activity===local.id);
    if(local&&!untouched)continue;
    const a=newActivity(src.code,src.root,src.name,src.reason);
    for(const k of ['id','origin','originKey','program','mapping','person','target','measure','baseline','month','fund','start','finish','audience','schedule','resources','inspiration'])if(src[k]!=null)a[k]=src[k];
    a.years=activityYears(src);
    a.milestones=[0,1,2,3].map(i=>src.milestones?.[db.year+i-Number(sourceYear)]||'');
    a.autoDraft=false;
    a.carryFrom=Number(sourceYear);
    if(idx<0)p.activities.push(a);else p.activities[idx]=a;
    ensureBudget(p,a);
   }
  }
 }
 function xml(x){return E(String(x??'').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,''));}
 function word(d,part,target){
  const enc=new TextEncoder();
  const crc=a=>{let crc=~0;for(const v of a){crc^=v;for(let k=0;k<8;k++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (~crc)>>>0;};
  const struct=(len,fields)=>{const a=new Uint8Array(len),v=new DataView(a.buffer);for(const [p,x,n] of fields)n===4?v.setUint32(p,x,true):v.setUint16(p,x,true);return a;};
  const zip=files=>{
   let chunks=[], dirs=[], offset=0, size=0; const entries=Object.entries(files);
   for(const [name,body] of entries){
    let n=enc.encode(name), b=typeof body==='string'?enc.encode(body):body, c=crc(b);
    let l=struct(30,[[0,0x04034b50,4],[4,20],[14,c,4],[18,b.length,4],[22,b.length,4],[26,n.length]]);
    let z=struct(46,[[0,0x02014b50,4],[4,20],[6,20],[16,c,4],[20,b.length,4],[24,b.length,4],[28,n.length],[42,offset,4]]);
    chunks.push(l,n,b);dirs.push(z,n);offset+=l.length+n.length+b.length;size+=z.length+n.length;
   }
   return new Blob([...chunks,...dirs,struct(22,[[0,0x06054b50,4],[8,entries.length],[10,entries.length],[12,size,4],[16,offset,4]])]);
  };
  const para=(x,bold=false,sz=21,center=false)=>`<w:p><w:pPr>${center?'<w:jc w:val="center"/>':''}<w:spacing w:after="105"/>${bold?'<w:keepNext/>':''}</w:pPr><w:r><w:rPr>${bold?'<w:b/>':''}<w:sz w:val="${sz}"/></w:rPr>${String(x??'').split('\n').map((s,i)=>(i?'<w:br/>':'')+`<w:t xml:space="preserve">${xml(s)}</w:t>`).join('')}</w:r></w:p>`;
  const pagebreak='<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
  const table=(rows,widths)=>`<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>${['top','left','bottom','right','insideH','insideV'].map(k=>`<w:${k} w:val="single" w:sz="4" w:color="A7BDB5"/>`).join('')}</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${widths.map(x=>`<w:gridCol w:w="${Math.floor(x*102)}"/>`).join('')}</w:tblGrid>${rows.map((r,i)=>`<w:tr>${i===0?'<w:trPr><w:tblHeader/></w:trPr>':''}${r.map(v=>`<w:tc>${i===0?'<w:tcPr><w:shd w:fill="E5F1EB"/></w:tcPr>':''}${para(v,i===0,18)}</w:tc>`).join('')}</w:tr>`).join('')}</w:tbl>`;
  let paragraphs=para('DOKUMEN PERENCANAAN BERBASIS DATA',true,34,true)+para(d.name,true,28,true)+para(`NPSN ${d.npsn} · Tahun rencana ${d.year} · Edisi Rapor ${d.release} (tahun AN literasi ${d.data}) · ${d.stage||'Draf arsip lama'}`,false,21,true);
  const narr=(k,fallback='')=>{const x=d.narratives?.[k];return (x?.draft?para('BELUM DIISI — DRAF REKOMENDASI',true,18):'')+para(x?.text||fallback||'Belum diisi');};
  if(!part)paragraphs+= pagebreak+para('Lembar Pengesahan',true,28)+para(d.address)+para('Ketua tim / penyusun: '+(d.chair||'________________'))+para('Kepala sekolah: '+(d.principal||'________________'))+pagebreak+para('Kata Pengantar',true,28)+narr('foreword')+pagebreak+para('Pendahuluan',true,28)+narr('background',d.profile?.background)+para('Profil sekolah: '+[d.profile?.nss,d.profile?.accreditation,d.profile?.district,d.profile?.region,d.profile?.province].filter(Boolean).join(' · '))+para('Pengawas: '+(d.profile?.supervisor||'—'))+para('Tim penyusun: '+(d.profile?.team||'—'))+para('Tujuan sekolah',true,24)+narr('goals',d.profile?.goals||d.purpose)+para('Visi',true,24)+narr('vision',d.vision)+para('Misi',true,24)+narr('mission',d.mission);
  for(const [k,n] of (part==='profile'||part==='dashboard'?[[part,part==='profile'?'Profil sekolah':'Dashboard']]:reportSections()))if(!part||part===k)paragraphs+=para(n,true,28)+(k==='rkas'?para(d.summary+' Dokumen ini berupa rancangan.'): '')+table(d.blocks[k]||[['Bagian'],['Belum tercatat pada versi ini']],docWidths[k].length===d.blocks[k]?.[0]?.length?docWidths[k]:(d.blocks[k]?.[0]||['Bagian']).map(()=>100/(d.blocks[k]?.[0]?.length||1)))+para('');
  const files={
   '[Content_Types].xml':'<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
   '_rels/.rels':'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
   'word/document.xml':'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+paragraphs+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="950" w:right="850" w:bottom="950" w:left="850"/></w:sectPr></w:body></w:document>'
  };
  return archiveDownload(target+'.docx',zip(files),'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
 }
 function excel(d,part,target){
   const w=XLSX.utils.book_new();
   const intro=XLSX.utils.aoa_to_sheet([['Dokumen PBD',d.name],['NPSN',d.npsn],['Tahun rencana',d.year],['Edisi Rapor dalam Excel',d.release],['Tahun AN literasi',d.data],['Tahun terbit terkonfirmasi',d.publication||'Belum dikonfirmasi'],['Status dokumen',d.stage||'Draf arsip lama'],['Anggaran',d.summary]]);
   intro['!cols']=[{wch:25},{wch:70}];XLSX.utils.book_append_sheet(w,intro,'Profil');
   if(!part&&d.narratives){const n=XLSX.utils.aoa_to_sheet([['Bagian','Status','Isi'],...Object.entries(d.narratives).map(([k,v])=>[({foreword:'Kata pengantar',background:'Pendahuluan',vision:'Visi',mission:'Misi',goals:'Tujuan'})[k]||k,v.draft?'BELUM DIISI — DRAF REKOMENDASI':'Isian sekolah',v.text])]);n['!cols']=[{wch:22},{wch:35},{wch:100}];XLSX.utils.book_append_sheet(w,n,'Narasi Dokumen');}
   const names={profile:'Identitas Sekolah',dashboard:'Dashboard',analysis:'Analisis Rapor',benahi:'Benahi',rkjm:'RKJM',rkt:'RKT',rkas:'Rancangan RKAS',monthly:'Rekap Bulanan',monev:'Monev dan RTL',review:'Rapat dan Penetapan',fund:'Per Sumber Dana',follow:'Evaluasi Berkala'};
   for(const [k] of (part==='profile'||part==='dashboard'?[[part]]:reportSections()))if(!part||part===k){const data=d.blocks[k];if(!data)continue;const sheet=XLSX.utils.aoa_to_sheet(data);sheet['!cols']=data[0].map((name,i)=>({wch:i===0?17:Math.max(16,Math.min(47,String(name).length+10))}));XLSX.utils.book_append_sheet(w,sheet,names[k]);}
   return archiveDownload(target+'.xlsx',XLSX.write(w,{bookType:'xlsx',type:'array'}),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
 }
 function action(ev){
  const b=ev.target.closest('[data-act]'); if(!b||busy)return;
  const a=b.dataset.act,id=b.dataset.id;
  if(a==='new-session'){
   if(!confirm('Mulai baru akan mengosongkan data di tab ini. Pastikan hasil atau cadangan yang dibutuhkan sudah diunduh. Lanjutkan?'))return;
   try{for(const k of Object.keys(sessionStorage))if(k===key||k.startsWith('pbd-trial.draft:'))sessionStorage.removeItem(k);}catch{}
   if(persistent){try{localStorage.removeItem(deviceKey);}catch(e){return toast(e.message,true);}persistent=false;}scratch.clear();db=blank();pending=null;selectedReport='';return nav('home');
  }
  if(a==='persist'){
   if(persistent){if(!confirm('Nonaktifkan dan hapus salinan data perangkat? Data sesi saat ini tetap ada.'))return;try{draftStore.setItem(key,JSON.stringify(db));localStorage.removeItem(deviceKey);persistent=false;paint();}catch(e){toast(e.message,true);}return;}
   if(!confirm('Simpan data sekolah di browser perangkat ini hingga dihapus? Jangan gunakan pada komputer umum.'))return;
   try{localStorage.setItem(deviceKey,JSON.stringify(db));persistent=true;paint();toast('Penyimpanan perangkat aktif.');}catch(e){toast('Penyimpanan perangkat tidak tersedia.',true);}return;
  }
  if(a==='smart-open')return smartOpen();
  if(a==='smart-import')return smartImport();
  if(a==='smart-config')return smartConfig();
  if(a==='smart-lock')return tx(()=>{const b=pwrite().budget.find(x=>x.id===id);if(b)b.smartLocked=!b.smartLocked;});
  if(a==='smart-template'){
   if(typeof XLSX==='undefined')return toast('Pustaka Excel belum tersedia. Muat ulang halaman.',true);
   const w=XLSX.utils.book_new();XLSX.utils.book_append_sheet(w,XLSX.utils.aoa_to_sheet([['Kegiatan','Volume','Satuan','Harga Satuan','Bulan','Biaya','Sumber Dana','Kegiatan ARKAS','Kode Program','Program SNP','Kode Kegiatan','Kode Rekening','Uraian barang/jasa'],['Pembiasaan membaca','','','','Januari','Tanpa biaya','','','','','','',''],['Pemeliharaan toilet',1,'paket','','Juni','Berbiaya','BOS Reguler','','','','','','Perawatan sesuai kondisi']]),'Daftar kegiatan');return archiveDownload('Contoh-Daftar-Kegiatan-PBD.xlsx',XLSX.write(w,{bookType:'xlsx',type:'array'}),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  }
  if(a==='use-narrative'){
   const f=$('#school-form'),k=id;if(!f||!['foreword','background','vision','mission','goals'].includes(k))return;
   const input=f.elements.namedItem(k);if(!input||input.value.trim())return toast('Isian sudah ada; tidak ditimpa.');
   input.value=smartNarrative({...sch(),...Object.fromEntries(['name','district','region','village','religiousTone'].map(n=>[n,f.elements.namedItem(n)?.value||'']))})[k];input.focus();toast('Draf disalin ke kolom. Sunting lalu klik Simpan profil sekolah.');return;
  }
  if(a==='target-sim')return modal('Simulasi target RKJM',form('target-sim-form',field('Kenaikan draf per tahun (poin, skala 0–100)','step','3','number','min="0" max="100" step="0.1" required')+'<p>Hanya mengisi target yang masih kosong pada program dengan skor awal numerik 0–100. Target wajib ditelaah sekolah.</p>','Isi target draf'));
  if(a==='seed-program')return tx(programSeed,'Draf program baru dibuat; isi target bersama tim.');
  if(a==='program')return editProgram(id?programs().find(o=>o.id===id):{id:uid(),code:'',name:'',baseline:'',targets:['','','','']});
  if(a==='delete-program'){if(confirm('Hapus program RKJM ini? Kegiatan Benahi / RKT tetap ada.'))return tx(()=>{pwrite().programs=programs().filter(o=>o.id!==id);});return;}
  if(a==='go')return nav(id);
  if(a==='menu')return document.body.classList.toggle('nav-open');
  if(a==='close')return close();
  if(a==='discard'){
   const form=$('#dialog-body form'), k=draftKey(form);
   if(k&&confirm('Buang isian sementara? Data yang sudah disimpan tidak berubah.')){try{draftStore.removeItem(k);}catch{}close();toast('Isian sementara dibuang.');}return;
  }
  if(a==='tab'){tab=id;return paint();}
  if(a==='trace')return inspectIndicator(id);
  if(a==='history')return followHistory(actBy(id));
  if(a==='check')return checkForm(actBy(id));
  if(a==='cap')return fundEditor();
  if(a==='approve')return readinessSnapshot();
  if(a==='edit-prior')return priorityForm(id,plan().priority.find(x=>x.code===id));
  if(a==='prior'){
   if(plan().priority.some(x=>x.code===id)){
    if(!confirm('Lepas prioritas ini? Kegiatan yang sudah dibuat tidak ikut dihapus.'))return;
    return tx(()=>{const p=pwrite();p.removedPriority=true;p.priority=p.priority.filter(x=>x.code!==id);},'Prioritas dilepas. Kegiatan yang sudah dibuat tetap ada.');
   }
   return priorityForm(id);
  }
  if(a==='rec'){const r=cur().recs.find(x=>x.id===id); if(!r)return; const old=plan().activities.find(x=>x.origin===r.id||x.originKey===recKey(r));return editActivity(old||fromRec(r));}
  if(a==='edit')return editActivity(id?actBy(id):newActivity());
  if(a==='log')return editLog(actBy(id));
  if(a==='delete-act'){
   if(!confirm('Hapus kegiatan dan catatan pelaksanaannya? Baris belanja terkait tetap ada untuk ditinjau.'))return;
   return tx(()=>{const p=pwrite(), item=actBy(id);if(item?.originKey)(p.skippedActivities??=[]).push(item.originKey);if(item)(p.skippedAnnual??=[]).push(item.id);p.activities=p.activities.filter(x=>x.id!==id);});
  }
  if(a==='from-prior'){
   if(!cur()||!plan().priority.length) return toast('Pilih prioritas sekolah di Hasil Analisis terlebih dahulu.',true);
   const r=cur(), pick=plan().priority.flatMap(o=>rootsFor(r,o.code));
   return tx(()=>addActivities(pwrite(),r,pick),'Rekomendasi baru ditambahkan tanpa mengubah draf yang sudah ada.');
  }
  if(a==='from-rkt'){
   return tx(()=>{const p=pwrite();rktActs().forEach(a=>ensureBudget(p,a,true));},'Draf belanja diperbarui. Isi volume, harga, dan sumber dana.');
  }
  if(a==='budget'&&id&&plan().budget.find(b=>b.id===id)?.smartLocked)return toast('Buka kunci baris terlebih dahulu.',true);
  if(a==='budget')return editBudget(id?plan().budget.find(x=>x.id===id):{id:uid(),activity:'',description:'',month:months[0],qty:null,unit:'',price:null,source:'',code:''});
  if(a==='delete-budget'){if(plan().budget.find(b=>b.id===id)?.smartLocked)return toast('Buka kunci baris terlebih dahulu.',true);if(confirm('Hapus baris belanja ini?'))return tx(()=>{const p=pwrite(), b=p.budget.find(x=>x.id===id);p.budget=p.budget.filter(x=>x.id!==id);if(b?.activity)(p.skippedBudget??=[]).push(b.activity);});return;}
  if(a==='pagu')return modal('Pagu anggaran',form('pagu-form',field('Pagu (Rp)','pagu',plan().pagu,'number','min="0" step="1"')));
  if(a==='backup')return runVisual('Menyiapkan cadangan','Mengemas data sekolah dan lampiran…',async()=>download('Cadangan-PBD-'+reportNav()+'.json',JSON.stringify(db),'application/json'));
  if(a==='restore')return modal('Pulihkan cadangan',`<p>Pemulihan akan mengganti isi PBD Mandiri di browser ini. Unduh cadangan kondisi sekarang jika masih diperlukan.</p>`+form('restore-form','<label>Cadangan JSON<input type="file" name="file" accept=".json" required></label><label class="inline"><input name="okay" type="checkbox" required> Ganti data lokal dengan isi berkas ini</label>','Pulihkan'));
  if(a==='snapshot')return tx(()=>pwrite().snapshots.unshift({id:uid(),date:new Date().toISOString(),doc:model()}),'Versi dokumen disimpan. Revisi berikutnya tidak mengubah versi ini.');
  if(['print','word','excel'].includes(a)){
   const explicit=id.startsWith('part:')?id.slice(5):'', analysisOnly=id==='current-analysis', archive=id&&!analysisOnly&&!explicit, doc=archive?plan().snapshots.find(x=>x.id===id)?.doc:model(), v=explicit|| (analysisOnly?'analysis':archive?'all':$('#part')?.value||'all'), part=v==='all'?null:v;
   if(!doc)return;
   const target='PBD-'+doc.npsn+'-'+doc.year+(part?'-'+part:'')+(archive?'-arsip':'');
   const titles={word:'Menyusun dokumen Word',excel:'Menyusun lembar Excel',print:'Menyiapkan halaman cetak'};
   return runVisual(titles[a],'Menata bagian laporan…',async()=>{
    if(a==='word')return word(doc,part,target);
    if(a==='excel')return excel(doc,part,target);
    $('#print').innerHTML=documentHtml(doc,part);return true;
   }).then(v=>{if(v===true&&a==='print')window.print();});
  }
 }
 async function submit(ev){
  const el=ev.target, formId=el.getAttribute('id');if(!formId)return;ev.preventDefault();if(busy)return;
  let running=false;try{
   const d=getInputs(el), id=formId, drafting=draftKey(el);
   const titles={'import-form':'Menyimpan Rapor','restore-form':'Memulihkan cadangan','log-form':'Menyimpan bukti'};
   if(titles[id]){running=true;await busyStart(titles[id],'Memeriksa data di perangkat…');}
   let ok;
   if(id==='feedback-form'){
    const notice=$('#feedback-status'), button=el.querySelector('button[type=submit],button.primary');
    if(button?.disabled)return;
    if(button)button.disabled=true;
    notice.textContent='Mengirim masukan…';
    try{
     const response=await fetch('/api/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ease:d.ease,section:d.section,message:d.message}),cache:'no-store'});
     const result=await response.json().catch(()=>({}));if(!response.ok||!result.ok)throw Error(result.error||'Masukan belum terkirim. Coba lagi.');
     el.reset();notice.textContent='Masukan sudah diterima. Terima kasih sudah mencoba.';
    }catch(e){notice.textContent=e.message;}finally{if(button)button.disabled=false;}
    return;
   }
   if(id==='smart-config-form'){
    const c={bos:val(d.bos),status:d.status,referenceYear:Number(d.referenceYear),reference:String(d.reference).trim()};for(const k of ['bookMin','maintMax','honorPublic','honorPrivate','maintenanceTarget'])c[k]=Number(d[k]);
    if(c.bos!==null&&(!Number.isSafeInteger(c.bos)||c.bos<0||c.bos>1e12)||!c.reference||!Number.isInteger(c.referenceYear)||c.referenceYear<2000||c.referenceYear>2100||!['','negeri','swasta'].includes(c.status)||['bookMin','maintMax','honorPublic','honorPrivate','maintenanceTarget'].some(k=>!Number.isFinite(c[k])||c[k]<0||c[k]>100)||c.maintenanceTarget>c.maintMax)throw Error('Periksa pagu, tahun, persentase dan target pemeliharaan (tidak boleh melebihi batas).');
    ok=tx(()=>{const p=pwrite();p.smartSettings=c;if(c.bos!==null&&p.pagu===null)p.pagu=c.bos;});
   }
   if(id==='smart-gen-form'){smartPreview(smartCandidates(d.mode,!!d.envelope));return;}
   if(id==='smart-import-form'){
    let items=String(d.list||'').split(/\n/).map(x=>x.trim()).filter(Boolean).slice(0,180).map(x=>smartCandidate(x.slice(0,400)));
    if(d.file?.size){if(d.file.size>2000000||! /\.(xlsx|csv)$/i.test(d.file.name))throw Error('Gunakan XLSX atau CSV maksimal 2 MB.');if(typeof XLSX==='undefined')throw Error('Pustaka Excel belum tersedia. Muat ulang halaman.');const w=XLSX.read(await d.file.arrayBuffer(),{type:'array',cellFormula:false,cellHTML:false,bookVBA:false});let parsed=null;for(const n of w.SheetNames.slice(0,10)){try{parsed=smartParseRows(XLSX.utils.sheet_to_json(w.Sheets[n],{header:1,raw:false,defval:'',blankrows:false}));break;}catch{}}if(!parsed)throw Error('Header Kegiatan tidak ditemukan. Gunakan contoh Excel.');items.push(...parsed);}
    const seen=new Set();smartPreview(items.filter(x=>{const k=norm(x.name);if(!k||seen.has(k))return false;seen.add(k);return true;}).slice(0,180));return;
   }
   if(id==='smart-apply-form'){
    if(!smartDraft||smartDraft.school!==db.school||smartDraft.year!==db.year)throw Error('Pratinjau sudah tidak sesuai ruang kerja. Buat usulan ulang.');
    const list=smartDraft.items.flatMap((x,i)=>{
     if(!d['pick'+i])return [];const qty=val(d['qty'+i]),price=val(d['price'+i]);if([qty,price].some(v=>v!==null&&(!Number.isFinite(v)||v<0||v>1e12))||qty!=null&&price!=null&&!Number.isSafeInteger(Math.round(qty*price)))throw Error('Periksa harga dan volume '+x.name);
     return [{...x,root:d['indicator'+i]===x.code?x.root||'':'',code:d['indicator'+i],component:d['component'+i],fund:d['fund'+i],month:d['month'+i],qty,price,unit:d['unit'+i],source:d['source'+i],description:d['description'+i],arkasActivity:d['arkas'+i],codeProgram:d['program'+i],snp:d['snp'+i],activityCode:d['activityCode'+i],accountCode:d['accountCode'+i]}];
    });if(!list.length)throw Error('Centang minimal satu usulan.');
    let result;ok=tx(()=>{result=smartApply(pwrite(),list);});if(ok){smartDraft=null;toast((result.added)+' kegiatan baru/diperbarui, '+result.spent+' baris RKAS, '+result.skipped+' duplikat atau isian lama dilewati.');}
   }
   if(id==='school-form'){
    if(!/^\d{8}$/.test(d.npsn)||!d.name.trim()||db.school&&db.school!==d.npsn)throw Error('Periksa nama dan NPSN sekolah.');
    if(d.verifyStart&&d.verifyEnd&&d.verifyEnd<d.verifyStart)throw Error('Tanggal akhir verifikasi tidak boleh mendahului awal.');
    let logo=sch()?.logo||'';
    if(d.removeLogo)logo='';
    if(d.logo?.size){if(d.logo.size>307200||!['image/png','image/jpeg','image/webp'].includes(d.logo.type))throw Error('Logo harus PNG/JPG/WEBP maksimal 300 KB.');logo=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(d.logo);});if(!safeFile({data:logo}))throw Error('Logo tidak valid.');}
    ok=tx(()=>{const {npsn,logo:ignore,removeLogo,...rest}=d;db.school=npsn;db.schools[npsn]??=schoolForm();Object.assign(sch(),rest,{logo});selectedReport='';});
   }
   if(id==='target-sim-form'){const step=Number(d.step);if(!Number.isFinite(step)||step<0||step>100)throw Error('Kenaikan harus antara 0 dan 100.');ok=tx(()=>{for(const o of programs()){const v=asNumber(o.baseline);if(v==null||v<0||v>100)continue;o.targets=o.targets.map((x,i)=>x!==''&&x!=null?x:String(Math.round(Math.min(100,v+step*(i+1))*100)/100));}},'Target draf diisi; target yang sudah ditetapkan tidak diubah.');}
   if(id==='program-form'){
    if(!d.name.trim())throw Error('Isi nama program.');
    ok=tx(()=>{const p=pwrite();p.programs??=[];const o={id:d.id,code:d.code,name:d.name,baseline:d.baseline,targets:[d.t0,d.t1,d.t2,d.t3]};const prev=p.programs.find(x=>x.id===d.id);if(prev)Object.assign(prev,o);else p.programs.push(o);});
   }
   if(id==='import-form'){
    if(!pending?.length)throw Error('Pilih berkas Rapor terlebih dahulu.');
    const seen=new Set();let active=db.school, activeName=sch()?.name||'';
    const items=pending.map((r,i)=>{
     const n=d['n'+i], y=val(d['y'+i]), name=r.name||String(d['schoolname'+i]||'').trim();
     if(!/^[0-9]{8}$/.test(n)||!name)throw Error('NPSN atau nama sekolah belum terbaca. Lengkapi hanya bagian yang kosong.');
     if(!active){active=n;activeName=name;}
     if(n!==active||r.npsn&&r.npsn!==active)throw Error('Berkas bukan dari NPSN sekolah yang sama. Unggah satu sekolah per ruang kerja. Untuk pindah, unduh cadangan lalu pilih Mulai baru.');
     if(!sameName(activeName,name)&&!(d['nameok'+i]&&sch()))throw Error('Nama sekolah pada beberapa berkas berbeda. Periksa berkas dan coba unggah kembali.');
     if(seen.has(r.release))throw Error('Pilih satu berkas per edisi Rapor.');
     seen.add(r.release);
     if(sch()?.rapors[r.release]&&!d['replace'+i])throw Error(`Rapor ${r.release} sudah ada. Centang ganti jika memang diperlukan.`);
     return {...r,name,npsn:n,data:r.data??y,publication:val(d['pub'+i])};
    });
    ok=tx(()=>{
     db.school=active;db.schools[active]??={...schoolForm(),name:activeName};
     for(const r of items){
      sch().rapors[r.release]=r;
      for(const [k,v] of Object.entries(r.profile||{}))if(v&&!sch()[k])sch()[k]=v;
     }
     selectedReport='';
     prepareAnnualPlan(rp()[0]);
    },'Rapor siap. Data hanya tersimpan di tab ini.');
    if(ok){pending=null;nav('analysis');toast('Rapor siap. Untuk melanjutkan setelah tutup tab, unduh Cadangan Data terlebih dahulu.');}
   }
   if(id==='prior-form'){
    if(!d.note.trim())throw Error('Tulis alasan pemilihan prioritas.');
    ok=tx(()=>{
    const p=pwrite(), old=p.priority.find(o=>o.code===d.code), item={code:d.code,note:d.note.trim(),reflection:d.reflection?.trim()||'',evidence:d.evidence?.trim()||'',reviewed:d.reviewed||'',release:old&&!d.reconfirm?old.release:cur()?.release??old?.release};
    if(old)Object.assign(old,item,{auto:false});else p.priority.push(item);
    if(cur())addActivities(p,cur(),rootsFor(cur(),d.code));
   });
   }
   if(id==='activity-form'){
    if(!d.name.trim())throw Error('Periksa nama kegiatan.');
    const years=String(d.period).split(',').map(Number).filter(y=>Number.isInteger(y)&&y>=2000&&y<=2100&&d['do'+y]==='Ya');
    ok=tx(()=>{
     const p=pwrite(), old=p.activities.find(x=>x.id===d.id), source=cur()?.recs.find(r=>r.id===d.origin), a=old||newActivity();
     a.autoDraft=false;
     Object.assign(a,Object.fromEntries(['code','root','name','program','reason','person','month','fund','target','measure','baseline','origin','audience','schedule','resources','inspiration'].map(k=>[k,d[k]])),{id:d.id,years,start:years[0]??null,finish:years.at(-1)??null,milestones:[d.m0,d.m1,d.m2,d.m3],mapping:old?.mapping||source?.mapping||'',originKey:old?.originKey||(source?recKey(source):'')});
     if(!old)p.activities.push(a);
     ensureBudget(p,a);
    });
   }
   if(id==='budget-form'){
    const qty=val(d.qty), price=val(d.price), a=actBy(d.activity);
    if(!d.description.trim()||[qty,price].some(v=>v!==null&&(!Number.isFinite(v)||v<0||v>1e12))||qty!==null&&price!==null&&!Number.isSafeInteger(Math.round(qty*price)))throw Error('Periksa uraian, volume, dan harga.');
    ok=tx(()=>{
     const p=pwrite(), old=p.budget.find(x=>x.id===d.id);
     if(old?.smartLocked)throw Error('Buka kunci baris terlebih dahulu.');
     const b={...d,smartEnvelope:!!old?.smartEnvelope&&!d.resolvedEnvelope,qty,price,sourceName:a?.name||old?.sourceName||'',sourceMonth:a?.month||old?.sourceMonth||''};
     if(old)Object.assign(old,b);else p.budget.push(b);
    });
   }
   if(id==='review-form')ok=tx(()=>pwrite().review={...d},'Catatan telaah dan keputusan disimpan.');
   if(id==='check-form'){
    if(!d.by.trim()||!d.metric.trim()||!d.result.trim()||!d.source.trim())throw Error('Lengkapi petugas, ukuran hasil, hasil evaluasi, dan rujukan bukti.');
    if(d.follow.trim()&&(!d.owner.trim()||!d.due))throw Error('Isi PIC dan batas waktu jika mencatat tindak lanjut.');
    if(d.due&&d.due<d.date)throw Error('Batas tindak lanjut tidak boleh sebelum tanggal evaluasi.');
    ok=tx(()=>{const a=pwrite().activities.find(x=>x.id===d.aid);(a.checks??=[]).push({...d,id:uid()});},'Evaluasi ditambahkan tanpa menghapus catatan sebelumnya.');
   }
   if(id==='cap-form'){
    const items=[];for(const [i,r] of fundRows().entries())if(d['amt'+i]!=='')items.push([r[0],Number(d['amt'+i])]);
    if(d.sourceNew.trim()||d.amtNew!==''){if(!d.sourceNew.trim()||d.amtNew==='')throw Error('Isi nama sumber baru dan pagunya.');items.push([d.sourceNew.trim(),Number(d.amtNew)]);}
    if(items.some(([k,v])=>!k||!Number.isSafeInteger(v)||v<0)||new Set(items.map(x=>x[0])).size!==items.length)throw Error('Satu nama per sumber dan pagu harus berupa rupiah bulat. Ubah baris yang sudah ada.');
    ok=tx(()=>pwrite().fundCaps=Object.fromEntries(items));
   }
   if(id==='pagu-form')ok=tx(()=>pwrite().pagu=val(d.pagu));
   if(id==='log-form'){
    const f1=new FormData(el), rem=f1.getAll('remove').map(Number), files=f1.getAll('evidence').filter(x=>x.size);
    const evidence=await Promise.all(files.map(x=>{
      if(x.size>307200||!['image/jpeg','image/png','image/webp','application/pdf'].includes(x.type))throw Error(x.name+': format tidak sesuai atau ukuran melebihi 300 KB.');
      return new Promise((yes,no)=>{const r=new FileReader();r.onload=()=>{const obj={name:x.name,data:r.result};safeFile(obj)?yes(obj):no(Error('Lampiran tidak sesuai.'));};r.onerror=()=>no(Error('Lampiran tidak bisa dibaca.'));r.readAsDataURL(x);});
    }));
    ok=tx(()=>{const x=pwrite().activities.find(x=>x.id===d.id);for(const k of ['status','actual','date','evaluation','follow','deadline'])x[k]=d[k];x.spent=val(d.spent);x.evidence=x.evidence.filter((_,i)=>!rem.includes(i)).concat(evidence);});
   }
   if(id==='restore-form'){if(d.file.size>12e6)throw Error('Cadangan terlalu besar untuk penyimpanan browser.');const x=validate(JSON.parse(await d.file.text()));ok=tx(()=>{db=x;selectedReport='';prepareAnnualPlan();},'Cadangan dipulihkan di tab ini.');}
   if(ok){if(drafting)try{draftStore.removeItem(drafting);}catch{}close();}
  }catch(e){if($('#dialog').open){let m=$('#modal-error');if(!m){m=document.createElement('p');m.id='modal-error';m.className='error';$('#dialog-body').prepend(m);}m.textContent=e.message;}else toast(e.message,true);}finally{if(running)await busyEnd();}
 }
 async function change(ev){
  const x=ev.target;
  if(x.id==='part'){const part=x.value;$('.doc-preview').innerHTML=documentHtml(model(),part==='all'?null:part);return;}
  if(x.id==='school-picker'){tx(()=>{db.school=x.value;selectedReport='';pending=null;prepareAnnualPlan();},'');return;}
  if(x.id==='year-picker'){if(!x.checkValidity()||!x.value){paint();return toast('Tahun rencana harus di antara 2000 dan 2100.',true);}return tx(()=>{db.year=Number(x.value);selectedReport='';prepareAnnualPlan();},'');}
  if(x.id==='rapor-picker'){const e=x.value;return tx(()=>{const p=pwrite();p.edition=Number(e);p.manualEdition=true;selectedReport='';},'Edisi Rapor aktif disimpan untuk tahun rencana ini.');}
  if(x.form&&x.closest('#dialog')&&x.type!=='file')captureDraft(x.form);
  if(x.id==='xlsx'){
    const files=[...x.files];if(!files.length||busy)return;pending=null;renderImport([]);
    const items=await runVisual('Membaca Excel',files.length+' berkas dipilih',async progress=>{
     if(files.length>8)throw Error('Maksimal 8 berkas sekali impor.');
     const out=[];
     for(const [i,z] of files.entries()){
      if(!/\.xlsx$/i.test(z.name)||z.size>3000000)throw Error('Gunakan XLSX asli maksimal 3 MB per berkas.');
      progress(i/files.length*100,'Membaca '+z.name);
      const buffer=await z.arrayBuffer();
      progress((i+.5)/files.length*100,'Mengurai indikator dan rekomendasi…');await raf();
      out.push(parseBook(buffer,z.name));progress((i+1)/files.length*100);
     }return out;
    });
    if(items){pending=items;renderImport(items);toast('Periksa pratinjau sebelum menyimpan.');}
  }
 }
 async function boot(){
  try{let savedDevice=null;try{savedDevice=localStorage.getItem(deviceKey);}catch{}const saved=savedDevice||draftStore.getItem(key);if(saved){db=validate(JSON.parse(saved));persistent=!!savedDevice;}}catch{volatile=true;}
  if(sch()){
   const old=clone(db), before=JSON.stringify(db);try{prepareAnnualPlan();const after=JSON.stringify(db);if(before!==after){draftStore.setItem(key,after);if(persistent)localStorage.setItem(deviceKey,after);}}catch{db=old;volatile=true;}
  }
  $('.layout').hidden=false;
  document.addEventListener('click',action);
  document.addEventListener('submit',submit);
  document.addEventListener('change',change);
  document.addEventListener('input',ev=>{if(ev.target.id==='query'){search=ev.target.value;$('#analysis-table').innerHTML=analysisTable();}else if(ev.target.closest('#dialog')&&ev.target.form&&ev.target.type!=='file'&&draftFields(ev.target.form).includes(ev.target))captureDraft(ev.target.form);});
  const sp=$('#splash');
  paint();
  if(db.school||reduce()){sp.remove();return;}
  $('#sp-fill').style.width='100%';$('#sp-msg').textContent='Siap digunakan';
  sp.classList.add('out');sp.setAttribute('aria-hidden','true');sp.style.pointerEvents='none';
  setTimeout(()=>sp.remove(),600);

 }
 return {boot,parseBook,validate};
})(); if(typeof module!=='undefined')module.exports=PBD; else PBD.boot();


