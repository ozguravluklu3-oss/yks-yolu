/* Read-only proxy for official, public YÖK Atlas data. No student records are sent upstream. */
const ORIGIN='https://yokatlas.yok.gov.tr',API=ORIGIN+'/api/',memo=new Map();
const scoreTypes=['SAY','EA','SÖZ','DİL','TYT'];
const fields={tyt:['tytTrkNet','tytSosNet','tytMatNet','tytFenNet'],SAY:['aytMatNet','aytFizNet','aytKimNet','aytBioNet'],EA:['aytMatNet','aytTdeNet','aytTrh1Net','aytCog1Net'],'SÖZ':['aytTdeNet','aytTrh1Net','aytCog1Net','aytTrh2Net','aytCog2Net','aytFelNet','aytDinNet'],'DİL':['ydtYdilNet'],TYT:[]};
const failure=(message,status=503)=>Object.assign(Error(message),{status});
const number=value=>typeof value==='number'&&Number.isFinite(value)?value:null;
const text=value=>typeof value==='string'?value.slice(0,240):'';
const id=value=>/^\d{1,9}$/.test(String(value))&&Number(value)>0;
export function normalizeProgram(p){
 if(!/^\d{9}$/.test(String(p.kilavuzKodu))||!scoreTypes.includes(p.puanTuru))return null;
 return {code:String(p.kilavuzKodu),universityId:number(p.universiteId),groupId:number(p.birimGrupId),university:text(p.universiteAdi),department:text(p.birimAdi),faculty:text(p.fymkAdi),language:text(p.ogrenimDiliAdi),scholarship:text(p.bursOraniAdi),scoreType:p.puanTuru,year:number(p.yil),rank:number(p.basariSirasi),score:number(p.minPuan),source:ORIGIN+'/detay/'+p.kilavuzKodu};
}
function sum(row,keys,limit){
 if(!keys?.length||keys.some(k=>number(row[k])===null))return null;
 const total=keys.reduce((s,k)=>s+row[k],0);return total>=-limit/4&&total<=limit?total:null;
}
export function normalizeReferences(rows,program){
 const unique=new Map();
 for(const row of rows){
  if(String(row.kilavuzKodu)!==program.code||row.puanTuru!==program.scoreType||!Number.isInteger(row.yil)||row.yil<2000||row.yil>new Date().getUTCFullYear())continue;
  const tyt=sum(row,fields.tyt,120),advanced=program.scoreType==='TYT'?null:sum(row,fields[program.scoreType],80);
  if(tyt===null&&advanced===null)continue;
  unique.set(row.yil,{year:row.yil,tyt,advanced,obp:number(row.obp),coefficient:number(row.katsayi),score:number(row.tabanPuan)});
 }
 const years=[...unique.values()].sort((a,b)=>b.year-a.year).slice(0,3);
 const range=key=>{const values=years.map(y=>y[key]).filter(v=>v!==null);return values.length?{min:Math.min(...values),max:Math.max(...values),samples:values.length}:null;};
 return {years,tyt:range('tyt'),advanced:range('advanced')};
}
async function official(path,body,fetcher){
 const key=path+JSON.stringify(body||null),cached=memo.get(key);if(cached&&Date.now()-cached.at<30*60*1000)return cached.value;
 const response=await fetcher(API+path,{method:body?'POST':'GET',headers:{Accept:'application/json','User-Agent':'YKS-Yolu/1.0 (public education program lookup)',Referer:ORIGIN+'/',...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(12000),redirect:'manual'});
 if(!response.ok)throw failure('YÖK Atlas verisine şu anda ulaşılamıyor. Biraz sonra tekrar dene.');
 const data=await response.json();if(!data||typeof data!=='object')throw failure('YÖK Atlas yanıtı okunamadı.');
 if(memo.size>=150)memo.delete(memo.keys().next().value);memo.set(key,{at:Date.now(),value:data});return data;
}
export async function handleCoach(url,fetcher=fetch){
 try{
  if(url.pathname==='/api/coach/lookups'){
   const [universities,groups]=await Promise.all([official('tercih-kilavuz/universiteler',null,fetcher),official('tercih-kilavuz/universite-programlar',null,fetcher)]);
   if(!Array.isArray(universities)||!Array.isArray(groups))throw failure('Resmî üniversite listesi beklenen biçimde değil.');
   return Response.json({universities:universities.filter(p=>id(p.universiteId)).map(p=>({id:p.universiteId,name:text(p.universiteAdi)})),groups:groups.filter(p=>id(p.birimGrupId)).map(p=>({id:p.birimGrupId,name:text(p.birimGrupAdi),scoreType:text(p.puanTuru)})),source:ORIGIN,checkedAt:new Date().toISOString()});
  }
  if(url.pathname==='/api/coach/programs'){
   const university=url.searchParams.get('university'),group=url.searchParams.get('group');if(!id(university)||!id(group))throw failure('Üniversite ve bölüm seç.',400);
   const result=await official('tercih-kilavuz/search',{filters:{universiteId:[Number(university)],birimGrupId:[Number(group)]},page:0,size:80,sortBy:'basariSirasi',direction:'ASC'},fetcher);
   if(!Array.isArray(result.content))throw failure('Resmî program listesi beklenen biçimde değil.');
   return Response.json({programs:result.content.filter(p=>p.universiteId===Number(university)&&p.birimGrupId===Number(group)).map(normalizeProgram).filter(Boolean)});
  }
  if(url.pathname==='/api/coach/program'){
   const code=url.searchParams.get('code');if(!/^\d{9}$/.test(code||''))throw failure('Geçerli bir program seç.',400);
   const [programs,nets]=await Promise.all([official('tercih-kilavuz/search',{filters:{kilavuzKodu:Number(code)},page:0,size:10,sortBy:'basariSirasi',direction:'ASC'},fetcher),official('netler/search',{filters:{kilavuzKodu:Number(code)},page:0,size:10},fetcher)]);
   if(!Array.isArray(programs.content)||!Array.isArray(nets.content))throw failure('Resmî program verisi beklenen biçimde değil.');
   const program=programs.content.filter(p=>String(p.kilavuzKodu)===code).sort((a,b)=>b.yil-a.yil).map(normalizeProgram).find(Boolean);
   if(!program)throw failure('Program resmî kaynakta bulunamadı.',404);
   return Response.json({program,reference:normalizeReferences(nets.content,program),checkedAt:new Date().toISOString(),source:ORIGIN+'/net-sihirbazi'});
  }
  return Response.json({error:'İşlem bulunamadı.'},{status:404});
 }catch(error){if(!error.status)console.warn('coach_source_fetch_error',error.name,String(error.message).slice(0,180));return Response.json({error:error.status?error.message:'Resmî kaynak şu anda yanıt vermiyor. Mevcut deneme kayıtların korunuyor.'},{status:error.status||503});}
}
