let W=9,H=11;
function motif(MAX=6){
  const g=[...Array(H)].map(()=>Array(W).fill(0));
  g[0][0]=1;
  for(let c=1;c<W;c+=2)g[0][c]=1;
  for(let r=1;r<H;r+=2)g[r][0]=1;
  const ok=(r,c)=>r>0&&c>0&&!g[r][c]&&!(r>1&&g[r-1][c])&&!(c>1&&g[r][c-1])&&!(g[r+1]||[])[c]&&!g[r][c+1];
  for(let n=0;n<60;n++){
    const long=slots(g).filter(s=>s.cells.length>MAX);
    if(!long.length)return g;
    const a=long[Math.random()*long.length|0].cells.slice(1,-1).filter(([r,c])=>ok(r,c));
    if(!a.length)return null;
    const[r,c]=a[Math.random()*a.length|0];g[r][c]=1;
  }
}
function slots(g){
  const out=[];
  for(const d of [0,1])for(let i=0;i<(d?W:H);i++){
    let run=[];
    for(let j=0;j<=(d?H:W);j++){
      const r=d?j:i,c=d?i:j;
      if(r<H&&c<W&&!g[r][c])run.push([r,c]);
      else{
        if(run.length>1){
          const[y,x]=run[0];
          const k=d?(y>0?[y-1,x]:[y,x-1]):(x>0?[y,x-1]:[y-1,x]);
          out.push({d,cells:run,clue:k});
        }
        run=[];
      }
    }
  }
  return out;
}
function indexer(dico,interdits){
  const L={};
  for(const w in dico){
    if(w.length>2&&interdits.has(w))continue;
    (L[w.length]||(L[w.length]={mots:[]})).mots.push(w);
  }
  for(const n in L){
    const o=L[n],N=o.mots.length+31>>5;
    o.bits=[...Array(+n)].map(()=>({}));
    o.mots.forEach((w,i)=>{for(let p=0;p<n;p++)(o.bits[p][w[p]]||(o.bits[p][w[p]]=new Uint32Array(N)))[i>>5]|=1<<(i&31)});
    o.tout=new Uint32Array(N);
    o.mots.forEach((w,i)=>o.tout[i>>5]|=1<<(i&31));
  }
  return L;
}
function liste(b){
  const a=[];
  for(let k=0;k<b.length;k++)for(let v=b[k];v;v&=v-1)a.push(k*32+31-Math.clz32(v&-v));
  return a;
}
const GEN=['Capitale','Prénom','Romancier','Commune française'];
function fusion(base,txt){
  const d={},f={...base.f};
  for(const w in base.d)d[w]=[...base.d[w]];
  for(const l of (txt||'').split(/\r?\n/)){
    const m=l.match(/^\s*([A-Z]{2,13})\s*:\s*(.+?)(?:\s*\|(\d+))?\s*$/);
    if(!m||m[2].length>24||m[2]=='Pas de définition')continue;
    const[,w,c,n]=m,a=d[w]||(d[w]=[]);
    if(!a.includes(c))a.push(c);
    f[w]|=n===undefined?1:+n;
  }
  return{d,f};
}
const TH={
animaux:'oiseau|poisson|mammifère|animal|insecte|serpent|singe|rongeur|reptile|félin|chien|cheval|mollusque|crustacé|rapace|bovin',
nature:'plante|arbre|arbuste|fleur|champignon|herbe|feuille|forêt|rivière|fleuve|mont|roche|pierre|vent|graine|bois',
cuisine:'plat|fromage|sauce|boisson|gâteau|fruit|légume|vin|mets|pâtisserie|épice|condiment|soupe|repas|viande|céréale|aromat[a-z]+',
mer:'mer|marine?|marins?|bateau|navire|voile|mât|port|marée|algue|poisson|cordage|embarcation|pêche',
arts:'musique|musical|instrument|chant|danse|peinture|peintre|poème|poésie|théâtre|film|roman|sculpt[a-zé]+|opéra',
batiment:'maçon[a-z]*|mur|toit|charpente|construction|pièce de bois|plâtre|pierre|ciment|poutre|bâtiment|voûte|menuisier'};
const motif_th=t=>new RegExp('(^|[^a-zà-ÿœ])('+TH[t]+')s?($|[^a-zà-ÿœ])','i');
function remplir(g,L,pref=()=>false,vague=()=>false){
  const S=slots(g),cells={};
  S.forEach((s,i)=>s.cells.forEach(([r,c],p)=>(cells[r*W+c]||(cells[r*W+c]=[])).push([i,p])));
  for(let r=0;r<H;r++)for(let c=0;c<W;c++){
    if(!g[r][c]&&!cells[r*W+c])return null;
    if(g[r][c]&&(r||c)&&!S.some(s=>s.clue[0]==r&&s.clue[1]==c))return null;
  }
  const dom=S.map(s=>L[s.cells.length]&&L[s.cells.length].tout);
  if(dom.some(d=>!d))return null;
  const mot=Array(S.length),pris=new Set();
  let budget=1500;
  function pas(n){
    if(n==S.length)return true;
    if(--budget<0)return false;
    let best=-1,min;
    for(let i=0;i<S.length;i++)if(!mot[i]){
      let k=0;for(let v of dom[i])for(;v;v&=v-1)k++;
      if(!k)return false;
      if(best<0||k<min){best=i;min=k}
    }
    const cand=liste(dom[best]);
    const M=L[S[best].cells.length].mots;
    for(let t=0;t<8&&cand.length;t++){
      const p=Math.random()<.85?cand.filter(k=>pref(M[k])):[],src=p.length?p:cand;
      const w=M[src[Math.random()*src.length|0]];cand.splice(cand.indexOf(M.indexOf(w)),1);
      if(pris.has(w)||(vague(w)&&[...pris].filter(vague).length>=2))continue;
      const save=[];let ok=true;
      mot[best]=w;pris.add(w);
      S[best].cells.forEach(([r,c],p)=>{
        for(const[j,q] of cells[r*W+c])if(ok&&j!=best&&!mot[j]){
          const m=L[S[j].cells.length].bits[q][w[p]];
          save.push([j,dom[j]]);
          const nv=m?dom[j].map((v,k)=>v&m[k]):dom[j].map(()=>0);
          dom[j]=nv;ok=nv.some(v=>v);
        }
      });
      if(ok&&pas(n+1))return true;
      for(let k=save.length-1;k>=0;k--)dom[save[k][0]]=save[k][1];
      mot[best]=undefined;pris.delete(w);
      if(budget<0)break;
    }
    return false;
  }
  return pas(0)?S.map((s,i)=>({...s,mot:mot[i]})):null;
}
function generer(data,interdits,niv='moyen',theme=0,l=9,h=11,max=20000){
  W=l;H=h;
  const dico=data.d,f=data.f,garde={};
  for(const w in dico)if(niv=='difficile'||w.length<4||f[w]&1)garde[w]=dico[w];
  const re=TH[theme]&&motif_th(theme),sujet=re&&new Set(Object.keys(dico).filter(w=>dico[w].some(c=>re.test(c))));
  const pref=w=>sujet?sujet.has(w):theme?f[w]&theme:niv=='facile'?f[w]&16:niv=='difficile'&&!(f[w]&1);
  const L=indexer(garde,interdits),fin=Date.now()+max;
  while(Date.now()<fin){
    const g=motif();if(!g)continue;
    const m=remplir(g,L,pref,w=>dico[w].every(c=>GEN.includes(c)));if(!m)continue;
    for(const s of m){const d=dico[s.mot];const e=re?d.filter(c=>re.test(c)):[],src=e.length?e:d;s.def=src[Math.random()*src.length|0]}
    return{g,mots:m};
  }
}
if(typeof module!='undefined')module.exports={generer,fusion};
else onmessage=e=>postMessage(generer(fusion(e.data.dico,e.data.imp),new Set(e.data.interdits),e.data.niv,e.data.theme,e.data.l,e.data.h)||null);
