/* Simulator 3D (Three.js): multimeter, LCR, dan alat ukur lain di beranda. */
const T=THREE,$=s=>document.querySelector(s),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),V3=(x,y,z)=>new T.Vector3(x,y,z),PI=Math.PI;
const cv=$('#c'),R=new T.WebGLRenderer({canvas:cv,antialias:true});R.setPixelRatio(Math.min(devicePixelRatio,2));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const M=(c,o)=>new T.MeshStandardMaterial({color:c,roughness:.5,metalness:.1,...o});
const mesh=(g,m,p,x,y,z)=>{const o=new T.Mesh(g,m);o.position.set(x||0,y||0,z||0);o.castShadow=o.receiveShadow=true;p&&p.add(o);return o};
const CT=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const rr=(g,x,y,w,h,r,f)=>{g.fillStyle=f;g.beginPath();g.roundRect?g.roundRect(x,y,w,h,r):g.rect(x,y,w,h);g.fill()};
const tx=(g,s,x,y,f,c,al)=>{g.font=f;g.fillStyle=c;g.textAlign=al||'center';g.fillText(s,x,y)};
function fmt(v,u){for(const[s,x]of[[1e6,'M'],[1e3,'k'],[1,''],[1e-3,'m'],[1e-6,'µ'],[1e-9,'n'],[1e-12,'p']])if(v>=s*.9995)return(v/s).toPrecision(4)+' '+x+u;return'0.000 '+u}
const sh=(v,u)=>fmt(v,u).replace(/\.?0+ /,' ').replace(' ','');
const CC=['#000','#8b4513','#e00','#f80','#ee0','#080','#00c','#808','#888','#fff'];
const bands=v=>{const e=Math.floor(Math.log10(v)),d=Math.round(v/10**(e-1));return[CC[Math.floor(d/10)],CC[d%10],CC[e-1]]};
const dark=matchMedia('(prefers-color-scheme:dark)').matches;
let S,SC,cam={th:0,ph:.95,d:19,t:V3(0,0,1),go:null},CAM=new T.PerspectiveCamera(40,1,.1,200),cur,last=0;

/* ---------- efek suara: 2 file dibuat dengan Python (buat_aset.py) ---------- */
/* Lokasi folder suara DIHITUNG DARI LOKASI FILE JS INI (bukan dari HTML). Ubah '../assets/audio/' sesuai susunan folder Anda. */
const SFX_DIR=document.currentScript?new URL('../assets/audio/',document.currentScript.src).href:'assets/audio/';
const SFX={salah:new Audio(SFX_DIR+'salah.wav'),benar:new Audio(SFX_DIR+'benar.wav')};
Object.values(SFX).forEach(a=>a.preload='auto');
/* suara klik knop: 4 salinan bergiliran supaya putaran cepat tidak saling memotong */
const KLIK=[0,1,2,3].map(()=>new Audio(SFX_DIR+'klik.wav')),klikN=[0];
function sfxKlik(){const a=KLIK[klikN[0]++%KLIK.length];a.currentTime=0;a.play().catch(()=>{})}
let sfxLast=null;
function sfxCheck(){
 if(!S||S.probes.length<2){sfxLast=null;return}             /* alat tanpa probe (mis. tang ampere): tanpa suara */
 const[a,b]=S.probes.map(p=>p.pin),msg=S.msg||'',
  salah=pdist()<.9||(a&&a===b)||/singkat|Bahaya|terbalik|yang sama/.test(msg);
 const st=salah?'salah':(a&&b?'benar':null);              /* benar = dua probe di dua titik rangkaian yang berbeda */
 if(st&&st!==sfxLast){const s=SFX[st];s.currentTime=0;s.play().catch(()=>{})}   /* bunyi hanya saat status berubah */
 sfxLast=st}

/* ---------- input ---------- */
const ray=new T.Raycaster,mouse=new T.Vector2,ptrs=new Map;let act=null,pinch=0;
const ndc=e=>{const r=cv.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(mouse,CAM)};
const onPlane=y=>{const p=V3(0,0,0);return ray.ray.intersectPlane(new T.Plane(V3(0,1,0),-y),p)?p:null};
const pd=()=>{const a=[...ptrs.values()];return Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)};
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(ptrs.size==2){act=null;pinch=pd();return}
 ndc(e);if(S.wm){const c=S.items.flatMap(i=>i.pins).map(p=>[p,ray.ray.distanceToPoint(pinW(p))]).sort((x,y)=>x[1]-y[1])[0];if(c&&c[1]<.7){wireTap(c[0]);act=null;return}}
 const h=ray.intersectObjects(S.pick,true)[0];let o=h&&h.object;while(o&&!o.userData.h)o=o.parent;
 if(o){const k=o.userData.h;act={h:k,m:0,tx:0};k.down&&k.down();if(k.py!=null){const p=onPlane(k.py);act.off=p?k.obj.position.clone().sub(p):V3(0,0,0)}}else act={orb:1,m:0}};
cv.onpointermove=e=>{const p=ptrs.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
 if(ptrs.size==2){const d=pd();cam.d=cl(cam.d*pinch/d,6,45);pinch=d;return}
 if(!act)return;act.m+=Math.abs(dx)+Math.abs(dy);act.tx+=dx;
 if(act.orb){cam.go=null;cam.th-=dx*.007;cam.ph=cl(cam.ph-dy*.006,.15,1.5);return}
 const h=act.h;if(h.py!=null){ndc(e);const q=onPlane(h.py);if(q){q.add(act.off);h.obj.position.x=cl(q.x,h.bx[0],h.bx[1]);h.obj.position.z=cl(q.z,h.bz[0],h.bz[1]);h.moved&&h.moved()}}else h.move&&h.move(act.tx)};
cv.onpointerup=cv.onpointercancel=e=>{ptrs.delete(e.pointerId);if(act&&act.h){const h=act.h;h.up&&h.up(act.m);if(act.m<8&&h.tap)h.tap()}act=null};
cv.addEventListener('wheel',e=>{e.preventDefault();cam.d=cl(cam.d*(1+e.deltaY*.001),6,45)},{passive:false});

/* ---------- helpers 3D ---------- */
function label(txt,w){const c=CT(w||256,64),t=new T.CanvasTexture(c),s=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:false}));s.renderOrder=9;s.userData={c,t};s.scale.set((w||256)/100,.64,1);lab(s,txt);return s}
function lab(s,txt){const{c,t}=s.userData,g=c.getContext('2d');g.clearRect(0,0,c.width,64);rr(g,2,8,c.width-4,48,14,'rgba(255,255,255,.88)');tx(g,txt,c.width/2,43,'600 28px sans-serif','#13232b');t.needsUpdate=true}
function mkKnob(par,x,y,z,r,angs,i0,cb){const g=new T.Group,rot=new T.Group;g.position.set(x,y,z);par.add(g);g.add(rot);
 mesh(new T.CylinderGeometry(r,r*1.06,.45,28),M('#1b1c20',{roughness:.35}),rot,0,.22,0);mesh(new T.CylinderGeometry(r*.72,r*.72,.12,28),M('#2e3138'),rot,0,.48,0);
 mesh(new T.BoxGeometry(r*.18,.1,r*.8),M('#ff8a3d',{emissive:'#7a3510'}),rot,0,.55,-r*.45);
 const h={i:i0,tap(){this.set((this.i+1)%angs.length)},down(){this.i0=this.i},move(t){const n=cl(this.i0+Math.round(t/26),0,angs.length-1);n!=this.i&&this.set(n)},set(n){if(n!=this.i)sfxKlik();this.i=n;g.userData.ta=angs[n];cb(n)}};
 g.userData={h,rot,ca:angs[i0],ta:angs[i0]};h.set(i0);S.pick.push(g);S.knobs.push(g);return g}
function mkBtn(par,x,y,z,w,d,fn){const b=mesh(new T.BoxGeometry(w,.3,d),M('#232a33'),par,x,y+.15,z);b.userData.h={tap(){b.position.y-=.12;setTimeout(()=>b.position.y+=.12,140);fn()}};S.pick.push(b)}
function jack(par,x,y,z,col){const g=mesh(new T.CylinderGeometry(.36,.36,.3,20),M('#0b0b0d'),par,x,y+.15,z);mesh(new T.TorusGeometry(.4,.07,8,24).rotateX(PI/2),M(col,{emissive:col,emissiveIntensity:.25}),par,x,y+.3,z);return V3(par.position.x+x,y+.6,par.position.z+z)}
function setSel(it){S.sel=it;$('#selc').hidden=!it;it&&($('#seln').textContent='Dipilih: '+it.lb)}
function addItem(sp,x,z){const g=new T.Group,t=sp.t,v=sp.v,it={g,sp,pins:[]};g.position.set(x,0,z);SC.add(g);let ph=.55,px=2.2,ks=['a','b'],lb;
 const lead=(a,b)=>mesh(new T.CylinderGeometry(.06,.06,b-a,8).rotateZ(PI/2),M('#cfd3da',{metalness:.8,roughness:.3}),g,(a+b)/2,ph,0);
 const cyl=(r,l,c,xx,y,o)=>mesh(new T.CylinderGeometry(r,r,l,24).rotateZ(PI/2),M(c,o),g,xx,y==null?ph:y,0);
 if(t=='R'){lead(-2.2,2.2);cyl(.34,1.6,'#dcc08e');bands(v).forEach((c,i)=>cyl(.355,.13,c,-.55+i*.3));cyl(.355,.13,'#d4af37',.6);lb=sp.n||sh(v,'Ω')}
 if(t=='C'){lead(-2.2,2.2);if(v<1e-6)mesh(new T.CylinderGeometry(.7,.7,.22,28).rotateX(PI/2),M('#e9a23b'),g,0,.95,0);else{cyl(.55,1.7,'#1f4e8c');cyl(.565,.35,'#c9d3e0',-.7)}lb=sh(v,'F')}
 if(t=='L'){lead(-2.2,2.2);cyl(.3,1.8,'#7a4a1c');for(let i=-3;i<=3;i++)mesh(new T.TorusGeometry(.42,.1,8,20).rotateY(PI/2),M('#c4782c',{metalness:.6}),g,i*.24,ph,0);lb=sh(v,'H')}
 if(t=='B'){ks=['-','+'];if(v>5){lead(-2.2,-1.1);lead(1.1,2.2);mesh(new T.BoxGeometry(2.2,1.1,1.4),M('#2a2a2a'),g,0,.55,0);mesh(new T.BoxGeometry(2.2,.1,1.4),M('#d4af37'),g,0,1.1,0)}else{lead(-2.2,-1.3);lead(1.3,2.2);cyl(.5,2.6,'#2f7d46');cyl(.2,.25,'#d4af37',1.4)}lb=sp.n||('Baterai '+v+' V'+(sp.rs?' + R '+sh(sp.rs,'Ω'):''))}
 if(t=='AC'){px=1;ph=.95;ks=['L','N'];mesh(new T.BoxGeometry(2.9,.9,2.3),M('#e8e4d8'),g,0,.45,0);[-1,1].forEach(a=>mesh(new T.CylinderGeometry(.22,.22,.04,16),M('#222'),g,a,.92,0));lb='Stop kontak 220 V~'}
 if(t=='LD'){const a=AP[sp.a];px=1.8;ph=.5;lead(-1.8,-.8);lead(.8,1.8);ldModel(it,a);lb=a.n}
 [-px,px].forEach((dx,i)=>{const mt=M('#ffd54a',{emissive:'#a07a00'}),m=mesh(new T.TorusGeometry(.32,.07,8,20).rotateX(PI/2),mt,g,dx,ph,0);m.castShadow=false;it.pins.push({it,dx,y:ph,k:ks[i],mt})});
 it.lb=lb;const sp2=label(lb);sp2.position.set(0,t=='LD'?3.9:2.1,0);g.add(sp2);
 g.userData.h={obj:g,py:0,bx:S.ibx||[-8,8],bz:S.ibz||[3.4,9.8],down(){setSel(it)},moved(){S.wires.forEach(wireUpd);S.probes.forEach(p=>p.sync());S.dirty=1;S.upd()}};S.pick.push(g);S.items.push(it)}
