const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');const dir=path.resolve(process.argv[2]||'');if(!process.argv[2])throw Error('PDF text input directory required');const repo=path.resolve(__dirname,'..');
const sections={yks:[[5,50,'Edebiyat'],[51,74,'Din Kültürü'],[75,102,'Tarih'],[103,111,'Tarih'],[112,123,'Coğrafya'],[124,154,'Matematik'],[155,182,'Fizik'],[183,206,'Kimya'],[207,226,'Biyoloji'],[227,238,'Felsefe'],[239,246,'Felsefe Grubu'],[247,257,'Felsefe Grubu'],[258,270,'Felsefe Grubu'],[271,316,'İngilizce']],burs569:[[4,11,'Türkçe'],[13,22,'Matematik'],[24,33,'Fen Bilimleri'],[35,42,'Sosyal Bilgiler'],[44,50,'Din Kültürü ve Ahlak Bilgisi'],[52,55,'Türk Dili ve Edebiyatı'],[57,63,'Matematik'],[65,68,'Fizik'],[70,73,'Kimya'],[75,77,'Biyoloji'],[79,81,'Tarih'],[83,86,'Coğrafya'],[88,91,'Din Kültürü ve Ahlak Bilgisi']],burs10:[[1,52,'AUTO']],burs7811:[[4,11,'Türkçe'],[13,20,'Matematik'],[22,34,'Fen Bilimleri'],[36,37,'Sosyal Bilgiler'],[39,41,'T.C. İnkılap Tarihi ve Atatürkçülük'],[43,51,'Din Kültürü ve Ahlak Bilgisi'],[53,68,'Türk Dili ve Edebiyatı'],[70,77,'Matematik'],[79,85,'Fizik'],[87,93,'Kimya'],[95,97,'Biyoloji'],[99,105,'Tarih'],[107,110,'Coğrafya'],[112,116,'Din Kültürü ve Ahlak Bilgisi']],burshaz:[[4,7,'Türkçe'],[9,14,'Matematik'],[16,23,'Fen Bilimleri'],[25,27,'T.C. İnkılap Tarihi ve Atatürkçülük'],[29,33,'Din Kültürü ve Ahlak Bilgisi']]};
const clean=s=>s.replace(/\u00ad/g,'').replace(/-\s*\n\s*/g,'').replace(/\s+/g,' ').trim();
const items=[],seen=new Set(),sources={};
function add(subject,code,title,source,page){title=clean(title).replace(/\s*[a-zçğıöşü]\)\s[\s\S]*$/,'').trim();if(title.length<5)return;title=title.slice(0,450);const key=subject+'|'+code+'|'+title;if(seen.has(key))return;seen.add(key);items.push({id:'meb-2026-'+crypto.createHash('sha256').update(key).digest('hex').slice(0,20),subject,title:code+' · '+title,status:0,source:source+'#page='+page});}
function decodePage(text){if((text.match(/\u0003/g)||[]).length<10)return text;const special={'ø':'İ','ù':'Ş','ú':'ş','ö':'Ğ','÷':'ğ','Õ':'ı','\u0081':'ü','g':'Ö','h':'Ü','o':'ç','d':'Ç','|':'ö'};return [...text].map(c=>special[c]||(['\n','\r','\t'].includes(c)?c:c.charCodeAt(0)>=3&&c.charCodeAt(0)<=126?String.fromCharCode(c.charCodeAt(0)+29):c)).join('');}
const gradeFrom=(code,page,name)=>{if(name==='burs569'&&page>=52)return 9;if(name==='burs10')return 10;const match=code.match(/(?:^|\.)(5|6|7|8|9)\./);if(match)return Number(match[1]);if(name==='burs569')return page<8?5:6;if(name==='burs7811')return page>=53?11:page<13?(page<8?7:8):null;return 8;};
sections.burs10=[[4,8,'Türk Dili ve Edebiyatı'],[10,18,'Matematik'],[20,24,'Fizik'],[26,30,'Kimya'],[32,34,'Biyoloji'],[36,38,'Tarih'],[40,46,'Coğrafya'],[48,52,'Din Kültürü ve Ahlak Bilgisi']];
for(const name of ['yks','burs569','burs10','burs7811','burshaz']){
 const text=fs.readFileSync(path.join(dir,'scope-'+name+'.txt'),'utf8'),source=text.match(/^SOURCE (.+)/)[1];sources[name]=source;
 for(const raw of text.split(/\nPAGE /).slice(1)){const page=Number(raw.match(/^\d+/)[0]),part=decodePage(raw),section=sections[name].find(([a,b])=>page>=a&&page<=b);if(!section)continue;const course=section[2];
  // Codes, not page positions or display order, identify the official content.
  const re=/(?<![\w.])((?:(?:[A-ZÇĞİÖŞÜ]{1,6}|TDE[1-4])\.\s*){0,3}(?:\d{1,2}\.\s*){1,4})\s*([^\n]+)/gu;
  for(const m of part.matchAll(re)){const code=m[1].replace(/\s/g,''),numbers=code.match(/\d+/g)||[];if(numbers.length<2&&!code.startsWith('TDE'))continue;
   let rest=part.slice(m.index+m[0].length).split('\n').slice(1),lines=[m[2]];
   if(!/[.!?]\s*$/.test(m[2])&&!['Matematik','Fizik','Kimya','Biyoloji'].includes(course))for(const line of rest.slice(0,4)){if(/^\s*(?:[a-zçğıöşü]\)|[A-ZÇĞİÖŞÜ]{1,6}\.|\d+\.|PAGE)/.test(line))break;lines.push(line);if(/[.!?]\s*$/.test(line))break;}
   let title=clean(lines.join('\n')).split(/Terimler ve Kavramlar:|Sembol ve Gösterimler:|ÖĞRENME ÇIKTILARI|SÜREÇ BİLEŞENLERİ/)[0];title=title.split(/(?<=[a-zçğıöşü])\.\s+(?=[A-ZÇĞİÖŞÜa-zçğıöşü])/)[0];
   if(name==='yks'){
    if(course==='İngilizce')continue;
    const grade=course==='Tarih'&&page>=96?12:Number(numbers[0]);if(!['Edebiyat','Felsefe Grubu'].includes(course)&&![9,10,11,12].includes(grade))continue;
    if(['Matematik','Fizik','Kimya','Biyoloji'].includes(course)&&![3,4].includes(numbers.length))continue;
    if(['Tarih','Coğrafya','Din Kültürü','Felsefe'].includes(course)&&numbers.length!==(course==='Tarih'&&page>=96?2:3))continue;
    if(course==='Edebiyat'&&(!/^[ABC]\./.test(code)||numbers.length!==2))continue;
    const exam=['Edebiyat','Felsefe Grubu'].includes(course)||grade>=11?'AYT':'TYT',subject=course==='Matematik'&&/Üçgen|Dörtgen|Çokgen|Geometri|Çember|Daire|Cisim|Küre|Silindir|Uzayda/i.test(title)?'Geometri':course==='Felsefe'&&exam==='AYT'?'Felsefe Grubu':course;add(exam+' '+subject,code,title,source,page);
    if(course==='Edebiyat'&&/^A\.[1-4]\./.test(code))add('TYT Türkçe',code,title,source,page);
   }else{
    const grade=gradeFrom(code,page,name);if(!grade)continue;const cls=name==='burshaz'?'Hazırlık':name==='burs7811'&&page>=53?'11. sınıf':grade+'. sınıf';add('İOKBS '+cls+' '+course,code,title,source,page);
    if(name==='burshaz')add('LGS '+course,code,title,source,page);
   }
  }
  if(name==='yks'&&page>=239&&page<=270){const label=page<247?'Mantık':page<258?'Sosyoloji':'Psikoloji';for(const m of part.matchAll(/(?:^|\n)\s*(\d{1,2})\.\s+([A-ZÇĞİÖŞÜ][^\n]+(?:\n(?!\s*\d+\.)[^\n]+){0,2})/g)){const title=clean(m[2]).split(/(?<=[a-zçğıöşü])\.\s/)[0];add('AYT Felsefe Grubu',label+' '+page+'.'+m[1],title,source,page);}}
  if(name==='yks'&&page>=271&&page<=316){const grade=part.match(/(9|10|11|12)\s*(?:th|st|nd|rd)\s+Grade/i)?.[1];for(const m of part.matchAll(/THEME\s+(\d+)\s*:\s*([^\n]+)/gi))add('YDT İngilizce',(grade||'Lise')+'.'+m[1],clean(m[2]),source,page);}
 }
}
const valid=items.filter(t=>!/[\u0000-\u001f\ufffd]/.test(t.title)&&t.title.split(' · ')[1]?.length>=8);
const payload={checkedAt:'2026-12-15',scopeYear:2026,sources,items:valid};
fs.writeFileSync(path.join(repo,'curriculum-data.js'),'/* Official MEB scope catalog. See CURRICULUM.md for source years, grouping and migration. */\n(function(root){\n\'use strict\';\nroot.YKSCurriculum='+JSON.stringify(payload)+';\nif(typeof module===\'object\')module.exports=root.YKSCurriculum;\n})(globalThis);\n');
const counts={};for(const i of items)counts[i.subject]=(counts[i.subject]||0)+1;console.log(JSON.stringify(counts,null,2));console.log('Total',items.length);
