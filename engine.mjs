import {check,value,csv,rng,localModel} from './util.mjs'
export const meta={"name":"PrivacyMirror","port":4317,"persist":false,"assets":[]}
import {inflateRawSync} from 'node:zlib'
function docx(raw){
 const b=Buffer.from(raw,'base64'),e=b.lastIndexOf(Buffer.from([80,75,5,6]))
 check(e>=0&&e+22<=b.length,'Invalid DOCX ZIP directory')
 let at=b.readUInt32LE(e+16)
 const parts={}
 for(let i=0;i<b.readUInt16LE(e+10);i++){
  check(b.readUInt32LE(at)===0x02014b50,'Invalid DOCX')
  const size=b.readUInt32LE(at+20),len=b.readUInt16LE(at+28),name=b.toString('utf8',at+46,at+46+len)
  if(['word/document.xml','docProps/core.xml'].includes(name)&&!Object.hasOwn(parts,name)){
   const p=b.readUInt32LE(at+42),offset=p+30+b.readUInt16LE(p+26)+b.readUInt16LE(p+28)
   const blob=b.subarray(offset,offset+size),method=b.readUInt16LE(at+10)
   check([0,8].includes(method),'Unsupported DOCX compression')
   parts[name]=(method===8?inflateRawSync(blob,{maxOutputLength:6000000}):blob).toString()
  }
  at+=46+len+b.readUInt16LE(at+30)+b.readUInt16LE(at+32)
 }
 check(parts['word/document.xml'],'DOCX body missing')
 return {text:parts['word/document.xml'].replace(/<\/w:p>/g,'\n').replace(/<w:(tab|br)\b[^>]*>/g,' ').replace(/<[^>]+>/g,'').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&'),metadata:/<(?:dc:creator|cp:lastModifiedBy)>[^<]+/.test(parts['docProps/core.xml']||'')}
}
const rules=[
 ['Email',/[\w.%+-]{1,80}@[\w.-]{1,160}\.[a-z]{2,24}\b/gi,'May link an identity and organization.'],
 ['User folder',/(?:[a-z]:\\Users\\|\/(?:home|Users)\/)[^\\/\s]+/gi,'A path can expose a login name.'],
 ['Date',/\b\d{4}[-/]\d\d?[-/]\d\d?\b/g,'An exact date can narrow a search.'],
 ['Phone or ID',/(?<!\w)\+?\d(?:[ ()-]*\d){7,15}(?!\w)/g,'A long number could be personal.'],
 ['Handle',/(?<![\w.])@[\w-]{3,32}\b/g,'May connect accounts.'],
 ['Link',/https?:\/\/[^\s<>]+/gi,'Links can contain identifiers.'],
 ['Coordinates',/[-+]?\d{1,2}\.\d{4,},\s*[-+]?\d{1,3}\.\d{4,}/g,'May reveal a location.']
]
export function run(d){
 const {text,metadata}=d.docx?docx(d.docx):d
 check(typeof text==='string'&&text.trim()&&text.length<=250000,'Provide text up to 250,000 characters')
 const matches=[]
 function put(name,index,len,note){
  check(matches.length<3000,'Too many matches. Split the document.')
  matches.push({name,start:index,end:index+len,note})
 }
 for(const [name,re,note] of rules)for(const m of text.matchAll(re))put(name,m.index,m[0].length,note)
 const phrases=String(d.extra||'').split('\n').map(x=>x.trim()).filter(Boolean)
 check(phrases.length<=80&&phrases.every(p=>p.length<=150),'Use at most 80 short phrases')
 for(const p of new Set(phrases))for(const m of text.matchAll(new RegExp(RegExp.escape(p),'giu')))put('Custom',m.index,m[0].length,'Your exclusion list.')
 matches.sort((a,b)=>a.start-b.start||b.end-a.end)
 const spans=[]
 for(const m of matches){const prev=spans.at(-1);if(prev&&prev.end>m.start)prev.end=Math.max(prev.end,m.end);else spans.push(m)}
 return {title:'Review',text,spans,metadata:!!metadata,save:false}
}