function delSel(){const it=S.sel;if(!it)return;if(it.isW){dropWires(w=>w===it);setSel(null);S.dirty=1;S.upd();return}dropWires(w=>w.a.it===it||w.b.it===it);SC.remove(it.g);S.pick=S.pick.filter(o=>o!==it.g);S.items=S.items.filter(o=>o!==it);S.probes.forEach(p=>{if(p.pin&&p.pin.it===it)p.pin=null});setSel(null);S.dirty=1;S.upd()}
function mkProbe(col,jp,x,z){const g=new T.Group,P={g,pin:null};
 mesh(new T.ConeGeometry(.09,.8,10).rotateX(PI),M('#d8dde2',{metalness:.9,roughness:.25}),g,0,.4,0);mesh(new T.CylinderGeometry(.2,.17,.5,14),M('#ddd'),g,0,1.05,0);mesh(new T.CylinderGeometry(.17,.17,2,14),M(col,{roughness:.4}),g,0,2.2,0);
 g.rotation.x=-.5;g.position.set(x,.4,z);SC.add(g);
 const cm=new T.Mesh(new T.BufferGeometry,M(col==='#222'?'#1b1b1b':col,{roughness:.6}));cm.castShadow=true;SC.add(cm);P.cm=cm;P.jp=jp;
 P.sync=()=>{if(P.pin){const p=P.pin;g.position.set(p.it.g.position.x+p.dx,p.y,p.it.g.position.z)}};
 P.cab=()=>{P.sync();g.updateMatrixWorld(true);const e=g.localToWorld(V3(0,3.2,0)),a=V3(jp.x,jp.y+.8,jp.z),m1=a.clone().lerp(e,.4),m2=a.clone().lerp(e,.75);m1.y=.3;m2.y=.35;
  cm.geometry.dispose();cm.geometry=new T.TubeGeometry(new T.CatmullRomCurve3([jp.clone(),a,m1,m2,e]),32,.08,6)};
 g.userData.h={obj:g,py:.4,bx:[-9.5,9.5],bz:[1.9,10.5],moved(){P.pin=null;S.dirty=1;S.upd()},up(){let b=null,d=1.2;S.items.forEach(it=>it.pins.forEach(p=>{const e=Math.hypot(it.g.position.x+p.dx-g.position.x,it.g.position.z-g.position.z);if(e<d){d=e;b=p}}));P.pin=b;S.dirty=1;S.upd()}};
 S.pick.push(g);S.probes.push(P);P.cab()}
const pdist=()=>S.probes[0].g.position.distanceTo(S.probes[1].g.position);

/* ---------- Solver rangkaian: analisis nodal kompleks (DC: w=0, AC: w=2π·50) ---------- */
/* tiap kaki komponen = satu simpul; kabel = hambatan 0,2 mΩ; baterai = sumber + hambatan dalam 0,5 Ω; stop kontak = sumber AC + impedansi saluran 0,6 Ω */
const W50=2*PI*50,RW=2e-4;
function ldZ(q,rt){const a=AP[q.a];let m=1,pf=a.pf;if(a.w=='l'){const e=Math.exp(-rt/.9);m=1+3.2*e;pf=a.pf*(1-.35*e)}const z=220*220*pf/(a.p*m),ph=Math.acos(pf);return[z*Math.cos(ph),z*Math.sin(ph)]}
function csolve(Ar,Ai,br,bi,N){const vr=Float64Array.from(br),vi=Float64Array.from(bi);
 for(let c=0;c<N;c++){let p=c,m=-1;for(let r=c;r<N;r++){const q=Ar[r][c]*Ar[r][c]+Ai[r][c]*Ai[r][c];if(q>m){m=q;p=r}}
  if(p!=c){[Ar[c],Ar[p]]=[Ar[p],Ar[c]];[Ai[c],Ai[p]]=[Ai[p],Ai[c]];[vr[c],vr[p]]=[vr[p],vr[c]];[vi[c],vi[p]]=[vi[p],vi[c]]}
  const dr=Ar[c][c],di=Ai[c][c],dd=dr*dr+di*di;
  for(let r=c+1;r<N;r++){const fr=(Ar[r][c]*dr+Ai[r][c]*di)/dd,fi=(Ai[r][c]*dr-Ar[r][c]*di)/dd;if(!fr&&!fi)continue;
   for(let k=c;k<N;k++){Ar[r][k]-=fr*Ar[c][k]-fi*Ai[c][k];Ai[r][k]-=fr*Ai[c][k]+fi*Ar[c][k]}vr[r]-=fr*vr[c]-fi*vi[c];vi[r]-=fr*vi[c]+fi*vr[c]}}
 for(let c=N-1;c>=0;c--){let sr=vr[c],si=vi[c];for(let k=c+1;k<N;k++){sr-=Ar[c][k]*vr[k]-Ai[c][k]*vi[k];si-=Ar[c][k]*vi[k]+Ai[c][k]*vr[k]}
  const dr=Ar[c][c],di=Ai[c][c],dd=dr*dr+di*di;vr[c]=(sr*dr+si*di)/dd;vi[c]=(si*dr-sr*di)/dd}
 return{vr,vi}}
/* o: w (rad/s, 0 = DC), off (semua sumber mati), adds [[pinA,pinB,G,B]] cabang tambahan (meter), virt [[pinA,pinB]] kabel virtual, inj [pinA,pinB] arus uji 1 A */
function ckRun(o){const pins=[];S.items.forEach(it=>it.pins.forEach(p=>{p.n=pins.length;pins.push(p)}));const N=pins.length,w=o.w||0,Yr=[],Yi=[],Ir=new Float64Array(N),Ii=new Float64Array(N);
 for(let i=0;i<N;i++){Yr.push(new Float64Array(N));Yi.push(new Float64Array(N));Yr[i][i]=1e-10}
 const br=(a,b,gr,gi)=>{Yr[a][a]+=gr;Yr[b][b]+=gr;Yr[a][b]-=gr;Yr[b][a]-=gr;Yi[a][a]+=gi;Yi[b][b]+=gi;Yi[a][b]-=gi;Yi[b][a]-=gi},zb=(a,b,zr,zi)=>{const d=zr*zr+zi*zi;br(a,b,zr/d,-zi/d)},cs=(a,b,r)=>{Ir[b]+=r;Ir[a]-=r};
 S.items.forEach(it=>{const q=it.sp,a=it.pins[0].n,b=it.pins[1].n;
  if(q.t=='R')br(a,b,1/rv(q),0);
  else if(q.t=='C'){if(w)zb(a,b,(q.d||0)/(2*PI*1e3*q.v),-1/(w*q.v))}
  else if(q.t=='L')zb(a,b,q.rs||1,w*q.v);
  else if(q.t=='B'){const g=1/((q.rs||0)+.5);br(a,b,g,0);if(!w&&!o.off)cs(a,b,q.v*g)}
  else if(q.t=='AC'){br(a,b,1/.6,0);if(w&&!o.off&&!S.aoff)cs(b,a,(q.v+(S.gadd||0))/.6)}
  else if(q.t=='LD'){const z=ldZ(q,it.rt==null?99:it.rt);if(w)zb(a,b,z[0],z[1]);else br(a,b,1/z[0],0)}});
 S.wires.forEach(x=>br(x.a.n,x.b.n,1/RW,0));(o.virt||[]).forEach(x=>br(x[0].n,x[1].n,1/RW,0));(o.adds||[]).forEach(x=>br(x[0].n,x[1].n,x[2],x[3]||0));
 if(o.inj)cs(o.inj[1].n,o.inj[0].n,1);
 return csolve(Yr,Yi,Ir,Ii,N)}
const cd=(r,a,b)=>[r.vr[a.n]-r.vr[b.n],r.vi[a.n]-r.vi[b.n]],mg=z=>Math.hypot(z[0],z[1]);
/* pengukuran: voltmeter (10 MΩ), ammeter (hambatan Rm), ohmmeter/LCR (sumber mati, arus uji 1 A) */
const ckVolt=(a,b,ac)=>cd(ckRun({w:ac?W50:0,adds:[[a,b,1e-7]]}),a,b),ckAmp=(a,b,Rm,ac)=>{const z=cd(ckRun({w:ac?W50:0,adds:[[a,b,1/Rm]]}),a,b);return[z[0]/Rm,z[1]/Rm]},ckZ=(a,b,w)=>cd(ckRun({w,off:1,inj:[a,b]}),a,b);
/* kabel penghubung: ketuk dua kaki komponen pada mode Kabel */
const pinW=p=>V3(p.it.g.position.x+p.dx,p.y,p.it.g.position.z),WC=['#e53935','#1e88e5','#43a047','#fb8c00','#8e24aa','#00acc1'];
function wireUpd(w){const A=pinW(w.a),B=pinW(w.b),yt=S.wy||Math.max(A.y,B.y)+1.3+(w.k%3)*.35,m=A.clone().lerp(B,.5);m.y=yt+.4;const c=[A,V3(A.x,yt,A.z),m,V3(B.x,yt,B.z),B];
 w.pts=[];for(let i=0;i<4;i++)for(let k=0;k<6;k++)w.pts.push(c[i].clone().lerp(c[i+1],k/6));w.pts.push(B);
 w.mesh.geometry.dispose();w.mesh.geometry=new T.TubeGeometry(new T.CatmullRomCurve3(c),40,.1,8)}
function addWire(a,b){if(a===b||S.wires.some(w=>(w.a===a&&w.b===b)||(w.a===b&&w.b===a)))return;const w={a,b,k:S.wires.length,isW:1,lb:'Kabel'};
 w.mesh=new T.Mesh(new T.BufferGeometry,M(WC[w.k%6],{roughness:.5}));w.mesh.castShadow=true;SC.add(w.mesh);w.mesh.userData.h={tap(){setSel(w)}};S.pick.push(w.mesh);S.wires.push(w);wireUpd(w);S.upd()}
function dropWires(f){S.wires.filter(f).forEach(w=>{SC.remove(w.mesh);S.pick=S.pick.filter(o=>o!==w.mesh)});S.wires=S.wires.filter(w=>!f(w))}
function wireTap(p){if(!S.wa)S.wa=p;else{if(p!==S.wa)addWire(S.wa,p);S.wa=null}S.upd()}

