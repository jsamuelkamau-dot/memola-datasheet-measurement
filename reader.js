'use strict'
// Understand · Remember · Continue, computed in the browser from records the signed-in viewer may already open.
// Nothing here reads a new source, writes a record or infers access. Every statement carries the record,
// person and time it came from, so a reader can verify it before acting.
const keyOf=t=>String(t??'').toLowerCase().normalize('NFKC').replace(/\s+/g,' ').trim()
const SPEC=/(?:^|\s)([\w -]{1,40})\s*[:=]\s*(\d+(?:\.\d+)?)\s*(mm|cm|kg|kpa|kw|v|bar|°c|hours?|days?|%)(?=\s|$|[.,;])/gim
const UNIT={cm:['mm',10],kpa:['bar',0.01]}
const norm=(value,unit)=>{const u=unit.toLowerCase(),[to,f]=UNIT[u]||[u,1];return [String(Math.round(Number(value)*f*1e6)/1e6),to]}
// Reading specification lines. Two layouts are read: a sentence or note ("Seal pressure: 4 bar") and a table row copied from
// a datasheet (label, then a tab or a wide gap, then one or more values; or the unit in brackets after the label).
// A range, a dimension such as 460 x 590 mm and a value with no unit are left alone: none of them is one comparable number.
const UNITS=('mm cm m km µm in ft kg g mg t lb oz bar mbar psi pa kpa mpa hpa °c °f k v kv mv a ma w kw mw va kva hp hz khz rpm 1/min min-1 r/min cpm l ml gal m³ cm³ '+
 'l/min l/h l/s m³/h m³/min gal/h gal/min gpm cfm m/s mm/s nm n kn % h hours hour days day s ms min db db(a) ω ohm kwh wh ppm').split(' ')
