// Measures Memola's specification reader and offer check on real public datasheets.
// node measure.cjs <dev|final> [--misses]
// Key = the manufacturer's own table, transcribed by a separate collector (datasheets/*/NN.key.json).
const fs=require('fs'),path=require('path'),R=__dirname,set=process.argv[2]||'dev'
const insightPath=process.argv[3]&&!process.argv[3].startsWith('--')?path.resolve(process.argv[3]):path.join(R,'reader.js'),showMisses=process.argv.includes('--misses')
const insight=require(insightPath),dir=path.join(R,'datasheets',set)
const keyOf=t=>String(t??'').toLowerCase().normalize('NFKC').replace(/\s+/g,' ').trim()
const num=v=>{const n=Number(String(v).replace(/,/g,''));return Number.isFinite(n)?n:null}
const row=(text,name)=>[{id:name,title:name,entries:[{kind:'Specification',text,by:{name:'collector'},at:'2026-12-22T00:00:00Z',source:name}]}]
const read=text=>insight.specs(row(text,'doc')).flatMap(s=>s.values.map(v=>({label:s.key,unit:s.unit,value:Number(v.value)})))
// A reading matches a key row when the label is the same text, the number is the same and the unit is the same (after Memola's own unit normalisation of the key's unit, e.g. kPa to bar).
// The key's own value and unit go through the same reader (as a table row), so 0,5 kg, 3/4 in and ±10 % are compared as numbers.
const normKey=k=>{const m=read('x\t'+k.value+' '+k.unit)[0]||read('x: '+String(k.value).replace(/,/g,'')+' '+k.unit)[0];return m?{unit:m.unit,value:m.value}:{unit:keyOf(k.unit),value:num(k.value)}}
const same=(got,k)=>{const n=normKey(k);return keyOf(got.label)===keyOf(k.label)&&n.value!==null&&Math.abs(got.value-n.value)<1e-9&&got.unit===n.unit}
const docs=fs.readdirSync(dir).filter(f=>/^\d+b?\.txt$/.test(f)).sort()
let T={single:0,foundSingle:0,multi:0,foundMulti:0,range:0,got:0,right:0}
console.log('set',set,'· reader',path.relative(R,insightPath),'·',docs.length,'documents')
for(const f of docs){
 const text=fs.readFileSync(path.join(dir,f),'utf8'),key=JSON.parse(fs.readFileSync(path.join(dir,f.replace('.txt','.key.json')),'utf8')),got=read(text)
 const single=key.filter(k=>k.form==='single'),multi=key.filter(k=>k.form==='multi'),range=key.filter(k=>k.form==='range')
 const fs1=single.filter(k=>got.some(g=>same(g,k))),fm=multi.filter(k=>got.some(g=>same(g,k))),right=got.filter(g=>key.some(k=>k.form!=='range'&&same(g,k)))
 T.single+=single.length;T.foundSingle+=fs1.length;T.multi+=multi.length;T.foundMulti+=fm.length;T.range+=range.length;T.got+=got.length;T.right+=right.length
 console.log(f.padEnd(8),'single rows',String(fs1.length).padStart(3)+'/'+String(single.length).padEnd(3),'multi',fm.length+'/'+multi.length,'ranges in key',range.length,'· Memola read',got.length,'of which correct',right.length)
 if(showMisses){for(const k of single.filter(k=>!fs1.includes(k)).slice(0,40))console.log('   missed:',JSON.stringify([k.label,k.value,k.unit]));for(const g of got.filter(g=>!right.includes(g)).slice(0,20))console.log('   wrong :',JSON.stringify([g.label,g.value,g.unit]))}
}
const pct=(a,b)=>b?Math.round(a/b*100)+'%':'n/a'
console.log('TOTAL single-value rows found',T.foundSingle+'/'+T.single,pct(T.foundSingle,T.single),'· multi-value pairs found',T.foundMulti+'/'+T.multi,'· readings correct',T.right+'/'+T.got,pct(T.right,T.got),'· range rows in key (not expected)',T.range)
// Offer check on real sibling models: NN is recorded as the specification, NNb is checked as the offer.
const pairs=docs.filter(f=>/b\.txt$/.test(f));if(pairs.length){let P={differ:0,flagged:0,same:0,passed:0,falseDev:0,falsePass:0}
 for(const fb of pairs){const fa=fb.replace('b.txt','.txt'),ka=JSON.parse(fs.readFileSync(path.join(dir,fa.replace('.txt','.key.json')),'utf8')).filter(k=>k.form==='single'),kb=JSON.parse(fs.readFileSync(path.join(dir,fb.replace('.txt','.key.json')),'utf8')).filter(k=>k.form==='single')
  const res=insight.checkSubmission(row(fs.readFileSync(path.join(dir,fa),'utf8'),fa),fs.readFileSync(path.join(dir,fb),'utf8'))
  let d=0,fl=0,s=0,pa=0,fd=0,fp=0
  for(const a of ka){const b=kb.find(b=>keyOf(b.label)===keyOf(a.label)&&keyOf(b.unit)===keyOf(a.unit));if(!b)continue;const differs=num(a.value)!==num(b.value),n=normKey(a),line=res.lines.find(l=>l.key===keyOf(a.label)&&l.unit===n.unit),v=line?.verdict||'not checked'
   if(differs){d++;if(v==='Deviates')fl++;if(v==='Matches')fp++}else{s++;if(v==='Matches')pa++;if(v==='Deviates')fd++}}
  P.differ+=d;P.flagged+=fl;P.same+=s;P.passed+=pa;P.falseDev+=fd;P.falsePass+=fp
  console.log('offer',fa,'vs',fb,'· parameters that really differ',d,'flagged as deviations',fl,'· really identical',s,'reported as matching',pa,'· wrongly flagged',fd,'· wrongly passed',fp)}
 console.log('OFFER TOTAL really differ',P.differ,'flagged',P.flagged,pct(P.flagged,P.differ),'· really identical',P.same,'matched',P.passed,pct(P.passed,P.same),'· wrongly flagged',P.falseDev,'· wrongly passed',P.falsePass)}