/* ---------- Multimeter analog ---------- */
const RNG=[0,250,50,10,10,50,250,1,10,1e3],MD=['O','AC','AC','AC','DC','DC','DC','R','R','R'],LB=['OFF','ACV 250','ACV 50','ACV 10','DCV 10','DCV 50','DCV 250','Ω×1','Ω×10','Ω×1k'];
function buildMM(){S.z=.15;S.k=0;S.nf=0;S.nt=0;S.nv=0;S.ls=-1;const W=7.2,D=9,BH=1.2,IG=new T.Group;IG.position.set(0,0,-3);SC.add(IG);
 const uv=(u,v)=>[(u/512-.5)*W,(v/640-.5)*D];
 const b=CT(512,640),g=b.getContext('2d');rr(g,0,0,512,640,44,'#c8402a');rr(g,14,14,484,612,34,'#2a2d34');rr(g,36,36,440,262,18,'#f3edd2');
 const P=(f,r)=>{const a=(-55+110*f)*PI/180;return[256+r*Math.sin(a),280-r*Math.cos(a)]};
 const tk=(f,r,l,c,t)=>{const[a,b2]=P(f,r),[x,y]=P(f,r-(l?14:8)),[u,w]=P(f,r-30);g.strokeStyle=c;g.lineWidth=l?2.4:1.4;g.beginPath();g.moveTo(a,b2);g.lineTo(x,y);g.stroke();t!=null&&tx(g,t,u,w+5,'600 15px sans-serif',c)};
 [100,50,20,10,5,2,1,0].forEach(x=>tk(10/(10+x),198,1,'#7a1d12',x));tk(0,198,1,'#7a1d12','∞');
 for(let i=0;i<=10;i++){tk(i/10,154,i%2==0,'#222',i%2?null:i*5);tk(i/10,112,i%2==0,'#222',i%2?null:i)}
 tx(g,'V 0–50  (×5 = 250)',256,218,'600 14px sans-serif','#333');tx(g,'V 0–10',256,238,'600 14px sans-serif','#333');tx(g,'Ω  ×1  ×10  ×1k',256,258,'600 14px sans-serif','#7a1d12');
 const AN=LB.map((_,i)=>-135+30*i);AN.forEach((a,i)=>{const r=a*PI/180;tx(g,LB[i],256+112*Math.sin(r),475-112*Math.cos(r),'600 15px sans-serif',MD[i]=='AC'?'#ff8f80':MD[i]=='R'?'#7fe3a0':'#fff')});
 tx(g,'0Ω ADJ',88,448,'600 14px sans-serif','#fff');tx(g,'seret ↔',88,466,'12px sans-serif','#9ab');tx(g,'COM',128,572,'600 14px sans-serif','#fff');tx(g,'+  V  Ω',384,572,'600 14px sans-serif','#ff8f80');tx(g,'ANALOG MULTIMETER',256,320,'600 15px sans-serif','#c6d0d6');
 S.base=b;const c=CT(512,640);S.g=c.getContext('2d');S.tex=new T.CanvasTexture(c);S.tex.anisotropy=8;
 mesh(new T.BoxGeometry(W,BH,D),M('#2a2d34'),IG,0,BH/2,0);const fp=mesh(new T.PlaneGeometry(W,D),M('#fff',{map:S.tex,roughness:.5}),IG,0,BH+.01,0);fp.rotation.x=-PI/2;
 const[kx,kz]=uv(256,470);mkKnob(IG,kx,BH,kz,.86,AN,0,i=>{S.k=i;S.upd()});
 const[zx,zz]=uv(88,390),zk=mkKnob(IG,zx,BH,zz,.44,[0],0,()=>{});zk.userData.ta=zk.userData.ca=-135+270*S.z;
 zk.userData.h={down(){this.z0=S.z;this.q=Math.round(S.z*30)},move(t){S.z=cl(this.z0+t/150,0,1);const q=Math.round(S.z*30);if(q!==this.q){this.q=q;sfxKlik()}zk.userData.ta=-135+270*S.z;S.upd()}};
 const[j1x,j1z]=uv(128,604),[j2x,j2z]=uv(384,604),jc=jack(IG,j1x,BH,j1z,'#ffffff'),jr=jack(IG,j2x,BH,j2z,'#ff3b30');
 S.pal=[['Baterai 9 V',{t:'B',v:9}],['Baterai 1,5 V',{t:'B',v:1.5}],['R 220 Ω',{t:'R',v:220}],['R 1 kΩ',{t:'R',v:1e3}],['R 4,7 kΩ',{t:'R',v:4700}],['R 47 kΩ',{t:'R',v:47e3}],['Stop kontak 220 V',{t:'AC',v:220}]];
 [[0,-5,5],[1,5,5],[2,-4.5,8.3],[4,4.5,8.3],[6,0,6.6]].forEach(a=>addItem(S.pal[a[0]][1],a[1],a[2]));
 mkProbe('#ff3b30',jr,3,2.8);mkProbe('#222',jc,-3,2.8);
 S.steps=['Pilih besaran dan range pada selektor (DCV, ACV, atau Ω).','Ohm: tempelkan kedua probe, geser knob 0Ω ADJ hingga jarum tepat di 0 (kanan).','Tarik ujung probe ke kaki komponen: merah ke +, hitam ke −.'];
 S.frame=dt=>{const a=(S.nt-S.nf)*120-S.nv*11;S.nv+=a*dt;S.nf+=S.nv*dt;if(Math.abs(S.nf-S.ls)>1e-4){S.ls=S.nf;const q=S.g,an=(-55+110*cl(S.nf,-.07,1.06))*PI/180;q.drawImage(S.base,0,0);q.strokeStyle='rgba(0,0,0,.2)';q.lineWidth=5;q.beginPath();q.moveTo(260,286);q.lineTo(260+205*Math.sin(an),286-205*Math.cos(an));q.stroke();q.strokeStyle='#d11';q.lineWidth=4;q.beginPath();q.moveTo(256,280);q.lineTo(256+205*Math.sin(an),280-205*Math.cos(an));q.stroke();q.fillStyle='#444';q.beginPath();q.arc(256,280,15,0,7);q.fill();S.tex.needsUpdate=true}};
 S.upd=()=>{const i=S.k,m=MD[i],r=RNG[i],[a,b2]=S.probes.map(p=>p.pin),s=pdist()<.9,ok=a&&b2&&a!==b2;let f=0,msg='',val='';
  if(!i)msg='Selektor di OFF. Putar ke range yang sesuai.';
  else if(m=='R'){const c=10*r,gn=.8+.4*S.z;let x=Infinity;
   if(s||(a&&a===b2)){x=0;msg='Probe terhubung singkat. Putar 0Ω ADJ hingga jarum tepat di 0.'}
   else if(ok){if(Math.max(mg(ckVolt(a,b2,0)),mg(ckVolt(a,b2,1)))>.3)msg='Bahaya: jangan ukur Ω pada rangkaian bertegangan.';
    else{const z=ckZ(a,b2,0)[0];if(z<1e8){x=z;msg='Bacaan skala Ω dikali '+(r==1?'1':r==10?'10':'1k')+'.'}else msg='Rangkaian terbuka: jarum tetap di ∞.'}}
   else msg='Tempelkan kedua probe pada dua titik rangkaian (misalnya kaki resistor).';
   f=x==Infinity?0:gn*c/(c+x);val=x==Infinity?'Rx = ∞ (terbuka)':'Rx = '+sh(x,'Ω')}
  else{let v=0;if(ok&&!s)v=m=='DC'?ckVolt(a,b2,0)[0]:mg(ckVolt(a,b2,1));
   f=v/r;val='V = '+(+v.toFixed(3))+' V';
   if(!ok)msg='Tempelkan probe pada dua titik rangkaian.';
   else if(Math.abs(v)<.005)msg=m=='AC'?'Tidak ada tegangan AC di antara kedua titik. Pakai ACV pada stop kontak.':'Tidak ada tegangan DC di antara kedua titik. Pakai DCV pada baterai atau rangkaian bersumber.';
   else if(v<0)msg='Polaritas terbalik, jarum ke kiri. Tukar probe merah dan hitam.';
   else if(v>r)msg='Melebihi range. Naikkan ke range yang lebih besar.';
   else msg='Baca skala '+(r==10?'0–10':'0–50')+(r==250?' lalu kalikan 5':'')+'.'}
  S.nt=f;S.msg=msg;S.val=val}}

/* ---------- LCR meter ---------- */
function buildLCR(){S.k=0;S.f=1;S.L={};const W=7.2,D=9,BH=1.2,IG=new T.Group;IG.position.set(0,0,-3);SC.add(IG);const uv=(u,v)=>[(u/512-.5)*W,(v/640-.5)*D];
 const c=CT(512,640);S.g=c.getContext('2d');S.tex=new T.CanvasTexture(c);S.tex.anisotropy=8;
 mesh(new T.BoxGeometry(W,BH,D),M('#3b4350'),IG,0,BH/2,0);const fp=mesh(new T.PlaneGeometry(W,D),M('#fff',{map:S.tex,roughness:.5}),IG,0,BH+.01,0);fp.rotation.x=-PI/2;
 const AN=[-120,-60,0,60,120],LBL=['OFF','R','C','L','AUTO'];
 S.draw=()=>{const g=S.g,L=S.L;rr(g,0,0,512,640,44,'#3b4350');rr(g,14,14,484,612,34,'#2f3641');rr(g,36,36,440,300,18,'#12161b');rr(g,50,50,412,272,10,L.on?'#b8cf9a':'#7d8a6e');
  if(L.on){tx(g,L.mode,70,92,'500 24px monospace','#1d2b14','left');tx(g,L.fq,442,92,'500 24px monospace','#1d2b14','right');tx(g,L.main,256,190,'500 '+(L.main.length>6?58:72)+'px monospace','#1d2b14');tx(g,L.unit+'  '+L.s2,256,246,'500 30px monospace','#1d2b14');tx(g,L.z,256,296,'500 24px monospace','#1d2b14')}
  AN.forEach((a,i)=>{const r=a*PI/180;tx(g,LBL[i],256+112*Math.sin(r),515-112*Math.cos(r),'600 15px sans-serif','#fff')});
  tx(g,'FREQ',92,468,'600 14px sans-serif','#fff');tx(g,'LCR-2000',256,366,'600 16px sans-serif','#c6d0d6');tx(g,'Hi',150,572,'600 15px sans-serif','#ff8f80');tx(g,'Lo',362,572,'600 15px sans-serif','#fff');S.tex.needsUpdate=true};
 const[kx,kz]=uv(256,515);mkKnob(IG,kx,BH,kz,.86,AN,0,i=>{S.k=i;S.upd()});
 const[bx,bz]=uv(92,420);mkBtn(IG,bx,BH,bz,1.4,.7,()=>{S.f=(S.f+1)%3;S.upd()});
 const[j1x,j1z]=uv(150,604),[j2x,j2z]=uv(362,604),jh=jack(IG,j1x,BH,j1z,'#ff3b30'),jl=jack(IG,j2x,BH,j2z,'#ffffff');
 S.pal=[['R 100 Ω',{t:'R',v:100}],['R 4,7 kΩ',{t:'R',v:4700}],['C 100 nF',{t:'C',v:1e-7,d:.02}],['C 470 µF',{t:'C',v:4.7e-4,d:.08}],['L 10 mH',{t:'L',v:.01,rs:3.2}],['L 100 µH',{t:'L',v:1e-4,rs:.4}]];
 [[0,-5,5],[1,5,5],[2,-5,8.3],[3,0,8.3],[4,5,8.3]].forEach(a=>addItem(S.pal[a[0]][1],a[1],a[2]));
 mkProbe('#ff3b30',jh,-1.5,2.8);mkProbe('#222',jl,2,2.8);
 S.steps=['Putar selektor ke R, C, L, atau AUTO.','Ketuk tombol FREQ untuk memilih 100 Hz, 1 kHz, atau 10 kHz.','Tarik klip merah dan hitam ke dua kaki satu komponen.'];
 S.upd=()=>{const[a,b]=S.probes.map(p=>p.pin),ok=a&&b&&a!==b,fq=[100,1e3,1e4][S.f],w=2*PI*fq,L=S.L;let msg='',val='';
  L.on=S.k>0;L.fq=fq>=1e3?fq/1e3+' kHz':fq+' Hz';L.mode=['','Rs','Cs','Ls','AUTO'][S.k];L.main='OPEN';L.unit='';L.s2='';L.z='';
  if(!L.on)msg='Alat OFF. Putar selektor ke R, C, L, atau AUTO.';
  else if(!ok){L.main=a&&a===b?'SHORT':'OPEN';msg='Jepit kedua klip pada dua titik rangkaian (sumber tegangan sebaiknya dilepas).'}
  else{const j=1+(Math.random()-.5)*.004,Z=ckZ(a,b,w),R0=ckZ(a,b,0)[0],mz=mg(Z);let md='-RCL'[S.k],x=null,U='';
   if(S.k==4)md=R0<1e8?(Z[1]>.05*Z[0]?'L':'R'):(Z[1]<0?'C':'');
   if(md=='R'&&R0<1e8){x=R0;U='Ω'}else if(md=='C'&&Z[1]<-1e-9){x=-1/(w*Z[1]);U='F'}else if(md=='L'&&Z[1]>1e-9&&R0<1e8){x=Z[1]/w;U='H'}
   if(x==null){if(md=='R'&&R0>=1e8){L.main='OPEN';msg='Tidak ada jalur DC di antara kedua klip (terbuka atau kapasitor).'}else{L.main='----';msg='Selektor tidak sesuai rangkaian ini. Coba AUTO atau pilih jenis yang tepat.'}}
   else{const q=fmt(x*j,U).split(' ');L.main=q[0];L.unit=q[1];
    if(md=='C'){L.s2='D='+(Z[0]/-Z[1]).toFixed(3);L.z='|Z|='+fmt(mz,'Ω')}
    if(md=='L'){L.s2='Q='+(Z[1]/Z[0]).toFixed(1);L.z='|Z|='+fmt(mz,'Ω')}
    if(md=='R')L.z='θ ≈ '+Math.round(Math.atan2(Z[1],Z[0])*180/PI)+'°';
    msg=(S.k==4?'AUTO mengenali: '+{R:'resistor',C:'kapasitor',L:'induktor'}[md]+'. ':'')+'Nilai berubah menurut frekuensi uji.';val='Nilai terukur = '+sh(x,U)}}
  S.draw();S.msg=msg;S.val=val};}

/* ---------- Tang ampere ---------- */
const LD=[[100,'Lampu pijar 100 W','💡',1],[45,'Kipas angin 45 W','🌀',.82],[350,'Setrika 350 W','👕',1],[1e3,'Pemanas 1000 W','🔥',1]];
/* arus neto pada kabel penghubung yang melewati rahang tang (tanda arah dihitung terhadap sumbu rahang) */
function clWire(D){const J=V3(D.position.x,4.2,D.position.z);let net=[0,0],n=0,r=null;S.wires.forEach(w=>{let bk=-1,bd=.6;w.pts.forEach((p,k)=>{const d=p.distanceTo(J);if(d<bd){bd=d;bk=k}});if(bk<0)return;
  if(!r)r=ckRun({w:W50});const q=cd(r,w.a,w.b),dz=Math.sign(w.pts[Math.min(bk+1,w.pts.length-1)].z-w.pts[Math.max(bk-1,0)].z)||1;net[0]+=q[0]/RW*dz;net[1]+=q[1]/RW*dz;n++});return n?{I:mg(net),n}:null}
