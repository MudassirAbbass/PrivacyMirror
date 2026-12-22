'use strict'
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const pct=n=>(100*n).toFixed(1)+'%'
function table(cols,rows){return '<div class="scroll"><table><thead><tr>'+cols.map(c=>'<th>'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
function stats(pairs){return '<div class="stats">'+pairs.map(([k,v])=>'<div><small>'+esc(k)+'</small><strong>'+esc(v)+'</strong></div>').join('')+'</div>'}
function bar(label,v,note){return '<div class="bar"><span>'+esc(label)+'</span><meter min="0" max="1" value="'+Math.max(0,Math.min(1,Number(v)||0))+'"></meter><b>'+esc(note)+'</b></div>'}
function download(name,data,mime='text/plain'){
 const a=document.createElement('a'),u=URL.createObjectURL(new Blob([data],{type:mime}))
 a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)
}
const err=e=>{$('#error').textContent=e?.message||String(e);$('#error').scrollIntoView({block:'nearest'})}
async function api(data,path='run',method='POST'){
 const r=await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json','X-Session':$('meta[name=session]').content},body:JSON.stringify(data)})
 const body=await r.json()
 if(!r.ok)throw Error(body.error||'Request failed')
 return body
}
let result
function show(body){
 result=body;$('#error').textContent='';$('#export').hidden=false
 $('#output').innerHTML='';render(body)
 $('#output').classList.remove('reveal');void $('#output').offsetWidth;$('#output').classList.add('reveal')
}
async function submit(data){
 if(document.body.classList.contains('busy'))return
 $('#error').textContent='';document.body.classList.add('busy')
 try{show(await api(data))}catch(e){err(e)}finally{document.body.classList.remove('busy')}
}
function readFile(id,target){
 $(id).onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>4000000)throw Error('Choose a smaller file');$(target).value=await f.text();$(target).dispatchEvent(new Event('input'))}catch(error){err(error)}}
}
$('#export').onclick=()=>download(document.title.split(' ')[0]+'.json',JSON.stringify(result,null,2),'application/json')
$('#close').onclick=()=>$('#drawer').close()
async function historyList(){
 const items=await api(undefined,'history','GET')
 $('#jobs').innerHTML=items.map(row=>'<article><small>'+esc(new Date(row.stamp).toLocaleString())+'</small><p>'+esc(row.title)+'</p><div class="line"><button data-open="'+row.id+'">View</button><button class="quiet" data-del="'+row.id+'">Delete</button></div></article>').join('')||'<p>No saved work yet.</p>'
 all('[data-open]').forEach(b=>b.onclick=async()=>{show(await api(undefined,'history/'+b.dataset.open,'GET'));$('#drawer').close()})
 all('[data-del]').forEach(b=>b.onclick=async()=>{if(confirm('Delete this local result?')){await api(undefined,'history/'+b.dataset.del,'DELETE');await historyList()}})
}
$('#history').onclick=async()=>{await historyList();$('#drawer').showModal()}
window.addEventListener('unhandledrejection',e=>err(e.reason))
window.addEventListener('error',e=>err(e.message))
const sample={"text":"To the review panel,\n\nI am Sam Example from Cedar Lab. My public contact is sam@example.org and my profile is @test_profile. Draft files are saved in C:\\Users\\example\\notes.\n\nFollow up on 2026-09-14.","extra":"Sam Example\nCedar Lab"}
$('#doc').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 if(f.size>4000000)throw Error('Maximum file size 4 MB')
 if(f.name.toLowerCase().endsWith('.docx')){
  const reader=new FileReader();reader.onload=()=>submit({docx:reader.result.split(',')[1],extra:$('#extra').value});reader.readAsDataURL(f)
 }else{ $('#text').value=await f.text();$('#scan').click()}
}
$('#clear').onclick=()=>{$('#doc').value=$('#text').value=$('#extra').value=$('#output').textContent='';result=null;$('#export').hidden=true}
$('#scan').onclick=()=>submit({text:$('#text').value,extra:$('#extra').value})
$('#example').onclick=()=>{$('#extra').value=sample.extra;submit(sample)}
function render(r){
 $('#export').hidden=true;$('#text').value=r.text
 const rules=[...new Map(r.spans.map(m=>[m.name,m.note]))]
 $('#output').innerHTML='<h2>'+r.spans.length+' possible exposures</h2>'+(r.metadata?'<p>Author metadata detected. Plain text export drops document metadata.</p>':'')+rules.map(([name,note],i)=>'<label><input type="checkbox" class="mask" checked> '+esc(name)+' · '+r.spans.filter(m=>m.name===name).length+'<small>'+esc(note)+'</small></label>').join('')+'<h3>Export preview</h3><textarea id="clean" aria-label="Preview" readonly></textarea><p>Check manually. Images and hidden content are excluded from the export.</p><button id="save">Download plain text</button>'
 function mask(){
  const choices=all('.mask')
  const chosen=rules.filter((x,i)=>choices[i].checked).map(x=>x[0])
  let s=r.text
  for(const m of r.spans.slice().reverse())if(chosen.includes(m.name))s=s.slice(0,m.start)+'['+m.name.toUpperCase()+']'+s.slice(m.end)
  $('#clean').value=s
 }
 all('.mask').forEach(c=>c.onchange=mask);mask()
 $('#save').onclick=()=>download('reviewed.txt',$('#clean').value)
}
$('#example').click()
