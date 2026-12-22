const vm=require('node:vm'),assert=require('node:assert/strict'),fs=require('node:fs');
let js=fs.readFileSync('public/pbd.js','utf8').replace('return {boot,parseBook,validate};','return {boot,parseBook,validate,init:x=>{db=x;prepareAnnualPlan();},setPage:v=>{page=v;},setTab:v=>{tab=v;},render,model,programSeed,programs,plan,documentHtml,rktActs,ensureBudget,schoolPage,analysisTable,activityYears};');
const sandbox={module:{exports:{}},console,crypto:require('node:crypto').webcrypto,globalThis:null};sandbox.globalThis=sandbox;vm.runInNewContext(js,sandbox);
const P=sandbox.module.exports;
const ind=['A.1','A.2','D.1'].map((code,i)=>({code,label:'Indikator '+code,rating:['Baik','Sedang','Kurang'][i],score:70-i*10,unit:'skor',oldScore:75,oldUnit:'skor',change:'',source:''}));
const recs=ind.map((x,i)=>({...x,id:'r'+i,root:'D.1.3 Praktik',title:'Program '+x.code,reason:'Implementasi',prior:true,priorityLine:i,mapping:'Kegiatan ARKAS'}));
let s={name:'SD Uji <script>',address:'Jl. Uji',principal:'Kepala Sekolah',chair:'Tim',vision:'Visi',mission:'Misi satu\nMisi dua',supervisor:'Pengawas Uji',goals:'Tujuan',rapors:{2026:{name:'SD Uji',release:2026,data:2025,oldRelease:2025,indicators:ind,recs}},plans:{}};
let db={version:1,schools:{12345678:s},school:'12345678',year:2027};
P.validate(db);P.init(db);
assert.equal(P.plan().priority.length,3);assert.equal(P.rktActs().length,3);P.programSeed();P.programSeed();assert.equal(P.programs().length,3);
P.programs()[0].targets[0]='80';
let a=P.rktActs()[0];a.fund='Berbiaya';a.resources='Bahan ajar';a.audience='Guru';assert(P.ensureBudget(P.plan(),a,true));assert(!P.ensureBudget(P.plan(),a,true));let b=P.plan().budget[0];b.qty=2;b.price=1000000;
for(const page of ['home','school','import','analysis','benahi','rkjm','rkt','rkas','report','doc','backup','monev','review','help','feedback']){P.setPage(page);assert(P.render().length>100,page);}
P.setTab('prior');assert(P.analysisTable().includes('Ada di RKT'));
let d=P.model();assert.equal(d.blocks.rkjm[1][3],'80');assert(d.blocks.rkt[1].includes('Bahan ajar'));assert.equal(d.blocks.rkas[1][6],2000000);assert(d.blocks.profile.some(r=>r.includes('Pengawas Uji')));
let html=P.documentHtml(d,null);assert(html.includes('LEMBAR PENGESAHAN'));assert(html.includes('KATA PENGANTAR'));assert(html.includes('Pengawas Uji'));assert(html.includes('&lt;script&gt;'));assert(!html.includes('<script>'));
assert(P.documentHtml(d,'profile').includes('Profil satuan pendidikan'));assert(P.documentHtml(d,'rkt').includes('paper-wide'));assert(P.documentHtml(d,'dashboard').includes('Ringkasan indikator utama'));
console.log('PASS: 15 views, seed/idempotency, target, RKT linkage, budget arithmetic, print model, profile and escaping.');