function buildCL(){S.k=0;S.open=true;S.on=true;S.ld=LD[0];const H=4.2;S.pal=[['Stop kontak 220 V',{t:'AC',v:220}],['Lampu pijar 40 W',{t:'LD',a:'lamp'}],['Kipas angin 45 W',{t:'LD',a:'fan'}],['Setrika 350 W',{t:'LD',a:'iron'}],['Pemanas 1000 W',{t:'LD',a:'heat'}],['Charger laptop 65 W',{t:'LD',a:'chg'}]];S.ibx=[-9.5,-4.8];S.ibz=[-6.5,3.4];S.spw=()=>[-9+Math.random()*3.5,-5.5+Math.random()*8];S.wy=H;
 const tw=(w,h,d,x,z,c)=>mesh(new T.BoxGeometry(w,h,d),M(c),SC,x,h/2,z);tw(2.8,5.2,2,0,-8.2,'#e8e4d8');tw(5.8,5.2,2.4,0,5.6,'#2b303a');
 const ol=label('Stop kontak 220 V~',320);ol.position.set(0,6.2,-8.2);ol.scale.set(3.2,.64,1);SC.add(ol);const ll=label('',384);ll.position.set(0,6.2,5.6);ll.scale.set(3.84,.64,1);SC.add(ll);
 mesh(new T.CylinderGeometry(.34,.34,2.6,16).rotateX(PI/2),M('#8a8f98'),SC,0,H,-5.9);
 const wr=(c,s)=>{const p=[[0,-4.8],[0,-4.3],[s*.9,-3.7],[s*1.8,-3.1],[s*1.8,-2.4],[s*1.8,0],[s*1.8,2.5],[s*1.8,4.5]].map(q=>V3(q[0],H,q[1]));mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p,false,'catmullrom',.3),60,.13,8),M(c),SC)};wr('#8b5a2b',-1);wr('#2f6fd0',1);
 const fl=label('Fasa (L)',200),fn=label('Netral (N)',220);fl.position.set(-1.8,H+1,-.5);fn.position.set(1.8,H+1,-.5);fl.scale.set(2,.64,1);fn.scale.set(2.2,.64,1);SC.add(fl,fn);
 const D=new T.Group;D.position.set(4.8,0,2.4);SC.add(D);
 const b=CT(256,331),g=b.getContext('2d');
 const draw=()=>{const L=S.cd||{};g.clearRect(0,0,256,331);rr(g,0,0,256,331,26,'#f2b705');rr(g,22,30,212,110,10,'#2b2b2b');rr(g,30,38,196,94,6,S.k?'#a8bb92':'#7d8a6e');
  if(S.k){tx(g,L.v||'0.00',216,108,'500 58px monospace','#1d2b14','right');tx(g,'A~ '+(S.k==1?'40':'400'),42,62,'500 20px monospace','#1d2b14','left')}
  [['OFF',-60],['40A',0],['400A',60]].forEach(([l,a])=>{const r=a*PI/180;tx(g,l,128+70*Math.sin(r),240-70*Math.cos(r)+5,'600 18px sans-serif','#3a2b00')});tx(g,'CLAMP METER',128,318,'600 14px sans-serif','#5a4300');S.ct.needsUpdate=true};
 S.ct=new T.CanvasTexture(b);S.ct.anisotropy=8;
 mesh(new T.BoxGeometry(2.4,3.1,.8),M('#f2b705'),D,0,1.55,0);mesh(new T.BoxGeometry(1.1,.5,.8),M('#2b2b2b'),D,0,3.2,0);
 const fp=mesh(new T.PlaneGeometry(2.4,3.1),M('#fff',{map:S.ct,roughness:.5}),D,0,1.55,.405);
 const jw=mesh(new T.TorusGeometry(.95,.24,14,40),M('#2b2b2b',{roughness:.4}),D,0,H,0);
 const setJ=()=>{jw.geometry.dispose();jw.geometry=new T.TorusGeometry(.95,.24,14,40,S.open?5.2:PI*2);jw.rotation.z=S.open?2.11:0};
 const lv=mesh(new T.BoxGeometry(.4,1,.55),M('#cc3333'),D,1.4,2.9,0);lv.userData.h={tap(){S.open=!S.open;setJ();S.upd()}};S.pick.push(lv);
 const hd=new T.Group;hd.position.set(0,1.0,.43);hd.rotation.x=PI/2;D.add(hd);mkKnob(hd,0,0,0,.42,[-60,0,60],0,i=>{S.k=i;S.upd()});
 D.userData.h={obj:D,py:0,bx:[-9.5,6],bz:[-7.4,4.2],moved(){S.upd()}};S.pick.push(D);setJ();
 const ex=$('#ex');ex.innerHTML='';LD.forEach(l=>{const b2=document.createElement('button');b2.className='s';b2.textContent=l[1];b2.onclick=()=>{S.ld=l;S.upd()};ex.appendChild(b2)});
 const sb=document.createElement('button');sb.className='s';sb.onclick=()=>{S.on=!S.on;S.upd()};ex.appendChild(sb);
 S.steps=['Putar selektor ke 40A (arus kecil) atau 400A. Untuk rangkaian sendiri, tambah stop kontak dan beban di sisi kiri lalu sambung dengan kabel.','Ketuk tuas merah untuk membuka rahang, tarik tang hingga rahang melingkari kabel, lalu ketuk lagi untuk menutup.','Jepit satu kabel saja. Jepit kedua urat sekaligus: hasilnya ≈ 0 A.'];
 S.upd=()=>{const I=S.on?S.ld[0]/(220*S.ld[3]):0,x=D.position.x,z=D.position.z;
  const w=S.open?'':(Math.abs(x)<.55&&z>-7&&z<-4.8)?'B':(Math.abs(x+1.8)<.55&&z>-2.6&&z<4.2)?'L':(Math.abs(x-1.8)<.55&&z>-2.6&&z<4.2)?'N':'';
  lab(ll,S.ld[2]+' '+S.ld[1]+(S.on?'':' (mati)'));[...ex.children].forEach((b2,i)=>{b2.classList.toggle('on',i<4&&LD[i]===S.ld);if(i==4)b2.textContent='Saklar beban: '+(S.on?'ON':'OFF')});
  let rd=w=='L'||w=='N'?I:0,uw=null;if(!S.open&&!w){uw=clWire(D);if(uw)rd=uw.I}let msg;S.cd={v:S.k==1?rd.toFixed(2):rd.toFixed(1)};
  if(!S.k)msg='Selektor di OFF. Putar ke 40A atau 400A.';
  else msg=S.open?'Rahang terbuka. Lingkarkan pada kabel lalu ketuk tuas untuk menutup.':w=='B'?'Fasa dan netral terjepit bersamaan: medan magnetnya saling meniadakan, terbaca ≈ 0 A.':uw?(uw.n>1?'Beberapa kabel terjepit: arus neto '+rd.toFixed(2)+' A.':'Terukur '+rd.toFixed(2)+' A pada kabel penghubung.'):w?'Terukur '+rd.toFixed(2)+' A pada kabel '+(w=='L'?'fasa':'netral')+'.':'Rahang tertutup di udara. Buka tuas, lalu lingkarkan pada satu kabel.';
  draw();S.msg=msg;S.val='Arus beban = '+I.toFixed(2)+' A'}}

/* kabel yang naik tegak dari terminal lalu melengkung di udara; di atas bodi tingginya dikunci agar tidak tenggelam */
function hiCab(hw=3.8){S.probes.forEach((P,i)=>{P.cm.material.color.set(i?'#4b4f58':'#ff3b30');P.cab=()=>{P.sync();P.g.updateMatrixWorld(true);const jp=P.jp,e=P.g.localToWorld(V3(0,3.2,0)),a=V3(jp.x,jp.y+.9,jp.z),pts=[jp.clone(),a];
  for(let k=1;k<=7;k++){const t=k/8,p=a.clone().lerp(e,t);p.y=a.y+(e.y-a.y)*t-.8*Math.sin(PI*t);if(p.z<2.1&&Math.abs(p.x)<hw)p.y=Math.max(p.y,1.6);pts.push(p)}
  pts.push(e);P.cm.geometry.dispose();P.cm.geometry=new T.TubeGeometry(new T.CatmullRomCurve3(pts),72,.1,8)};P.cab()})}