const UNIT_ALIAS={um:'µm',inch:'in',inches:'in',lbs:'lb',m3:'m³',cm3:'cm³','m3/h':'m³/h','m3/min':'m³/min',dba:'db(a)',ohms:'ohm','°k':'k'}
const unitKey=u=>{const k=String(u||'').normalize('NFKC').toLowerCase().replace(/\u03bc/g,'µ').replace(/[º˚]/g,'°').replace(/\s+/g,'').replace(/[.,;:]+$/,'');return UNIT_ALIAS[k]||k}
const KNOWN=new Set(UNITS)
const rx=t=>t.replace(/[.*+?^${}()|[\]\\/]/g,'\\$&')
const NUM='[±+\\-−]?\\s?(?:\\d+\\/\\d+|\\d+(?:[.,]\\d+)*)'
const SENTENCE=new RegExp('(?:^|\\s)((?:(?:max|min)\\.\\s*)?[\\w -]{1,40})\\s*[:=]\\s*('+NUM+')\\s*('+[...UNITS,...Object.keys(UNIT_ALIAS)].sort((a,b)=>b.length-a.length).map(rx).join('|')+')(?=\\s|$|[.,;)])','gimu')
// "0,5" and "2.2" are decimals, "1,050" and "12.500,5" carry a thousands mark, "3/4" is a fraction, "±10" is read as 10.
function number(text){
 let t=String(text).replace(/[±+\s]/g,'').replace(/−/g,'-');const f=t.match(/^(\d+)\/(\d+)$/);if(f)return Number(f[2])?Number(f[1])/Number(f[2]):null
 const neg=t[0]==='-';if(neg)t=t.slice(1)
 if(/[.,]/.test(t)){const last=Math.max(t.lastIndexOf('.'),t.lastIndexOf(',')),head=t.slice(0,last),tail=t.slice(last+1),marks=new Set(t.replace(/\d/g,''))
  if(marks.size===2||/[.,]/.test(head))t=head.replace(/[.,]/g,'')+'.'+tail
  else if(t[last]===','&&tail.length===3&&!/^0/.test(head))t=head+tail
  else t=head+'.'+tail}
 const n=Number(t);return Number.isFinite(n)?(neg?-n:n):null
}
const RANGE=/\d\s*(?:\.{2,3}|…|–|—|\s-\s|\sto\s|\s-(?=\d)|(?<=\d)-(?=\d))\s*[+\-−]?\d/i
const QUAL=/^(?:[<>≤≥~≈]\s*|(?:max|min|approx|ca|nom|typ)\.?\s+|up to\s+|nominal\s+)/i
// One value from a table cell: a number, then its unit (or the unit named in the label).
function cell(part,labelUnit){
 const t=part.trim().replace(QUAL,'');if(!t||RANGE.test(t)||/\d\s*[x×]\s*\d/i.test(t))return null
 const m=t.match(new RegExp('^('+NUM+')\\s*(.*)$','u'));if(!m)return null
 const value=number(m[1]);if(value===null)return null
 const rest=m[2].trim();let unit=''
 if(!rest)unit=labelUnit||''
 else{const first=unitKey(rest.split(/\s+/)[0]),whole=unitKey(rest);if(KNOWN.has(whole))unit=whole;else if(KNOWN.has(first))unit=first;else if(!/\s/.test(rest)&&/^[a-zµ°ω%][a-z0-9µ°ω%\/().³²·-]{0,9}$/i.test(rest))unit=whole}
 return unit?{value,unit}:null
}
function tableRow(line){
 let cells=line.split(/\t+/).map(c=>c.trim()).filter(Boolean)
 if(cells.length<2)cells=line.trim().split(/\s{2,}/).map(c=>c.trim()).filter(Boolean)
 if(cells.length<2){const m=line.match(/^(.{1,80}\([^()]{1,12}\))\s*[:=]\s*(.+)$/);if(m)cells=[m[1].trim(),m[2].trim()]}
 if(cells.length===3&&/^[^\d\s]/.test(cells[2])&&cells[2].length<=10)cells=[cells[0],cells[1]+' '+cells[2]]
 if(cells.length!==2)return []
 const label=cells[0].replace(/\s*[:=]\s*$/,'');if(label.length>80||cells[1].length>80||!/\p{L}/u.test(label)||/^[\d.,\s+\-−±]+$/.test(label))return []
 const bracket=label.match(/\(([^()\s]{1,10})\)\s*$/),labelUnit=bracket&&KNOWN.has(unitKey(bracket[1]))?unitKey(bracket[1]):''
 const out=[];for(const part of cells[1].split(/\s+\/{1,2}\s+|;\s*|,\s+(?=[<>≤≥±+\-−]?\s?\d)/)){const v=cell(part,labelUnit);if(v)out.push({label,...v})}
 return out
}
// Every specification value in a text, once: {label, value (text), unit}. Units are compared in lower case.
function scan(text){
 const seen=new Set(),out=[],add=(label,value,unit)=>{const [val,u]=norm(value,unit),k=keyOf(label)+'|'+u+'|'+val;if(Number.isFinite(Number(val))&&!seen.has(k)){seen.add(k);out.push({label,value:val,unit:u})}}
 const body=String(text||'')
 for(const m of body.matchAll(SENTENCE)){if(RANGE.test(body.slice(m.index,m.index+m[0].length+12).replace(/^[^:=]*[:=]/,'')))continue;const n=number(m[2]);if(n!==null)add(m[1],n,unitKey(m[3]))}
 for(const line of body.split(/\r?\n/))for(const v of tableRow(line))add(v.label,v.value,v.unit)
 return out
}
const WORD=/[\p{L}\p{N}]+/gu
const words=s=>keyOf(s).match(WORD)||[]
const STOP=new Set('the a an of to in on at by for and or with from this that is are was were be been will shall must please confirm'.split(' '))
// Identifier such as P-101, PO-712, KL-834: a short letter prefix, a hyphen, digits.
const ids=text=>new Set([...keyOf(text).matchAll(/(?<![\p{L}\p{N}])([\p{L}]{1,16})-(\d+[\p{L}\p{N}]*)(?![\p{L}\p{N}-])/gu)].map(m=>m[1]+'-'+m[2]))
const wordIn=(hay,needle)=>{const h=' '+words(hay).join(' ')+' ',n=' '+words(needle).join(' ')+' ';return n.trim().length>0&&h.includes(n)}
const label=e=>e.source||e.kind
const DOC=new Set(['Knowledge','Specification'])
// ---------- Understand ----------
function assets(rows){
 const out=new Map()
 for(const r of rows){
 const key=keyOf(r.asset);if(!key)continue
 const g=out.get(key)||{key,asset:r.asset,rows:[],locations:new Set(),people:new Map(),open:0,conflicts:0,pending:0,cover:0,costs:0,lastAt:''}
 g.rows.push(r);if(r.location)g.locations.add(r.location)
 g.open+=r.brief.open.length;g.conflicts+=r.brief.conflicts.length;if(!r.accepted)g.pending++;if(r.coverRequest)g.cover++;if(r.cost)g.costs++
 for(const p of [r.creator,r.origin,r.current])g.people.set(p.id,p.name)
 for(const e of r.entries)g.people.set(e.by.id,e.by.name)
 if(r.updated>g.lastAt)g.lastAt=r.updated
 out.set(key,g)
 }
 for(const g of out.values()){
 g.status=g.conflicts?['hold','Conflicting records']:g.cover?['warn','Cover needed']:g.pending?['warn','Awaiting acceptance']:g.open?['warn',g.open+' open action'+(g.open===1?'':'s')]:['good','Current']
 g.locations=[...g.locations];g.people=[...g.people].map(([id,name])=>({id,name}))
 g.dependsOn=[...new Set(g.rows.map(r=>r.dependency).filter(Boolean))]
 }
 return [...out.values()].sort((a,b)=>(b.conflicts-a.conflicts)||(b.open-a.open)||a.asset.localeCompare(b.asset))
}
// An explicit "Depends on" field names another registered item when it quotes its identifier or its full name.
function graph(rows){
 const nodes=assets(rows),edges=[]
 for(const r of rows){
 if(!r.dependency)continue
 const from=keyOf(r.asset),tags=ids(r.dependency),opened=r.events.find(e=>e.action==='Investigation opened')||r.events[0]
 let matched=false
 for(const n of nodes){
 if(n.key===from)continue
 if(tags.has(n.key)||wordIn(r.dependency,n.asset)){edges.push({from,to:n.key,toAsset:n.asset,via:r,text:r.dependency,by:opened?.by?.name||r.creator.name,at:opened?.at||r.created});matched=true}
 }
 if(!matched)edges.push({from,to:'',toAsset:r.dependency,external:true,via:r,text:r.dependency,by:opened?.by?.name||r.creator.name,at:opened?.at||r.created})
 }
 return {nodes,edges}
}
// What else is affected if this item stops: everything that recorded a dependency on it, then on those, up to three steps.
function impact(rows,key,depth=3){
 const {edges}=graph(rows),start=keyOf(key),seen=new Set([start]),out=[]
 let frontier=[{key:start,path:[]}]
 for(let d=0;d<depth&&frontier.length;d++){
 const next=[]
 for(const f of frontier)for(const e of edges)if(e.to===f.key&&!seen.has(e.from)){
 seen.add(e.from);const item={asset:e.via.asset,key:e.from,step:d+1,path:[...f.path,e.toAsset],via:e.via,text:e.text,by:e.by,at:e.at};out.push(item);next.push({key:e.from,path:item.path})
 }
 frontier=next
 }
 return out
}
function upstream(rows,key){return graph(rows).edges.filter(e=>e.from===keyOf(key))}
// Specification lines across every record of one item, with the source of every value.
function specs(rows){
 const out=new Map()
 const add=(key,unit,val,src)=>{const k=key+' '+unit,m=out.get(k)||{key,unit,values:new Map()};const s=m.values.get(val)||[];s.push(src);m.values.set(val,s);out.set(k,m)}
 for(const r of rows){
 for(const e of r.entries)if(DOC.has(e.kind))for(const m of scan(e.text))add(keyOf(m.label),m.unit,m.value,{label:label(e),by:e.by.name,at:e.at,record:r.title,id:r.id})
 if(r.linked?.page?.excerpt)for(const m of scan(r.linked.page.excerpt)){const val=m.value,unit=m.unit;add(keyOf(m.label),unit,val,{label:'Confluence page '+r.linked.page.id+' · version '+r.linked.page.version,by:'',at:'',record:r.title,id:r.id})}
 }
 return [...out.values()].map(s=>({...s,values:[...s.values].map(([value,sources])=>({value,sources})),conflict:s.values.size>1})).sort((a,b)=>(b.conflict-a.conflict)||a.key.localeCompare(b.key))
}
// Values quoted in observations and progress notes, in time order. Recorded readings, not a historian feed.
function readings(rows){
 const out=new Map()
 for(const r of rows)for(const e of r.entries)if(e.kind==='Observation'||e.kind==='Progress')for(const m of scan(e.text)){
 const val=m.value,unit=m.unit,k=keyOf(m.label)+' '+unit,s=out.get(k)||{key:keyOf(m.label),unit,points:[]}
 s.points.push({value:Number(val),at:e.at,by:e.by.name,record:r.title,id:r.id,label:label(e)});out.set(k,s)
 }
 return [...out.values()].map(s=>{s.points.sort((a,b)=>a.at.localeCompare(b.at));const v=s.points.map(p=>p.value);return {...s,first:s.points[0],last:s.points[s.points.length-1],min:Math.min(...v),max:Math.max(...v)}}).sort((a,b)=>b.points.length-a.points.length)
}
// Compare a supplier submission against the specification lines already recorded for this item.
function checkSubmission(rows,text){
 const required=specs(rows),offered=new Map()
 for(const m of scan(text)){const val=m.value,unit=m.unit,k=keyOf(m.label)+' '+unit;const s=offered.get(k)||{key:keyOf(m.label),unit,values:new Set()};s.values.add(val);offered.set(k,s)}
 const lines=[]
 for(const s of required){
 const k=s.key+' '+s.unit,o=offered.get(k),want=s.values.map(v=>v.value)
 if(!o){lines.push({key:s.key,unit:s.unit,required:want,offered:[],verdict:'Not in submission',kind:'warn',sources:s.values});continue}
 const got=[...o.values],hit=got.filter(v=>want.includes(v))
 const verdict=!hit.length?'Deviates':s.conflict?'Matches one recorded value · records disagree':got.length>1?'Mixed values in submission':'Matches'
 lines.push({key:s.key,unit:s.unit,required:want,offered:got,verdict,kind:!hit.length?'hold':s.conflict||got.length>1?'warn':'good',sources:s.values});offered.delete(k)
 }
 for(const o of offered.values())lines.push({key:o.key,unit:o.unit,required:[],offered:[...o.values],verdict:'Not in specification',kind:'info',sources:[]})
 const counts={deviations:lines.filter(l=>l.kind==='hold').length,matches:lines.filter(l=>l.kind==='good').length,unspecified:lines.filter(l=>l.verdict==='Not in specification').length,missing:lines.filter(l=>l.verdict==='Not in submission').length}
 return {lines,counts,empty:!lines.length}
}
// ---------- Remember ----------
const ASKS=/\?|\bplease (?:confirm|advise|send|reply|let us know|respond)|\bawaiting\b|\bwaiting (?:for|on)\b|\bno (?:reply|response|answer)\b|\bchas(?:e|ed|ing)\b|\bfollow(?:ed|ing)? up\b/i
// Correspondence that asked for something and has had no later correspondence, progress or decision on the record.
function awaitingReply(rows,now=new Date()){
 const out=[]
 for(const r of rows){
 const sorted=[...r.entries].sort((a,b)=>a.at.localeCompare(b.at))
 for(const e of sorted){
 if(e.kind!=='Correspondence'||!ASKS.test(e.text))continue
 const answered=sorted.some(x=>x.at>e.at&&['Correspondence','Progress','Decision'].includes(x.kind))
 if(answered)continue
 const days=Math.max(0,Math.floor((now-Date.parse(e.at))/86400000))
 out.push({row:r,entry:e,since:e.at,days,owner:r.current.name})
 }
 }
 return out.sort((a,b)=>a.since.localeCompare(b.since))
}
const clip=(s,n=220)=>{s=String(s||'').replace(/\s+/g,' ').trim();return s.length>n?s.slice(0,n-1).trimEnd()+'…':s}
// A follow-up a person can send themselves. Memola never sends it; every line names where it came from.
function draftFollowUp(r,task,person){
 const origin=r.entries.find(e=>e.id===task.source),latest=[...r.entries].reverse().find(e=>e.kind==='Correspondence'),basis=[]
 const to=r.dependency||'the responsible contact'
 const subject=r.title+' · '+task.text
 const lines=['Hello,','','Following up on '+r.asset+(r.location?' at '+r.location:'')+': '+task.text+(task.due?' by '+task.due:'')+'.']
 if(origin){lines.push('','This was recorded on '+origin.at.slice(0,10)+' by '+origin.by.name+' ('+label(origin)+'): "'+clip(origin.text,200)+'"');basis.push({label:origin.source?origin.kind+' · '+origin.source:origin.kind,detail:origin.by.name+' · '+origin.at,id:origin.id})}
 if(latest&&latest!==origin){lines.push('','Last correspondence on '+latest.at.slice(0,10)+': "'+clip(latest.text,160)+'"');basis.push({label:latest.source?'Correspondence · '+latest.source:'Correspondence',detail:latest.by.name+' · '+latest.at,id:latest.id})}
 const refs=[r.linked?.issue?.key&&'Jira '+r.linked.issue.key,r.linked?.page&&'Confluence page '+r.linked.page.id+' (version '+r.linked.page.version+')'].filter(Boolean)
 if(refs.length){lines.push('','Reference: '+refs.join(' · '));basis.push({label:'Linked sources',detail:refs.join(' · ')})}
 lines.push('','Could you confirm'+(task.due?' before '+task.due:'')+'? Please reply to me directly.','','Thanks,',person.name)
 basis.push({label:'Open action',detail:task.text+(task.due?' · due '+task.due:'')+' · recorded by '+task.by.name+' · '+task.at,id:task.id})
 basis.push({label:'Record',detail:r.title+' · '+r.asset+' · current owner '+r.current.name})
 return {to,subject,body:lines.join('\n'),basis}
}
// Where in an imported transcript a promise was said. Looks for WebVTT cues (hh:mm:ss.mmm --> hh:mm:ss.mmm).
function cueFor(entry,task){
 if(!entry||!task)return null
 const cues=[...String(entry.text).matchAll(/(\d{1,2}:\d\d(?::\d\d)?(?:\.\d{1,3})?)\s*-->\s*\d{1,2}:\d\d(?::\d\d)?(?:\.\d{1,3})?[^\n]*\n([\s\S]*?)(?=\n\s*\n|\n\d{1,2}:\d\d|$)/g)].map(m=>({start:m[1],text:m[2].replace(/\s+/g,' ').trim()}))
 if(!cues.length)return null
 const wanted=words(task.text).filter(w=>w.length>2&&!STOP.has(w))
 let best=null,score=1
 for(const c of cues){const have=new Set(words(c.text));const n=wanted.filter(w=>have.has(w)).length;if(n>score){score=n;best=c}}
 return best?{...best,label:label(entry)}:null
}
// Work or purchases already in hand on another record: the same open action under one item, or one reference quoted by two records.
function duplicates(rows){
 const out=[],seenAct=new Map(),seenRef=new Map()
 for(const r of rows){
 for(const t of r.tasks)if(!t.done){const k=keyOf(r.asset)+'|'+keyOf(t.text);const l=seenAct.get(k)||[];l.push({row:r,task:t});seenAct.set(k,l)}
 const refs=new Set();for(const t of r.tasks)for(const id of ids(t.text))refs.add(id);for(const e of r.entries)if(e.kind==='Correspondence'||e.kind==='Decision'||e.kind==='Progress')for(const id of ids(e.text))refs.add(id)
 for(const id of refs){if(id===keyOf(r.asset))continue;const l=seenRef.get(id)||[];l.push(r);seenRef.set(id,l)}
 }
 for(const [k,l] of seenAct)if(l.length>1)out.push({kind:'action',ref:l[0].task.text,asset:l[0].row.asset,rows:l.map(x=>x.row)})
 // A reference shared only by records already paired above adds nothing; report it once.
 for(const [id,l] of seenRef)if(l.length>1&&!out.some(d=>l.every(r=>d.rows.includes(r))))out.push({kind:'reference',ref:id.toUpperCase(),asset:'',rows:l})
 return out
}
// A person's own saved activity, grouped the way a day is remembered. Only what was saved here; nothing captured.
function activity(rows,personId,now=new Date()){
 const start=new Date(now);start.setHours(0,0,0,0)
 const d0=start.getTime(),d7=d0-7*86400000,d30=d0-30*86400000
 const items=[]
 for(const r of rows){
 for(const e of r.entries)if(e.by.id===personId)items.push({at:e.at,what:e.source?e.kind+' · '+e.source:e.kind,detail:clip(e.text,110),row:r,act:'evidence',id:e.id})
 for(const t of r.tasks){if(t.by.id===personId)items.push({at:t.at,what:'Promised · '+t.text,detail:t.due?'Due '+t.due:'No deadline',row:r,act:'open',id:r.id});if(t.changedBy?.id===personId&&t.changedAt)items.push({at:t.changedAt,what:(t.done?'Completed · ':'Reopened · ')+t.text,detail:'',row:r,act:'open',id:r.id})}
 for(const e of r.events)if(e.by.id===personId&&!/ added$|^Commitment recorded$|^Completed · |^Reopened · /.test(e.action))items.push({at:e.at,what:e.action,detail:'',row:r,act:'open',id:r.id})
 }
 items.sort((a,b)=>b.at.localeCompare(a.at))
 const groups=[['Today',[]],['Previous 7 days',[]],['Previous 30 days',[]],['Earlier',[]]]
 for(const i of items){const t=Date.parse(i.at);(t>=d0?groups[0]:t>=d7?groups[1]:t>=d30?groups[2]:groups[3])[1].push(i)}
 return {items,groups:groups.filter(g=>g[1].length)}
}
module.exports={assets,graph,impact,upstream,specs,readings,checkSubmission,awaitingReply,draftFollowUp,cueFor,duplicates,activity,ids,keyOf,SPEC,scan,number}
