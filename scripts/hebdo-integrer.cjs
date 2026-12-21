// Lancé depuis la racine du dépôt du site (onediff) : node <ce fichier> <dossier knowledge/raw/aoe4 de savoir-videos> [write]
// Régénère src/games/aoe4/data/video-insights.json à partir de tous les lots ; sans « write » il compare seulement.
const fs=require('fs');
const [src,mode]=process.argv.slice(2);
const py=fs.readFileSync('scripts/aoe4-video-insights.py','utf8');
const dict=n=>eval('('+py.match(new RegExp(n+' = (\\{[\\s\\S]*?\\})\\r?\\n'))[1]+')');
const CIVS=Object.assign(dict('CIVS'),{'ayyubides':'ayyubids','ayyubide':'ayyubids','ayyoubide':'ayyubids','ayyubid':'ayyubids'}),TOPICS=dict('TOPICS'),KT=dict('KIND_TOPIC');
const norm=s=>s.toLowerCase().normalize('NFD').replace(/\p{Mn}/gu,'');
const civsIn=text=>{const t=' '+norm(text)+' ',o=[];for(const[k,s]of Object.entries(CIVS))if(new RegExp('(?<![a-z])'+k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![a-z])').test(t)&&!o.includes(s))o.push(s);return o};
const titles=JSON.parse(fs.readFileSync('scripts/aoe4-video-titles-en.json','utf8'));
const path='src/games/aoe4/data/video-insights.json';
const main=JSON.parse(fs.readFileSync(path,'utf8'));
let raw=[];for(const f of fs.readdirSync(src).filter(f=>f.endsWith('.json')).sort())raw.push(...JSON.parse(fs.readFileSync(src+'/'+f,'utf8')));
const ins=[],videos=new Map(),n={};
for(const e of raw){
 if(JSON.stringify(e).toLowerCase().includes('incertain')||e.verif==='douteux')continue;
 let target=[],before=[];const cx=norm((e.context&&e.context.trim())?e.context:e.title);const m=cx.match(/\b(contre|face aux?|face a|vs)\b(.*)/);
 if(m){target=civsIn(m[2].split(/[,;(]/)[0]);before=civsIn(cx.slice(0,m.index));}
 let vs=[],civs=[];
 if(target.length){vs=target;civs=before.filter(c=>!target.includes(c)).slice(0,1);}
 else{civs=civsIn(e.context??'').slice(0,3);if(!civs.length)civs=civsIn((e.tags??[]).join(' '))}
 const topics=[...new Set([...(e.tags??[]).map(t=>TOPICS[norm(t)]).filter(Boolean),...(KT[e.kind]?[KT[e.kind]]:[])])].sort();
 let fr=e.fr.trim();const en=e.en.trim();if(e.steps?.length)fr+=' '+e.steps.join(' → ');
 const v=e.video;n[v]=(n[v]??0)+1;const id=v+'-c'+String(n[v]).padStart(2,'0');
 const link='https://www.youtube.com/watch?v='+v;
 ins.push({id,video:v,link,who:e.channel,kind:'creator',topics,civs,vs,map:null,fr:e.title+'. '+fr,en:id in titles?titles[id]+'. '+en:en,level:e.level??null});
 videos.set(v,{id:v,url:link,title:e.channel,streamed:'',channel:e.channel});
}
// compare with what main already holds
const byFr=new Map(ins.map(i=>[i.video+'|'+i.fr,i]));
const byId=new Map(ins.map(i=>[i.id,i]));
let same=0,idOnly=0,lost=[],moved=0;
for(const o of main.insights){const g=byId.get(o.id);if(g&&JSON.stringify(g)===JSON.stringify(o))same++;else{const h=byFr.get(o.video+'|'+o.fr);if(h){moved++}else lost.push(o)}}
console.log({raw:raw.length,out:ins.length,videos:videos.size,main:main.insights.length,same,moved,lost:lost.length});
for(const o of lost.slice(0,4))console.log('MAIN',JSON.stringify(o),'\nNEW ',JSON.stringify(byId.get(o.id)));
const seen=new Set();let dup=0;for(const i of ins){const k=norm(i.fr);if(seen.has(k))dup++;seen.add(k)}
console.log('exact dup fr',dup,'prefix check', main.insights.every((o,i)=>ins[i]&&ins[i].id===o.id));
if(mode==='write'){
 const out={meta:{generated:new Date().toISOString().slice(0,10),source:'branche savoir-videos, knowledge/raw/aoe4',count:ins.length},videos:[...videos.values()],insights:ins};
 fs.writeFileSync(path,JSON.stringify(out,null,1).replace(/^ +/gm,''));
}