/* ---------- Galvanometer ---------- */
function buildGV(){S.z=.5;S.zc=.5+(Math.random()<.5?-1:1)*(.12+Math.random()*.12);S.gi=0;S.nf=0;S.nv=0;S.nt=0;S.ls=1e9;S.buzz=0;
 const W=7.2,D=9.9,BH=1.2,K=512/380,IG=new T.Group;IG.position.set(0,0,-3);SC.add(IG);const uv=(u,v)=>[(u/512-.5)*W,(v/704-.5)*D],P=(r,d)=>{d*=PI/180;return[189+r*Math.sin(d),330-r*Math.cos(d)]};
 const ln=(g,p,q,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke()};
 const A=CT(512,704),a=A.getContext('2d'),B=CT(512,704),b=B.getContext('2d');a.scale(K,K);b.scale(K,K);
 /* lapisan bawah: bodi, muka, skala -30..30 */
 rr(a,0,0,380,520,24,'#15161a');rr(a,8,4,364,212,9,'#202127');rr(a,20,14,340,198,5,'#050507');a.strokeStyle='#3b3e47';a.lineWidth=1.5;a.strokeRect(22,16,336,194);
 const fg=a.createLinearGradient(0,22,0,205);fg.addColorStop(0,'#f4f4ef');fg.addColorStop(1,'#e6e6df');rr(a,28,22,322,183,3,fg);
 a.strokeStyle='#111';a.lineWidth=9;a.beginPath();a.arc(189,330,240,-2*PI/3,-PI/3);a.stroke();
 for(let i=0;i<=30;i++){const d=-30+2*i,mj=i%5==0;ln(a,P(250,d),P(mj?264:257,d),mj?1.6:1,'#111')}
 for(let v=-30;v<=30;v+=10){const[x,y]=P(278,v);tx(a,v,x,y,'14px Arial','#1a1a1a')}
 /* lapisan atas: kaca, strip buram, panel biru (jarum lewat di antara dua lapisan) */
 const ig=b.createLinearGradient(0,22,0,38);ig.addColorStop(0,'rgba(0,0,0,.35)');ig.addColorStop(1,'rgba(0,0,0,0)');b.fillStyle=ig;b.fillRect(28,22,322,16);
 const gg=b.createLinearGradient(28,22,190,150);gg.addColorStop(0,'rgba(255,255,255,.25)');gg.addColorStop(1,'rgba(255,255,255,0)');b.fillStyle=gg;b.beginPath();b.moveTo(28,22);b.lineTo(190,22);b.lineTo(28,150);b.fill();
 tx(b,'G',189,158,'30px Georgia,serif','#111');tx(b,'Ω',252,193,'13px Arial','#222');ln(b,[262,193],[272,193],1.2,'#222');ln(b,[262,193],[270,186],1.2,'#222');
 b.fillStyle='#222';b.beginPath();for(let i=0;i<10;i++){const r=i%2?2.2:5,d=i*36*PI/180;b.lineTo(284+r*Math.sin(d),189-r*Math.cos(d))}b.fill();tx(b,'2.5',304,193,'13px Arial','#222');
 const grid=(p,cx,cy)=>{b.save();b.beginPath();p();b.clip();b.fillStyle='#f2f2f0';b.fillRect(0,0,380,520);b.translate(cx,cy);b.rotate(PI/4);for(let i=-48;i<=48;i++){ln(b,[i*8,-400],[i*8,400],1,'#c9c9c4');ln(b,[-400,i*8],[400,i*8],1,'#c9c9c4')}b.restore()};
 grid(()=>b.rect(18,205,342,92),189,251);grid(()=>{b.moveTo(145,297);b.lineTo(243,297);b.lineTo(236,322);b.lineTo(152,322);b.closePath()},194,310);
 ln(b,[18,206.5],[360,206.5],3,'rgba(255,255,255,.6)');
 [56,322].forEach(x=>{b.fillStyle='#e9e9e6';b.strokeStyle='#bdbdb8';b.lineWidth=2;b.beginPath();b.arc(x,238,7,0,7);b.fill();b.stroke()});
 const gl=b.createRadialGradient(189,290,0,189,290,44);gl.addColorStop(0,'rgba(232,184,74,.9)');gl.addColorStop(1,'rgba(232,184,74,0)');b.fillStyle=gl;b.beginPath();b.arc(189,290,44,0,7);b.fill();
 rr(b,38,372,304,92,3,'#1c40ad');b.strokeStyle='#9fb4ee';b.lineWidth=2;b.strokeRect(38,372,304,92);ln(b,[100,398],[176,398],1.5,'#fff');ln(b,[205,398],[282,398],1.5,'#fff');
 b.fillStyle='#1c40ad';b.strokeStyle='#fff';b.lineWidth=1.5;b.beginPath();b.arc(140,398,10,0,7);b.fill();b.stroke();b.fillRect(232,393,22,10);b.strokeRect(232,393,22,10);ln(b,[135,403],[145,393],1.5,'#fff');
 tx(b,'100Ω',140,383,'700 13px Arial','#fff');tx(b,'2.4K',243,383,'700 13px Arial','#fff');tx(b,'—',84,450,'700 18px Arial','#fff');tx(b,'G0',187,450,'700 14px Arial','#fff');tx(b,'G1',297,450,'700 14px Arial','#fff');tx(b,'GALVANOMETER',189,352,'600 12px sans-serif','#9aa0ad');
 const c=CT(512,704);S.g=c.getContext('2d');S.tex=new T.CanvasTexture(c);S.tex.anisotropy=8;
 mesh(new T.BoxGeometry(W,BH,D),M('#15161a'),IG,0,BH/2,0);const fp=mesh(new T.PlaneGeometry(W,D),M('#fff',{map:S.tex,roughness:.5}),IG,0,BH+.01,0);fp.rotation.x=-PI/2;
 S.draw=an=>{const g=S.g;g.setTransform(1,0,0,1,0,0);g.drawImage(A,0,0);g.save();g.scale(K,K);g.beginPath();g.rect(28,22,322,183);g.clip();g.translate(189,330);g.rotate(an*PI/180);
  g.shadowColor='rgba(0,0,0,.3)';g.shadowBlur=2;g.shadowOffsetX=3;g.shadowOffsetY=2;ln(g,[0,0],[0,-266],1.6,'#111');g.restore();g.drawImage(B,0,0);
  g.strokeStyle='#4cff7a';g.lineWidth=4;g.beginPath();g.arc(S.gi?400:252,536,34,0,7);g.stroke();S.tex.needsUpdate=true};
 /* terminal: — (hitam), G0 dan G1 (merah). Ketuk G0/G1 untuk memindah probe merah */
 const[x0,jz]=uv(113,536),[x1]=uv(252,536),[x2]=uv(400,536),jc=jack(IG,x0,BH,jz,'#8a8f98'),ja=jack(IG,x1,BH,jz,'#ff3b30'),jb=jack(IG,x2,BH,jz,'#ff3b30'),jr=ja.clone();
 [[ja,0],[jb,1]].forEach(([p,i])=>{const m=mesh(new T.CylinderGeometry(.62,.62,.6,16),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}),IG,p.x,BH+.3,p.z+3);m.castShadow=m.receiveShadow=false;m.userData.h={tap(){S.gi=i;jr.copy(i?jb:ja);S.dirty=1;S.upd()}};S.pick.push(m)});
 const[zx,zz]=uv(255,391),zk=mkKnob(IG,zx,BH,zz,.5,[0],0,()=>{});zk.userData.ta=zk.userData.ca=-135+270*S.z;
 zk.userData.h={down(){this.z0=S.z;this.q=Math.round(S.z*30)},move(t){S.z=cl(this.z0+t/150,0,1);const q=Math.round(S.z*30);if(q!==this.q){this.q=q;sfxKlik()}zk.userData.ta=-135+270*S.z;S.upd()}};
 S.pal=[['Sel 0,05 V',{t:'B',v:.05,n:'Sel 0,05 V'}],['Baterai 1,5 V',{t:'B',v:1.5}],['Baterai 9 V',{t:'B',v:9}],['9 V + R 15 kΩ',{t:'B',v:9,rs:15e3}],['R 4,7 kΩ',{t:'R',v:4700}],['Stop kontak 220 V',{t:'AC',v:220}]];
 [[0,-5,5],[1,5,5],[3,-4.5,8.3],[4,4.5,8.3],[5,0,6.6]].forEach(q=>addItem(S.pal[q[0]][1],q[1],q[2]));
 mkProbe('#ff3b30',jr,3,2.8);mkProbe('#222',jc,-3,2.8);
 hiCab();
 S.steps=['Seret knob nol di tengah hingga jarum tepat di 0. Setiap kali alat dimulai ulang, posisi nolnya bergeser.','Probe hitam di terminal —. Ketuk terminal merah G0 (100 Ω, peka) atau G1 (ditambah 2,4 kΩ seri, kurang peka) untuk memasang probe merah.','Tarik probe merah ke kutub + dan hitam ke kutub − pada sumber yang sama. Mulai dari G1 agar jarum tidak membentur penahan.'];
 /* jarum: pegas teredam (kurang redam, jadi melewati lalu kembali), membentur penahan di ±33 */
 S.frame=dt=>{const f=(S.nt-S.nf)*120-S.nv*9.5;S.nv+=f*dt;S.nf+=S.nv*dt;if(Math.abs(S.nf)>33){S.nf=Math.sign(S.nf)*33;S.nv*=-.4}
  const sn=S.nf+(S.buzz?Math.sin(performance.now()*.09)*.6:0);if(Math.abs(sn-S.ls)>.004){S.ls=sn;S.draw(sn)}};
 S.upd=()=>{const[p1,p2]=S.probes.map(p=>p.pin),s=pdist()<.9,ok=p1&&p2&&p1!==p2,Rm=S.gi?2500:100,ze=(S.z-S.zc)*12;let d=0,msg='',val='';S.buzz=0;
  if(s||(p1&&p1===p2))msg='Kedua probe terhubung singkat. Tarik probe ke dua titik rangkaian.';
  else if(!ok)msg='Tempelkan probe merah dan hitam pada dua titik rangkaian.';
  else{const ac=mg(ckAmp(p1,p2,Rm,1)),I=ckAmp(p1,p2,Rm,0)[0];
   if(ac>2e-3){S.buzz=1;msg='Bahaya: tegangan AC langsung ke galvanometer. Jarum hanya bergetar di nol dan alat bisa rusak.'}
   else if(Math.abs(I)<1e-9)msg='Tidak ada arus di antara kedua titik. Sambungkan sumber ke rangkaian dengan kabel lalu ukur.';
   else{d=I*3e4;
    msg=Math.abs(d)>30?'Arus terlalu besar, jarum membentur penahan. '+(S.gi?'Pakai sumber yang lebih kecil atau tambah hambatan seri dengan kabel.':'Ketuk terminal G1 untuk menambah 2,4 kΩ seri.'):d<0?'Polaritas terbalik, jarum ke kiri. Tukar probe merah dan hitam.':Math.abs(d)<3?'Simpangan kecil'+(S.gi?'. Terminal G0 lebih peka.':'.'):'Baca simpangan jarum pada skala −30 sampai 30.';
    val='I = '+(I<0?'−':'')+fmt(Math.abs(I),'A')+', simpangan '+d.toFixed(1)+' skala'}}
  S.nt=cl(d,-45,45)+ze;S.ls=1e9;S.msg=msg;S.val=val}}

/* ---------- Multimeter digital ---------- */
const DP=[['OFF','',-90],['V','ac',-65],['V','dc',-43],['mV','dc',-20],['Ω','dio',2],['','cap',23],['A','acdc',43],['mA','acdc',67],['µA','acdc',90],['°C','',112]],
 DU=[['',''],['AC','V'],['DC','V'],['DC','mV'],['','Ω'],['','nF'],['DC','A'],['DC','mA'],['DC','µA'],['','°C']],
 SGS={a:[5,0,26,7],b:[29,5,7,26],c:[29,35,7,26],d:[5,59,26,7],e:[0,35,7,26],f:[0,5,7,26],g:[5,29.5,26,7]},
 SGM={'0':'abcdef','1':'bc','2':'abdeg','3':'abcdg','4':'bcfg','5':'acdfg','6':'acdefg','7':'abc','8':'abcdefg','9':'abcdfg','L':'def',' ':''};
const rv=q=>q.tc==null?q.v:q.v*Math.exp(3950*(1/(q.tc+273.15)-1/298.15)),sc=(x,a)=>x>=1e6?[x/1e6,'M'+a]:x>=1e3?[x/1e3,'k'+a]:[x,a];
function buildDM(){S.k=0;S.sd=0;S.dv=0;S.tv=0;S.u='';S.md='';S.ol=0;S.on=0;S.t1=0;S.jk=2;S.key='';S.hold=0;
 const W=5,D=10.1,BH=1.2,K=400/284,IG=new T.Group;IG.position.set(0,0,-3);SC.add(IG);const uv=(u,v)=>[(u/400-.5)*W,(v/808-.5)*D];
 /* lapisan statis: holster, layar, panel, tombol, teks terminal */
 const B=CT(400,808),b=B.getContext('2d');b.setTransform(K,0,0,K,-56*K,-18*K);
 rr(b,68,28,260,552,36,'#c9770a');rr(b,70,30,256,548,34,'#f39a1e');rr(b,100,58,206,136,8,'#37373a');rr(b,106,65,194,120,4,'#8a8e8a');rr(b,108,67,190,116,3,'#cfd3cf');rr(b,100,188,206,352,10,'#2f2f31');
 [[116,35,'#6f8fe6','HOLD'],[162,37,'#4a4a4d','RANGE'],[209,37,'#4a4a4d','REL'],[256,36,'#4a4a4d','Hz %']].forEach(q=>{rr(b,q[0],214,q[1],24,4,q[2]);tx(b,q[3],q[0]+q[1]/2,230,'700 11px Arial','#f4f4f2')});
 b.fillStyle='#ffa81c';b.beginPath();b.arc(131,263,15,0,7);b.fill();tx(b,'CONSTANT',291,259,'700 12px Arial','#f4f4f2','right');tx(b,'90F',291,276,'700 12px Arial','#f4f4f2','right');
 b.fillStyle='rgba(0,0,0,.4)';b.beginPath();b.arc(204,364,63,0,7);b.fill();
 tx(b,'CE',120,456,'700 17px Arial','#f4f4f2','left');tx(b,'CAT II 1000V',222,446,'italic 700 10px Arial','#f3d21c','left');tx(b,'CAT III 600V',222,458,'italic 700 10px Arial','#f3d21c','left');
 [['A',131],['µA mA',173],['V Ω °C',215],['COM',277]].forEach(q=>tx(b,q[0],q[1],482,'700 13px Arial','#f4f4f2'));
 [131,173,215].forEach(x=>{b.fillStyle='#c71f1f';b.beginPath();b.arc(x,509,17,0,7);b.fill()});b.fillStyle='#141414';b.beginPath();b.arc(277,509,17,0,7);b.fill();
 const c=CT(400,808);S.g=c.getContext('2d');S.tex=new T.CanvasTexture(c);S.tex.anisotropy=8;
 mesh(new T.BoxGeometry(W,BH,D),M('#c9770a'),IG,0,BH/2,0);const fp=mesh(new T.PlaneGeometry(W,D),M('#fff',{map:S.tex,roughness:.5}),IG,0,BH+.01,0);fp.rotation.x=-PI/2;
 /* lapisan dinamis: layar tujuh segmen, indikator, label knob (posisi aktif kuning) */
 S.draw=x=>{const g=S.g;g.setTransform(1,0,0,1,0,0);g.drawImage(B,0,0);g.setTransform(K,0,0,K,-56*K,-18*K);
  const ink='#1b1c1b',gh='rgba(27,28,27,.08)';
  if(S.on){g.strokeStyle=ink;g.lineWidth=1.2;g.strokeRect(124,72,30,13);tx(g,'AUTO',139,82,'700 9px Arial',ink);tx(g,S.md,116,106,'700 12px Arial',ink,'left');tx(g,S.u,290,176,'700 14px Arial',ink,'right')}
  if(S.hold)tx(g,'HOLD',290,82,'700 9px Arial',ink,'right');
  const ch=[],dp=[];for(const z of x){if(z=='.')dp[dp.length-1]=1;else{ch.push(z);dp.push(0)}}while(ch.length<4){ch.unshift(' ');dp.unshift(0)}
  if(x&&x!='0L'&&S.dv<-5e-4)rr(g,112,119.6,12,5.6,1,ink);
  for(let n=0;n<4;n++){g.save();g.translate(128+n*40,96);g.scale(.8,.8);g.transform(1,0,-.105,1,0,0);const on=SGM[ch[n]]||'';for(const k in SGS){const r=SGS[k];rr(g,r[0],r[1],r[2],r[3],2,on.includes(k)?ink:gh)}g.fillStyle=dp[n]?ink:gh;g.beginPath();g.arc(42,64,3.2,0,7);g.fill();g.restore()}
  const pl=(...p)=>{g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke()},sn=y=>{g.beginPath();g.moveTo(-5,y);g.quadraticCurveTo(-2.5,y-4,0,y);g.quadraticCurveTo(2.5,y+4,5,y);g.stroke()};
  DP.forEach((p,i)=>{const t=p[2]*PI/180,x0=202+80*Math.sin(t)-(i?0:2),y0=360-80*Math.cos(t),k=p[1],col=i==S.k?'#ffd23a':'#f4f4f2';
   if(p[0])tx(g,p[0],x0,y0+5,'700 14px Arial',col);g.save();g.translate(x0,y0);g.strokeStyle=k=='dio'?'#f3d21c':col;g.lineWidth=1.2;g.lineCap='round';
   if(k=='ac')sn(-13);if(k=='acdc')sn(-18);if(k=='dc'||k=='acdc'){pl(-5,-13,5,-13);pl(-5,-10,-3,-10);pl(-1,-10,1,-10);pl(3,-10,5,-10)}
   if(k=='dio'){pl(-9,-20,-9,-12,-3,-16,-9,-20);pl(-3,-20,-3,-12);pl(6,-19,9,-16,6,-13)}
   if(k=='cap'){pl(-10,0,-3,0);pl(-3,-8,-3,8);pl(3,-8,3,8);pl(3,0,10,0)}g.restore()});
  g.setTransform(1,0,0,1,0,0);g.strokeStyle='#4cff7a';g.lineWidth=4;g.beginPath();g.arc([106,165,224][S.jk],691,32,0,7);g.stroke();S.tex.needsUpdate=true};
 /* knob, tombol HOLD, terminal */
 const[kx,kz]=uv(206,481),[hx,hz]=uv(109,293);mkKnob(IG,kx,BH,kz,1.05,DP.map(p=>p[2]),0,i=>{S.k=i;S.sd=1;S.upd()});mkBtn(IG,hx,BH,hz,.62,.42,()=>{S.hold=!S.hold;S.upd()});
 const[x0,jz]=uv(106,691),[x1]=uv(165,691),[x2]=uv(224,691),[x3]=uv(311,691),JK=[jack(IG,x0,BH,jz,'#ff3b30'),jack(IG,x1,BH,jz,'#ff3b30'),jack(IG,x2,BH,jz,'#ff3b30')],jcm=jack(IG,x3,BH,jz,'#8a8f98'),jr=JK[2].clone();
 S.pal=[['Sel 0,05 V',{t:'B',v:.05,n:'Sel 0,05 V'}],['Baterai 1,5 V',{t:'B',v:1.5}],['Baterai 9 V',{t:'B',v:9}],['1,5 V + R 220 Ω',{t:'B',v:1.5,rs:220}],['9 V + R 4,7 kΩ',{t:'B',v:9,rs:4700}],['R 220 Ω',{t:'R',v:220}],['R 4,7 kΩ',{t:'R',v:4700}],['R 1 MΩ',{t:'R',v:1e6}],['C 100 nF',{t:'C',v:1e-7}],['C 470 µF',{t:'C',v:4.7e-4}],['Termistor 27 °C',{t:'R',v:1e4,tc:27,n:'Termistor 27 °C'}],['Termistor 85 °C',{t:'R',v:1e4,tc:85,n:'Termistor 85 °C'}],['Stop kontak 220 V',{t:'AC',v:220}]];
 [[1,-4,5.2],[4,4,5.2],[6,-4.8,8.2],[8,0,8.2],[10,4.8,8.2],[12,0,5.4]].forEach(q=>addItem(S.pal[q[0]][1],q[1],q[2]));
 mkProbe('#ff3b30',jr,2,2.8);mkProbe('#222',jcm,-2,2.8);hiCab();
 S.steps=['Putar selektor ke fungsi yang sesuai: V~ untuk stop kontak, V⎓ atau mV untuk baterai, Ω untuk resistor, A/mA/µA untuk arus, °C untuk termistor.','Probe merah otomatis pindah ke terminal yang tepat (V Ω °C, µA mA, atau A) dan diberi cincin hijau. Probe hitam selalu di COM.','Tarik probe ke dua kutub atau dua kaki komponen yang sama. Angka di layar bergerak menuju nilai akhirnya. Tombol HOLD membekukan tampilan.'];
 /* angka layar mengejar nilai target (seperti ADC yang menstabil) */
 S.frame=dt=>{if(!S.hold){S.dv+=(S.tv-S.dv)*(1-Math.exp(-dt*7));if(Math.abs(S.tv-S.dv)<1e-3*Math.max(1,Math.abs(S.tv)))S.dv=S.tv}
  const a=Math.abs(S.dv),d=S.t1?1:a<10?3:a<100?2:a<1000?1:0,x=!S.on?'':S.ol||a>=9999.5?'0L':a.toFixed(d),key=x+S.u+S.md+(S.dv<0)+S.k+S.jk+S.hold;if(key!==S.key){S.key=key;S.draw(x)}};
 S.upd=()=>{const[p1,p2]=S.probes.map(p=>p.pin),k=S.k,sh0=pdist()<.9||(p1&&p1===p2),ok=p1&&p2&&p1!==p2;
  let v=0,u=DU[k][1],ol=0,msg='',val='';S.on=k>0;S.t1=k==9;S.jk=k==6?0:(k==7||k==8)?1:2;jr.copy(JK[S.jk]);S.dirty=1;
  const dcv=()=>ckVolt(p1,p2,0)[0],acv=()=>mg(ckVolt(p1,p2,1));
  if(!k)msg='Alat OFF. Putar selektor ke fungsi ukur.';
  else if(!ok&&k!=4)msg=sh0?'Probe terhubung singkat, tidak ada yang diukur.':'Tempelkan probe merah dan hitam pada dua titik rangkaian (kaki komponen atau ujung kabel).';
  else if(k<4){if(k==1){v=acv();msg=v<.5?'Tidak ada tegangan AC di antara kedua titik. Pakai stop kontak.':'Tegangan AC terukur (nilai efektif).'}
   else{const x=dcv();v=k==3?x*1e3:x;msg=Math.abs(x)<5e-4?'Tidak ada tegangan DC di antara kedua titik. Pakai baterai atau rangkaian bersumber.':k==3&&Math.abs(v)>600?(ol=1,'Melebihi 600 mV, layar OL. Pindah ke V⎓.'):x<0?'Polaritas terbalik, muncul tanda −. Tukar probe.':'Tegangan DC terukur.'}}
  else if(k==4){if(!ok){if(sh0)msg='Probe terhubung singkat: 0 Ω.';else{ol=1;msg='Rangkaian terbuka, layar OL. Tempelkan probe pada kaki resistor.'}}
   else if(Math.max(Math.abs(dcv()),acv())>.3){ol=1;msg='Bahaya: jangan ukur Ω pada rangkaian bertegangan. Lepas sumbernya.'}
   else{const x=ckZ(p1,p2,0)[0];if(x>1e8){ol=1;msg='Tidak ada jalur DC, layar OL (terbuka atau kapasitor mengisi).'}else{[v,u]=sc(x,'Ω');msg='Resistansi terukur, satuan menyesuaikan otomatis.';val='R = '+sh(x,'Ω')}}}
  else if(k==5){const z=ckZ(p1,p2,2*PI*1e3);if(z[1]<-1e-6){const c=-1/(2*PI*1e3*z[1]);[v,u]=c<1e-6?[c*1e9,'nF']:[c*1e6,'µF'];msg='Kapasitansi terukur.'}else msg='Tidak ada kapasitor di antara kedua titik.'}
  else if(k<9){const q=k-6,Rm=[.01,10,1e3][q],lim=[10,.4,.004][q],I=ckAmp(p1,p2,Rm,0)[0],Ia=mg(ckAmp(p1,p2,Rm,1));
   if(Ia>lim||Math.abs(I)>lim){ol=1;msg=Ia>lim?'Bahaya: arus AC besar lewat meter, sekring putus.':'Arus melebihi batas range (OL). Pasang meter seri dengan beban, jangan langsung di sumber.'}
   else if(Math.abs(I)<1e-9)msg='Tidak ada arus. Pasang meter seri di rangkaian tertutup (probe di celah antara dua kabel).';
   else{v=I*[1,1e3,1e6][q];msg=I<0?'Polaritas terbalik, muncul tanda −. Tukar probe.':'Arus terukur. Probe merah ada di terminal '+(q?'µA mA':'A')+'.'}}
  else{const th=[p1,p2].find(p=>p&&p.it.sp.tc!=null);if(ok&&th){v=th.it.sp.tc;msg='Suhu termistor terbaca langsung dalam °C.'}else{ol=1;msg='Tidak ada sensor suhu. Pasang probe pada termistor.'}}
  if(S.hold)msg+=' HOLD aktif: tampilan dibekukan.';
  if(S.sd){S.dv=0;S.sd=0}S.tv=v;S.u=u;S.md=DU[k][0];S.ol=ol;S.key='';S.msg=msg;S.val=val}}

/* ---------- Power meter AC ---------- */
/* katalog beban rumah tangga: p = daya (W) pada 220 V, pf = faktor daya, x = eksponen daya terhadap tegangan, w = bentuk arus (l: induktif, d: berpulsa) */
const AP={lamp:{n:'Lampu pijar 40 W',p:40,pf:1,x:1.6,k:'bulb'},led:{n:'Lampu LED 9 W',p:9,pf:.55,x:.1,k:'bulb',w:'d'},fan:{n:'Kipas angin 45 W',p:45,pf:.82,x:1,k:'fan',w:'l'},iron:{n:'Setrika 350 W',p:350,pf:1,x:2,k:'heat'},heat:{n:'Pemanas 1000 W',p:1000,pf:1,x:2,k:'heat'},chg:{n:'Charger laptop 65 W',p:65,pf:.62,x:.1,k:'box',w:'d'}},TARIF=1444.7;
const dgt=(v,n,md)=>{for(let d=md;d>=0;d--){const t=v.toFixed(d);if(t.replace('.','').length<=n)return t}return'9'.repeat(n)};
const hms=t=>{t=Math.floor(t);return Math.floor(t/3600)+' j '+Math.floor(t%3600/60)+' mnt '+t%60+' dtk'};
const PM7=(()=>{const G={a:'12 4 48 4 43 10 17 10',b:'50 6 50 47 45 42 45 12',c:'50 53 50 94 45 88 45 58',d:'12 96 48 96 43 90 17 90',e:'10 53 15 58 15 88 10 94',f:'10 6 15 12 15 42 10 47',g:'12 50 17 45 43 45 48 50 43 55 17 55'},o={};for(const k in G){const n=G[k].split(' ').map(Number),p=new Path2D;p.moveTo(n[0],n[1]);for(let i=2;i<n.length;i+=2)p.lineTo(n[i],n[i+1]);p.closePath();o[k]=p}return o})();
function d7(g,x,y,h,ch,dp,on,off){const q=h/100,m=SGM[ch]||'';g.save();g.translate(x,y);g.scale(q,q);g.transform(1,0,-.123,1,6.15,0);for(const k in PM7){g.fillStyle=m.includes(k)?on:off;g.fill(PM7[k])}g.fillStyle=dp?on:off;g.beginPath();g.arc(57,94,3.8,0,7);g.fill();g.restore()}
function r7(g,str,n,x,y,h,on,off){const ch=[],dp=[];for(const z of str){if(z=='.')dp[dp.length-1]=1;else{ch.push(z);dp.push(0)}}while(ch.length<n){ch.unshift(' ');dp.unshift(0)}ch.forEach((c,i)=>d7(g,x+i*h*.68,y,h,c,dp[i],on,off))}
function glowTex(){if(!glowTex.t){const c=CT(64,64),x=c.getContext('2d'),r=x.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=r;x.fillRect(0,0,64,64);glowTex.t=new T.CanvasTexture(c)}return glowTex.t}
/* model 3D beban: lampu, kipas, pemanas/setrika, charger; it.an menyimpan bagian yang beranimasi */
function ldModel(it,a){const g=it.g,m=(geo,c,o,x,y,z)=>mesh(geo,M(c,o),g,x,y,z),an=it.an={k:a.k,lv:0,sp:0,sl:a.x>1},gl=(y,sz,c)=>{const q=new T.Sprite(new T.SpriteMaterial({map:glowTex(),color:c,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:0}));q.position.set(0,y,0);q.scale.set(sz,sz,1);q.raycast=()=>{};g.add(q);an.gl=q;an.gs=sz};
 if(a.k=='bulb'){m(new T.CylinderGeometry(.35,.4,.55,16),'#9aa0a8',{metalness:.7,roughness:.4},0,.45,0);an.em=m(new T.SphereGeometry(a.x>1?.78:.62,24,16),'#fff3d6',{transparent:true,opacity:.8,emissive:a.x>1?'#ffb040':'#fff2cc',emissiveIntensity:0},0,1.35,0).material;gl(1.35,4.2,a.x>1?0xffb347:0xfff0c8)}
 else if(a.k=='fan'){m(new T.CylinderGeometry(.9,1,.25,24),'#2a2d33',{},0,.2,0);m(new T.CylinderGeometry(.12,.12,1.5,10),'#3a3f47',{},0,1,0);m(new T.CylinderGeometry(.38,.38,.7,16).rotateX(PI/2),'#4a5160',{},0,1.9,0);
  const bl=an.bl=new T.Group;bl.position.set(0,1.9,.5);g.add(bl);an.bm=M('#7ec8ff',{transparent:true,opacity:.9});for(let i=0;i<3;i++){const pv=new T.Group,b=new T.Mesh(new T.BoxGeometry(.55,1.15,.04),an.bm);b.position.y=.62;pv.rotation.z=i*2.094;pv.add(b);bl.add(pv)}
  m(new T.TorusGeometry(1.3,.04,6,32),'#9aa0a8',{metalness:.6},0,1.9,.6)}
 else if(a.k=='heat'){const bg=a.p>500;m(new T.BoxGeometry(bg?2.8:2.4,bg?1.9:.45,bg?1.1:1.3),bg?'#d8dce2':'#bfc4cc',{roughness:.5},0,bg?.95:.3,0);an.em=m(new T.BoxGeometry(bg?2.2:2.5,bg?1.2:.1,bg?.1:1.35),'#ff6a2a',{emissive:'#ff4a10',emissiveIntensity:0},0,bg?1:.07,bg?.6:0).material;if(!bg)m(new T.TorusGeometry(.6,.14,8,16,PI),'#2a2d33',{},0,.55,0);gl(bg?1:.3,bg?4.4:3.2,0xff6a2a)}
 else{m(new T.BoxGeometry(1.8,.7,1.1),'#1d2025',{roughness:.5},0,.35,0);an.em=m(new T.SphereGeometry(.09,10,8),'#40ff7a',{emissive:'#20ff60',emissiveIntensity:0},.6,.5,.56).material}}
/* animasi beban: t = tingkat daya 0..1. Lampu cepat, pemanas lambat (inersia panas), kipas berputar bertahap */
function ldAnim(an,t,dt){const k=an.k,e=r=>Math.min(1,dt*r);
 if(k=='fan'){an.sp+=(t*22-an.sp)*e(1.3);an.bl.rotation.z-=an.sp*dt;an.bm.opacity=.9-.55*an.sp/22;return}
 an.lv+=(t-an.lv)*e(k=='heat'?.7:k=='bulb'&&an.sl?6:14);an.em&&(an.em.emissiveIntensity=an.lv*(k=='heat'?1.6:k=='box'?2:1.5));an.gl&&(an.gl.material.opacity=an.lv*.85,an.gl.scale.setScalar(an.gs*(.75+.25*an.lv)))}
function buildPM(){S.on=1;S.lt=1;S.spd=60;S.kwh=0;S.te=0;S.dr=0;S.run=0;S.cn={};S.ldp=new Map;S.dom=null;S.sh={V:0,P:0,I:0,PF:0,Hz:0};S.lit=0;S.boot=0;S.tm=9;S.ph=0;S.fa=9;S.key='';
 const W=8.4,D=6.24,BH=1.2,IG=new T.Group;IG.position.set(0,0,-3);SC.add(IG);const uv=(u,v)=>[(u/700-.5)*W,(v/520-.5)*D];
 /* lapisan statis: rumah, jendela, bingkai grafik, jack, tombol */
 const B=CT(700,520),b=B.getContext('2d');rr(b,0,0,700,520,30,'#0e1012');rr(b,6,6,688,508,26,'#1d2126');rr(b,0,214,12,92,5,'#15171a');rr(b,688,214,12,92,5,'#15171a');rr(b,30,20,640,282,14,'#050607');rr(b,30,312,640,92,10,'#0b0e12');
 b.strokeStyle='#1c2630';b.lineWidth=1;b.beginPath();for(let i=0;i<=4;i++){b.moveTo(44+i*129,324);b.lineTo(44+i*129,392)}b.moveTo(44,358);b.lineTo(560,358);b.stroke();
 [190,310,430,550].forEach(x=>rr(b,x-56,412,112,34,8,'#15181c'));
 b.fillStyle='#7a1414';b.beginPath();b.arc(70,470,29,0,7);b.fill();b.fillStyle='#262a30';b.beginPath();b.arc(630,470,29,0,7);b.fill();
 tx(b,'SUMBER',70,512,'700 14px Arial','#ff8f80');tx(b,'BEBAN',630,512,'700 14px Arial','#c6d0d6');tx(b,'POWER METER AC',350,486,'700 15px Arial','#c6d0d6');tx(b,'80–260 V · 100 A',350,506,'600 12px Arial','#8a949e');
 const c=CT(700,520);S.g=c.getContext('2d');S.tex=new T.CanvasTexture(c);S.tex.anisotropy=8;
 mesh(new T.BoxGeometry(W,BH,D),M('#1d2126'),IG,0,BH/2,0);const fp=mesh(new T.PlaneGeometry(W,D),M('#fff',{map:S.tex,roughness:.5}),IG,0,BH+.01,0);fp.rotation.x=-PI/2;
 /* lapisan dinamis: LCD tujuh segmen (uji segmen saat menyala), grafik V dan I */
 S.draw=()=>{const g=S.g,lit=S.lit,sh=S.sh,on=lit?'#06233f':'rgba(6,35,63,.05)',off=lit?'rgba(6,35,63,.08)':'rgba(6,35,63,.04)';g.drawImage(B,0,0);
  const gr=g.createRadialGradient(240,90,10,330,170,420);gr.addColorStop(0,!lit?'#8fa0a8':S.lt?'#8fd3ff':'#5e8aa8');gr.addColorStop(.45,!lit?'#7f9199':S.lt?'#4aa9ec':'#4a7596');gr.addColorStop(1,!lit?'#6f7f87':S.lt?'#2a82cf':'#3b6384');rr(g,42,32,616,258,8,gr);
  const gg=g.createLinearGradient(42,32,300,200);gg.addColorStop(0,'rgba(255,255,255,.28)');gg.addColorStop(.5,'rgba(255,255,255,0)');g.fillStyle=gg;g.fillRect(42,32,616,258);
  const ps=[[62,46,4],[372,46,4],[62,126,4],[410,126,3],[62,206,4],[410,206,3]],bt=lit&&S.boot>0,F=[dgt(sh.V,4,1),dgt(sh.P,4,1),dgt(sh.I,3,2),dgt(sh.PF,3,2),dgt(S.kwh,4,3),dgt(sh.Hz,3,1)];
  ps.forEach((p,i)=>r7(g,bt?'8.8.8.8.'.slice(0,p[2]*2):F[i],p[2],p[0],p[1],56,on,off));
  [['V',222,100],['W',532,100],['A',222,180],['kWh',222,260],['Hz',532,260]].forEach(u=>tx(g,u[0],u[1],u[2],'700 20px Arial',on,'left'));tx(g,'PF',372,180,'700 20px Arial',on,'left');
  if(lit){const a=S.dom&&AP[S.dom.sp.a],ia=a?Math.max(.18,Math.min(1,Math.sqrt(sh.I/5))):0,ac=a?Math.acos(Math.min(1,sh.PF||a.pf)):0,deg=Math.round(ac*180/PI);
   const wv=(col,fn)=>{g.strokeStyle=col;g.lineWidth=2.2;g.beginPath();for(let x=0;x<=516;x+=3){const th=x/516*4*PI-S.ph,y=358-32*fn(th);x?g.lineTo(44+x,y):g.moveTo(44,y)}g.stroke()};
   wv('#4fc3ff',th=>Math.sin(th));wv('#ffb300',th=>!a?0:a.w=='d'?Math.sign(Math.sin(th))*Math.pow(Math.abs(Math.sin(th)),11)*ia:Math.sin(th-(a.w=='l'?ac:0))*ia);
   tx(g,'V',580,338,'700 14px Arial','#4fc3ff','left');tx(g,'I',580,356,'700 14px Arial','#ffb300','left');tx(g,a?a.w=='d'?'arus berpulsa':a.w=='l'?'I tertinggal '+deg+'°':'sefase':'tanpa beban',580,380,'600 11px Arial','#9fb0c0','left')}
  else tx(g,'TANPA SINYAL',302,362,'700 14px Arial','#33414f');
  [['SAKLAR '+(S.on?'ON':'OFF'),190],['LAMPU '+(S.lt?'ON':'OFF'),310],['RESET kWh',430],['WAKTU '+S.spd+'×',550]].forEach(q=>tx(g,q[0],q[1],462,'700 12px Arial','#c6d0d6'));S.tex.needsUpdate=true};
 /* tombol 3D: saklar stop kontak, lampu latar, reset kWh, kecepatan waktu */
 [[190,()=>{S.on=!S.on;S.upd()}],[310,()=>{S.lt=!S.lt;S.key=''}],[430,()=>{S.kwh=0;S.te=0;S.key=''}],[550,()=>{S.spd=[1,60,600,3600][([1,60,600,3600].indexOf(S.spd)+1)%4];S.key=''}]].forEach(q=>{const[x,z]=uv(q[0],429);mkBtn(IG,x,BH,z,1.2,.4,q[1])});
 const[x1,jz]=uv(70,470),[x2]=uv(630,470),jr=jack(IG,x1,BH,jz,'#ff3b30'),jk=jack(IG,x2,BH,jz,'#8a8f98');
 S.pal=[['Stop kontak 220 V',{t:'AC',v:220}],['Lampu pijar 40 W',{t:'LD',a:'lamp'}],['Lampu LED 9 W',{t:'LD',a:'led'}],['Kipas angin 45 W',{t:'LD',a:'fan'}],['Setrika 350 W',{t:'LD',a:'iron'}],['Pemanas 1000 W',{t:'LD',a:'heat'}],['Charger laptop 65 W',{t:'LD',a:'chg'}]];
 [[0,-6,5.4],[1,-2.2,5.4],[3,2.4,5.4],[5,6.6,5.4],[2,-5,8.8],[6,0,8.8],[4,5,8.8]].forEach(q=>addItem(S.pal[q[0]][1],q[1],q[2]));
 mkProbe('#ff3b30',jr,-3,2.8);mkProbe('#222',jk,3,2.8);hiCab(4.6);
 S.steps=['Cara cepat: probe merah di stop kontak, probe hitam di kaki beban (tanpa kabel). Cara nyata: sambungkan netral stop kontak ke netral beban dengan kabel, lalu pasang meter seri di jalur fasa (merah di fasa stop kontak, hitam di fasa beban). Beberapa beban bisa diparalel dengan kabel.','Coba beban berbeda dan bandingkan W, A, dan PF. Beban resistif (lampu pijar, setrika, pemanas) PF ≈ 1; motor dan elektronik PF lebih rendah. Grafik biru = tegangan, kuning = arus.','Ketuk WAKTU untuk mempercepat simulasi (1× sampai 3600×) dan lihat kWh bertambah. Ketuk RESET kWh untuk mengulang, dan SAKLAR untuk memutus tegangan.'];
 const other=p=>p.it.pins.find(x=>x!==p),MG={lamp:'Lampu pijar: beban resistif, arus sefase dengan tegangan dan PF mendekati 1.',led:'Lampu LED: PF rendah karena arus berbentuk pulsa pendek (distorsi), bukan karena beda fasa.',fan:'Kipas: motor induktif. Arus start besar lalu turun saat berputar; PF di bawah 1 dan arus tertinggal dari tegangan.',iron:'Setrika: beban resistif, W = V × A dan PF mendekati 1.',heat:'Pemanas: beban resistif berdaya besar. Perhatikan tegangan turun sedikit akibat arus besar.',chg:'Charger: catu daya switching tanpa PFC, PF rendah karena arus berpulsa.'};
 /* meter = hambatan seri 10 mΩ antara dua probe; V diukur antara probe merah dan kaki lain komponennya; daya = Re(V·I*) */
 const calc=()=>{const q=S.cn,z={V:0,P:0,I:0,PF:0,Hz:0};S.ldp=new Map;S.dom=null;if(!q.pa||!S.on||(q.pb&&q.pa.it===q.pb.it))return z;
  S.gadd=1.6+(S.dr=(S.dr+(Math.random()-.5)*.6)*.92)+(Math.random()-.5)*.2;
  const r=ckRun({w:W50,adds:q.pb?[[q.pa,q.pb,100,0]]:[],virt:q.virt}),Vz=cd(r,q.pa,q.po),V=mg(Vz);if(V<5)return z;
  let I=0,P=0,PF=0;if(q.pb){const Im=cd(r,q.pa,q.pb).map(x=>x*100);I=mg(Im);P=Math.abs(Vz[0]*Im[0]+Vz[1]*Im[1]);PF=I>1e-4?Math.min(1,P/(V*I)):0}
  S.items.forEach(i=>{if(i.sp.t!='LD')return;const d=cd(r,i.pins[0],i.pins[1]),zz=ldZ(i.sp,i.rt==null?99:i.rt),pl=(d[0]*d[0]+d[1]*d[1])*zz[0]/(zz[0]*zz[0]+zz[1]*zz[1]);S.ldp.set(i,pl);if(!S.dom||pl>S.ldp.get(S.dom))S.dom=i});
  if(S.dom&&S.ldp.get(S.dom)<.3)S.dom=null;
  return{V,P:P*(1+(Math.random()-.5)*.006),I,PF:PF?Math.min(1,PF+(Math.random()-.5)*.01):0,Hz:50+(Math.random()-.5)*.12-P/2e4}};
 const vtxt=()=>{const h=S.sh,e=h.V*h.I,Q=Math.sqrt(Math.max(0,e*e-h.P*h.P));return 'S = '+e.toFixed(1)+' VA · Q = '+Q.toFixed(1)+' var · φ = '+(h.PF?Math.round(Math.acos(h.PF)*180/PI):0)+'° · waktu simulasi '+hms(S.te)+' · biaya ≈ Rp '+Math.round(S.kwh*TARIF).toLocaleString('id-ID')+' (tarif asumsi Rp 1.444,70/kWh)'};
 S.frame=dt=>{const lit=S.sh.V>80&&!!S.on;if(lit!==!!S.lit){S.lit=lit;if(lit)S.boot=.9}
  S.ph+=dt*6;S.boot=Math.max(0,S.boot-dt);S.tm+=dt;S.fa+=dt;S.items.forEach(i=>{if(i.sp.t=='LD')i.rt=(S.ldp.get(i)||0)>.5?(i.rt||0)+dt:0});
  if(S.tm>=.5){S.tm=0;S.sh=calc();S.val=vtxt();const v=$('#val');if(v)v.textContent=S.val}
  if(S.lit&&S.sh.P>.05){S.kwh=Math.min(99999,S.kwh+S.sh.P*dt*S.spd/3.6e6);S.te+=dt*S.spd}
  S.items.forEach(it=>it.an&&ldAnim(it.an,S.lit?Math.min(1,(S.ldp.get(it)||0)/AP[it.sp.a].p):0,dt));
  if(S.fa>=.033){S.fa=0;const k=S.lit?1:'x'+S.lt+S.on+S.kwh+S.spd;if(S.lit||k!==S.key){S.key=k;S.draw()}}};
 S.upd=()=>{const A=S.probes.map(p=>p.pin),r0=A[0],k0=A[1],n=A.filter(Boolean).length;let pa=null,pb=null,virt=[];
  if(r0&&k0&&r0!==k0){pa=r0;pb=k0;if(k0.it.sp.t=='AC'&&r0.it.sp.t!='AC'){pa=k0;pb=r0}}else if(n==1){const p=r0||k0;if(p.it.sp.t=='AC')pa=p}
  if(pa&&pb&&!S.wires.length&&pa.it.sp.t=='AC'&&pb.it.sp.t=='LD')virt=[[other(pa),other(pb)]];
  S.cn={pa,pb,po:pa&&other(pa),virt,n};S.aoff=!S.on;S.tm=9;const R=S.sh=calc(),on=R.V>80&&S.on;let msg;
  if(!n)msg='Pasang probe merah dan hitam pada dua titik rangkaian: meter dipasang seri di jalur fasa. Sambung stop kontak ke beban dengan kabel.';
  else if(r0&&r0===k0)msg='Kedua probe di kaki yang sama: tidak ada yang diukur.';
  else if(!pa)msg='Probe merah dan hitam harus dipasang pada dua titik rangkaian (salah satunya di stop kontak).';
  else if(pb&&pa.it===pb.it)msg='Kedua probe di komponen yang sama: pasang meter seri di jalur fasa antara stop kontak dan beban.';
  else if(!S.on)msg='Saklar stop kontak OFF: tidak ada tegangan, layar padam.';
  else if(!on)msg='Tegangan di meter di bawah 80 V: sambungkan stop kontak ke meter, lalu nyalakan saklar.';
  else if(!pb)msg='Meter menyala dari stop kontak, tetapi probe kedua belum terpasang: 0 W.';
  else if(R.I<1e-3)msg=S.wires.length?'Meter menyala tetapi arus 0 A: rangkaian belum tertutup. Meter harus seri di jalur fasa, dan kabel netral (N) menyambung stop kontak ke beban.':'Meter menyala dari stop kontak, tetapi beban belum terpasang: 0 W.';
  else{const na=[...S.ldp.values()].filter(x=>x>.3).length;msg=(na>1?'Beban paralel ('+na+' alat): daya dan arus dijumlahkan. ':'')+(S.dom?MG[S.dom.sp.a]:'')}
  S.msg=msg;S.val=vtxt()}}

/* ---------- scene + UI ---------- */
const NM={mm:['Multimeter analog',buildMM,{th:0,ph:.95,d:19,y:0,z:0}],lcr:['LCR meter',buildLCR,{th:0,ph:.95,d:19,y:0,z:0}],cl:['Tang ampere',buildCL,{th:.6,ph:1.12,d:21,y:2,z:-1}],gv:['Galvanometer',buildGV,{th:0,ph:.95,d:20,y:0,z:0}],dm:['Multimeter digital',buildDM,{th:0,ph:.95,d:22,y:0,z:0}],pm:['Power meter AC',buildPM,{th:0,ph:.95,d:21,y:0,z:0}]};
function view(v){const q=NM[cur][2],k=cv.clientWidth/cv.clientHeight<.8?1.5:1;cam.go={th:q.th,ph:v=='t'?.2:v=='f'?1.38:q.ph,d:q.d*k,y:q.y,z:q.z}}
function size(){const w=$('#stage').clientWidth,h=$('#stage').clientHeight;if(!w||!h)return;R.setSize(w,h,false);CAM.aspect=w/h;CAM.updateProjectionMatrix()}
function open(m){cur=m;S={items:[],probes:[],pick:[],knobs:[],wires:[],wm:0,wa:null,upd(){},sel:null};$('#wb').classList.remove('on');SC=new T.Scene;SC.background=new T.Color(dark?'#0f1b20':'#d6e6ef');
 SC.add(new T.HemisphereLight(0xffffff,0x6a7f8c,.75));const dl=new T.DirectionalLight(0xffffff,.85);dl.position.set(6,16,10);dl.castShadow=true;dl.shadow.mapSize.set(1024,1024);Object.assign(dl.shadow.camera,{left:-16,right:16,top:16,bottom:-16,far:50});SC.add(dl);
 const gc=CT(256,256),gx=gc.getContext('2d');gx.fillStyle=dark?'#14252c':'#eaf2f7';gx.fillRect(0,0,256,256);gx.strokeStyle=dark?'#2d4955':'#a9c4d6';gx.lineWidth=3;gx.strokeRect(0,0,256,256);gx.lineWidth=1;gx.beginPath();[64,128,192].forEach(v=>{gx.moveTo(v,0);gx.lineTo(v,256);gx.moveTo(0,v);gx.lineTo(256,v)});gx.stroke();
 const gt=new T.CanvasTexture(gc);gt.wrapS=gt.wrapT=T.RepeatWrapping;gt.repeat.set(24,24);gt.anisotropy=4;const fl=mesh(new T.PlaneGeometry(48,48),new T.MeshStandardMaterial({map:gt,roughness:.9}),SC,0,0,0);fl.rotation.x=-PI/2;fl.castShadow=false;
 $('#home').hidden=true;$('#simv').hidden=false;size();setSel(null);
 NM[m][1]();const u=S.upd;S.upd=()=>{u();sfxCheck();S.items.forEach(it=>it.pins.forEach(p=>{const on=S.probes.some(q=>q.pin===p),wc=S.wires.some(w=>w.a===p||w.b===p),pe=S.wa===p;p.mt.color.set(on?'#4cff7a':pe?'#ffffff':wc?'#5ac8fa':'#ffd54a');p.mt.emissive.set(on?'#0a8a30':pe?'#888':wc?'#0a5a8a':'#a07a00')}));$('#msg').textContent=(S.wm?(S.wa?'Kabel: ketuk kaki tujuan. ':'Kabel: ketuk kaki komponen pertama. '):'')+(S.msg||'');$('#val').textContent=S.val||''};
 $('#ttl').textContent=NM[m][0];$('#steps').innerHTML=S.steps.concat(['Kabel penghubung: tekan tombol Kabel, lalu ketuk dua kaki komponen untuk menyambungnya. Susun seri atau paralel, lalu ukur dengan probe. Ketuk sebuah kabel dan tekan Hapus untuk melepasnya.']).map(s=>'<li>'+s+'</li>').join('');
 $('#pal').innerHTML='';S.pal.forEach(p=>{const b=document.createElement('button');b.className='s';b.textContent='+ '+p[0];b.onclick=()=>{if(S.items.length<14){const q=(S.spw||(()=>[(Math.random()-.5)*10,5+Math.random()*4.5]))();addItem(p[1],q[0],q[1])}S.upd()};$('#pal').appendChild(b)});
 const q=NM[m][2],k=cv.clientWidth/cv.clientHeight<.8?1.5:1;Object.assign(cam,{th:q.th,ph:q.ph,d:q.d*k,go:null});cam.t.set(0,q.y,q.z);SC.updateMatrixWorld(true);S.probes.forEach(p=>p.cab());S.upd();window.scrollTo(0,0)}
function loop(t){requestAnimationFrame(loop);if(!S||$('#simv').hidden)return;const dt=Math.min((t-last)/1000||.016,.033);last=t;
 S.knobs.forEach(k=>{const u=k.userData;u.ca+=(u.ta-u.ca)*.3;u.rot.rotation.y=-u.ca*PI/180});S.frame&&S.frame(dt);
 if(S.dirty){S.probes.forEach(p=>p.cab());S.dirty=0}
 if(cam.go){const g=cam.go;cam.th+=(g.th-cam.th)*.12;cam.ph+=(g.ph-cam.ph)*.12;cam.d+=(g.d-cam.d)*.12;cam.t.y+=(g.y-cam.t.y)*.12;cam.t.z+=(g.z-cam.t.z)*.12}
 CAM.position.set(cam.t.x+cam.d*Math.sin(cam.ph)*Math.sin(cam.th),cam.t.y+cam.d*Math.cos(cam.ph),cam.t.z+cam.d*Math.sin(cam.ph)*Math.cos(cam.th));CAM.lookAt(cam.t);R.render(SC,CAM)}
requestAnimationFrame(loop);addEventListener('resize',size);
document.querySelectorAll('.card').forEach(b=>b.onclick=()=>b.dataset.m==='mg'?openMegger():b.dataset.m==='lx'?openLux():open(b.dataset.m));
document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>view(b.dataset.v));
$('#back').onclick=()=>{$('#simv').hidden=true;$('#home').hidden=false};$('#rst').onclick=()=>open(cur);$('#wb').onclick=()=>{S.wm=!S.wm;S.wa=null;$('#wb').classList.toggle('on',S.wm);S.upd()};$('#del').onclick=delSel;
$('#cb').onchange=e=>$('#val').hidden=!e.target.checked;
