/* Megger: aset SVG 2D (insulation tester MY10 + kabel LINE/EARTH). */
(function(){
  var NS='http://www.w3.org/2000/svg', CX=180, CY=210, A0=-43.2, SPAN=86.4;
  var $=function(i){return document.getElementById(i)};
  var needle=$('mg-needle'), gS=$('mg-scales'), face=$('mg-face'), btn=$('mg-btn'), slide=$('mg-slide'), readEl=$('mg-read'), svg=$('mg-my10');

  // Peta skala MΩ: [nilai, posisi 0..1 dari kiri (∞) ke kanan (0)]
  var MP=[[0,1],[0.1,.94],[0.2,.87],[0.5,.76],[1,.67],[2,.58],[5,.46],[10,.36],[20,.27],[50,.16],[100,.08],[1000,0]];
  var LAB=[['∞',0],['100',.08],['50',.16],['20',.27],['10',.36],['5',.46],['2',.58],['1',.67],['0.5',.76],['0.2',.87],['0.1',.94],['0',1]];
  var BATT_ANGLE=17;

  function fracOf(v){
    if(v>=1000)return 0; if(v<=0)return 1;
    for(var i=0;i<MP.length-1;i++){var a=MP[i],b=MP[i+1];
      if(v>=a[0]&&v<=b[0]){
        var t=i===0?(v-a[0])/(b[0]-a[0]):(Math.log(v)-Math.log(a[0]))/(Math.log(b[0])-Math.log(a[0]));
        return a[1]+(b[1]-a[1])*t;
      }}
    return 0;
  }
  function valOf(f){
    f=Math.max(0,Math.min(1,f)); if(f<=0.012)return Infinity;
    for(var i=0;i<MP.length-1;i++){var a=MP[i],b=MP[i+1];
      if(f<=a[1]&&f>=b[1]){
        var t=(f-a[1])/(b[1]-a[1]);
        return i===0?a[0]+(b[0]-a[0])*t:Math.exp(Math.log(a[0])+(Math.log(b[0])-Math.log(a[0]))*t);
      }}
    return 0;
  }
  function fmt(v){return v===Infinity?'∞':(v>=10?v.toFixed(0):v>=1?v.toFixed(1):v.toFixed(2))}

  // ---------- gambar skala ----------
  function P(r,deg){var t=deg*Math.PI/180;return [CX+r*Math.sin(t),CY-r*Math.cos(t)]}
  function el(n,at,p){var e=document.createElementNS(NS,n);for(var k in at)e.setAttribute(k,at[k]);if(p)p.appendChild(e);return e}
  function arc(r,a0,a1,at){var p0=P(r,a0),p1=P(r,a1);return el('path',Object.assign({d:'M'+p0[0]+' '+p0[1]+' A'+r+' '+r+' 0 0 1 '+p1[0]+' '+p1[1],fill:'none'},at),gS)}
  function tick(r0,r1,deg,w){var a=P(r0,deg),b=P(r1,deg);el('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:'#1d1d1b','stroke-width':w,'stroke-linecap':'round'},gS)}

  // skala MΩ (busur luar)
  arc(147,A0,A0+SPAN,{stroke:'#1d1d1b','stroke-width':1.4});
  for(var i=0;i<LAB.length;i++){
    var a=A0+LAB[i][1]*SPAN; tick(147,137,a,1.7);
    var p=P(158,a), t=el('text',{x:p[0],y:p[1]+3.5,'class':'sc','text-anchor':'middle'},gS); t.textContent=LAB[i][0];
    if(i<LAB.length-1){var n=LAB[i+1][1]; for(var k=1;k<4;k++)tick(147,142,a+(LAB[i][1]+(n-LAB[i][1])*k/4-LAB[i][1])*SPAN,.8);}
  }
  // skala tegangan (busur dalam): 100 V = -26°, 500 V = +40.5°
  function vAng(v){return -26+(v-100)*(66.5/400)}
  arc(108,vAng(100),vAng(500),{stroke:'#1d1d1b','stroke-width':1.1});
  for(var v=100;v<=500;v+=50){
    var major=v%100===0; tick(108,major?100:103,vAng(v),major?1.4:.8);
    if(major){var q=P(92,vAng(v)), tx=el('text',{x:q[0],y:q[1]+3,'class':'sv','text-anchor':'middle'},gS); tx.textContent=v;}
  }
  var vu=P(92,vAng(500)); var vt=el('text',{x:vu[0]+14,y:vu[1]+10,'class':'sv'},gS); vt.textContent='V';
  // pita BATT
  arc(60,4,30,{stroke:'#2a8a3a','stroke-width':4,'stroke-linecap':'butt'});
  var bt=el('text',{x:175,y:159,'class':'sv','text-anchor':'end'},gS); bt.textContent='BATT';

  // ---------- logika jarum ----------
  var ang=-44, saved=-44, batt=false;
  function apply(a,silent,tt){
    ang=a; needle.style.transform='rotate('+a+'deg)';
    var f=(a-A0)/SPAN, v=valOf(f), txt=batt?'Baterai: baik':(tt||fmt(v)+' MΩ');
    readEl.textContent=txt;
    if(!batt)slide.value=Math.round(Math.max(0,Math.min(1,f))*1000);
    if(!silent)document.dispatchEvent(new CustomEvent('my10:change',{detail:{megohm:v,text:txt,batt:batt}}));
  }
  function setMegohm(v){batt=false;apply(A0+fracOf(v)*SPAN,false,v>=1000?'∞ MΩ':v>=100?'> 100 MΩ':null)}
  function battCheck(on){
    if(on&&!batt){saved=ang;batt=true;btn.classList.add('down');apply(BATT_ANGLE)}
    else if(!on&&batt){batt=false;btn.classList.remove('down');apply(saved)}
  }

  // seret di area skala
  var drag=false;
  function fromEvent(e){
    var m=svg.getScreenCTM().inverse(), p=svg.createSVGPoint(); p.x=e.clientX; p.y=e.clientY; p=p.matrixTransform(m);
    var a=Math.atan2(p.x-CX,-(p.y-CY))*180/Math.PI;
    batt=false; btn.classList.remove('down'); apply(Math.max(-44,Math.min(A0+SPAN+1.5,a)));
  }
  face.addEventListener('pointerdown',function(e){drag=true;needle.classList.add('drag');face.classList.add('drag');face.setPointerCapture(e.pointerId);fromEvent(e)});
  face.addEventListener('pointermove',function(e){if(drag)fromEvent(e)});
  var up=function(){drag=false;needle.classList.remove('drag');face.classList.remove('drag')};
  face.addEventListener('pointerup',up); face.addEventListener('pointercancel',up);

  // tombol BATT CHECK (tahan)
  btn.addEventListener('pointerdown',function(e){btn.setPointerCapture(e.pointerId);battCheck(true);e.preventDefault()});
  btn.addEventListener('pointerup',function(){battCheck(false)});
  btn.addEventListener('pointercancel',function(){battCheck(false)});
  btn.addEventListener('keydown',function(e){if((e.key===' '||e.key==='Enter')&&!e.repeat){battCheck(true);e.preventDefault()}});
  btn.addEventListener('keyup',function(e){if(e.key===' '||e.key==='Enter')battCheck(false)});

  slide.addEventListener('input',function(){batt=false;btn.classList.remove('down');apply(A0+(slide.value/1000)*SPAN)});

  // ---------- kabel LINE & EARTH ----------
  var LL=460, ATT=66, MAXD=LL+ATT-6, X0=-228, X1=348, Y0=16, Y1=548, TX=13;
  var LC={
    earth:{name:'EARTH',cable:'#232326',hl:'#8d8d95',boot:'url(#mg-bootBlack)',edge:'#050506',ty:84, tip:[-200,196]},
    line: {name:'LINE', cable:'#d93025',hl:'#ff9d93',boot:'url(#mg-bootRed)',  edge:'#8e130d',ty:136,tip:[-140,262]}
  };
  var LS={}, touching=false;
  var TEETH='M0,-5.5 L24,-4 L27.5,-2.5 L27.5,-.4 L25,-1.6 L22.5,-.4 L20,-1.6 L17.5,-.4 L15,-1.6 L12.5,-.4 L10,-1.6 L7.5,-.4 L5,-1.6 L0,-1 Z';
  function clipMarkup(c){return ''+
    '<g transform="translate(-26 0)">'+
      '<g class="jawL"><g transform="scale(1 -1)"><path d="'+TEETH+'" fill="url(#mg-metal)" stroke="#6b7076" stroke-width=".6" stroke-linejoin="round"/></g></g>'+
      '<g class="jawU"><path d="'+TEETH+'" fill="url(#mg-metal)" stroke="#6b7076" stroke-width=".6" stroke-linejoin="round"/></g>'+
      '<circle r="1.6" fill="#555b61"/>'+
    '</g>'+
    '<rect x="-31" y="-6.5" width="9" height="13" rx="2.5" fill="url(#mg-metal)" stroke="#6b7076" stroke-width=".6"/>'+
    '<path class="boot" d="M-24,-9.5 C-30,-12 -40,-12.5 -46,-10.5 C-52,-8.5 -58,-6 -64,-5 L-64,5 C-58,6 -52,8.5 -46,10.5 C-40,12.5 -30,12 -24,9.5 Z" fill="'+c.boot+'" stroke="'+c.edge+'" stroke-width="1.2" stroke-linejoin="round"/>'+
    '<path d="M-64,-3.6 L-68,-3.6 L-68,3.6 L-64,3.6 Z" fill="'+c.boot+'" stroke="'+c.edge+'" stroke-width="1"/>'+
    '<g stroke="#000" stroke-opacity=".22" stroke-width="1" fill="none"><path d="M-33,-9.8 V9.8 M-38,-10.6 V10.6 M-43,-10.2 V10.2"/></g>'+
    '<path d="M-27,-8 C-34,-10.4 -44,-10.6 -52,-8" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="1.8" stroke-linecap="round"/>';
  }
  function nrm(x,y,fb){var d=Math.hypot(x,y);return d>0.001?{x:x/d,y:y/d}:fb}
  function cl(v,a,b){return Math.max(a,Math.min(b,v))}
  function ptr(e){var q=svg.createSVGPoint();q.x=e.clientX;q.y=e.clientY;return q.matrixTransform(svg.getScreenCTM().inverse())}

  function layout(s){
    var A=s.A, tip=s.tip, u=nrm(tip.x-A.x,tip.y-A.y,{x:-1,y:0}), b, c1, c2;
    for(var i=0;i<3;i++){
      b={x:tip.x-ATT*u.x,y:tip.y-ATT*u.y};
      var vx=b.x-A.x, vy=b.y-A.y, d=Math.hypot(vx,vy), slack=Math.max(0,LL-d);
      var sag=Math.min(Math.sqrt(3*Math.max(d,80)*slack/8),190), h=sag/0.75, stub=Math.min(60,d*.35)*Math.min(1,slack/60);
      c1={x:A.x-stub,y:A.y+h*.9}; c2={x:b.x-vx*.3,y:b.y-vy*.3+h};   // kabel menjuntai ke bawah (gravitasi)
      u=nrm(b.x-c2.x,b.y-c2.y,u);
    }
    var dd='M'+A.x+' '+A.y+' C'+c1.x.toFixed(1)+' '+c1.y.toFixed(1)+' '+c2.x.toFixed(1)+' '+c2.y.toFixed(1)+' '+b.x.toFixed(1)+' '+b.y.toFixed(1);
    s.base.setAttribute('d',dd); s.hl.setAttribute('d',dd); s.hit.setAttribute('d',dd);
    s.clip.setAttribute('transform','translate('+tip.x.toFixed(1)+' '+tip.y.toFixed(1)+') rotate('+(Math.atan2(u.y,u.x)*180/Math.PI).toFixed(1)+')');
  }
  // ---------- sampel alat listrik & logika pengukuran ----------
  var smp='iron', cond='baik', condHid=false, TERM=[], lastKey='';
  var SMP={                      // tahanan isolasi L-E (MΩ) menurut kondisi; N-E dibuat 18% lebih tinggi
    iron:  {n:'Setrika listrik 1000 W',        R:{baik:850,lembap:3.2,bocor:0.18}},
    cooker:{n:'Rice cooker 450 W',             R:{baik:620,lembap:4.5,bocor:0.35}},
    motor: {n:'Motor induksi 1 fasa ¼ HP',     R:{baik:480,lembap:1.6,bocor:0.06}}
  };
  var WIRE={L:'#8a5a2b',N:'#2f6fc4',E:'#6fae2f'}, TLAB={L:'L · Fasa',N:'N · Netral',E:'E · Bodi'}, TPOS={L:-10,N:70,E:150}, TY=508;
  function art(n){
    if(n==='iron')return '<path d="M-28 456 H188 Q214 456 206 424 Q196 392 160 384 H18 Q-18 384 -28 424 Z" fill="#4f86c6" stroke="#2c5a8f" stroke-width="2"/>'+
      '<path d="M34 386 Q40 338 92 338 H132 Q158 342 160 386" fill="none" stroke="#2b2c2f" stroke-width="12" stroke-linecap="round"/>'+
      '<rect x="-34" y="456" width="244" height="9" rx="4" fill="#c3c8cd" stroke="#8a9096"/><circle cx="170" cy="414" r="9" fill="#e8e8e4" stroke="#888"/><path d="M-4 418 H110" stroke="#fff" stroke-opacity=".3" stroke-width="3"/>';
    if(n==='cooker')return '<path d="M-6 372 Q70 300 146 372 Z" fill="#d9dde1" stroke="#9aa0a6" stroke-width="2"/><circle cx="70" cy="330" r="5" fill="#8a9096"/>'+
      '<rect x="-18" y="372" width="176" height="92" rx="14" fill="#f1ede1" stroke="#b9b39f" stroke-width="2"/>'+
      '<rect x="-30" y="400" width="14" height="30" rx="5" fill="#2b2c2f"/><rect x="144" y="400" width="14" height="30" rx="5" fill="#2b2c2f"/>'+
      '<rect x="48" y="424" width="44" height="16" rx="5" fill="#d33a2c"/><text x="70" y="436" text-anchor="middle" font-size="8" font-weight="700" fill="#fff" font-family="Arial,sans-serif">COOK</text>';
    var f='';for(var i=0;i<8;i++)f+='M'+(-12+i*22)+' 356 V440 ';
    return '<rect x="-30" y="352" width="188" height="92" rx="12" fill="#3d6f9b" stroke="#264a6a" stroke-width="2"/><path d="'+f+'" stroke="#264a6a" stroke-width="3"/>'+
      '<ellipse cx="-30" cy="398" rx="10" ry="46" fill="#2f5a80" stroke="#264a6a" stroke-width="2"/><rect x="158" y="388" width="34" height="20" rx="3" fill="#b9bec4" stroke="#7d8389"/>'+
      '<rect x="38" y="326" width="54" height="26" rx="4" fill="#2b2c2f"/><rect x="104" y="318" width="38" height="34" rx="8" fill="#1f4e8c" stroke="#16365f"/>'+
      '<text x="123" y="340" text-anchor="middle" font-size="11" font-weight="700" fill="#fff" font-family="Arial,sans-serif">C</text><rect x="-22" y="444" width="170" height="14" rx="3" fill="#2b2c2f"/>';
  }
  function drawSample(){
    var h='<rect x="-236" y="296" width="584" height="256" rx="14" style="fill:var(--card);stroke:var(--bd)" stroke-width="1.5"/>'+
      '<text x="-226" y="312" font-size="9" font-weight="700" font-family="Arial,sans-serif" style="fill:var(--mut)">MEJA UJI · SAMPEL</text>'+
      '<text x="70" y="316" text-anchor="middle" font-size="13" font-weight="700" font-family="Arial,sans-serif" style="fill:var(--fg)">'+SMP[smp].n+'</text>'+art(smp);
    ['L','N','E'].forEach(function(k){
      h+='<path d="M'+TPOS[k]+' '+(TY-11)+' V466" stroke="'+WIRE[k]+'" stroke-width="3.5" fill="none"/>'+
        '<circle data-r="'+k+'" cx="'+TPOS[k]+'" cy="'+TY+'" r="16" fill="none" stroke="#2ecc71" stroke-width="3" opacity="0"/>'+
        '<circle cx="'+TPOS[k]+'" cy="'+TY+'" r="11" fill="'+WIRE[k]+'" stroke="#222" stroke-width="1.5"/><circle cx="'+TPOS[k]+'" cy="'+TY+'" r="5.5" fill="url(#mg-metal)"/>'+
        '<text x="'+TPOS[k]+'" y="'+(TY+30)+'" text-anchor="middle" font-size="11" font-weight="700" font-family="Arial,sans-serif" style="fill:var(--fg)">'+TLAB[k]+'</text>';
    });
    var g=document.getElementById('mg-bench'); g.innerHTML=h;
    TERM=['L','N','E'].map(function(k){return {k:k,x:TPOS[k],y:TY,ring:g.querySelector('[data-r="'+k+'"]')}});
  }
  function nearT(x,y,r){var b=null,bd=r;TERM.forEach(function(t){var d=Math.hypot(t.x-x,t.y-y);if(d<=bd){bd=d;b=t}});return b}
  function checkTouch(force){
    var e=LS.earth.tip, l=LS.line.tip, touch=Math.hypot(e.x-l.x,e.y-l.y)<16, ne=nearT(e.x,e.y,17), nl=nearT(l.x,l.y,17), R=1000, msg;
    TERM.forEach(function(t){t.ring.setAttribute('opacity',(t===ne||t===nl)?1:0)});
    if(touch){R=0;msg='Kedua klip bersentuhan (hubung singkat): jarum 0 M\u03a9.'}
    else if(nl&&ne){
      var pr=[nl.k,ne.k].sort().join('');
      if(pr==='LN'){R=0;msg='LINE \u2192 L, EARTH \u2192 N: kontinuitas elemen atau belitan, jarum 0 M\u03a9. Ini bukan isolasi buruk; ukur isolasi ke E (bodi).'}
      else{
        R=SMP[smp].R[cond]*(pr==='EN'?1.18:1);
        var rt=R>=100?'> 100 M\u03a9':fmt(R)+' M\u03a9', vd=R>=1?'Isolasi layak (\u2265 1 M\u03a9, patokan praktikum).':R>=0.5?'Waspada: isolasi menurun.':'Buruk: isolasi bocor, jangan dioperasikan.';
        msg='LINE \u2192 '+nl.k+', EARTH \u2192 '+ne.k+': '+rt+'. '+vd;
      }
    }else if(nl||ne)msg='Satu klip belum menjepit terminal: rangkaian terbuka, jarum \u221e.';
    else msg='Dekatkan klip LINE dan EARTH ke terminal L, N, atau E pada sampel.';
    document.getElementById('mg-info').textContent=msg;
    var key=R+'|'+smp+cond+(nl?nl.k:'-')+(ne?ne.k:'-')+touch;
    if(force||key!==lastKey){
      lastKey=key; touching=touch; setMegohm(R);
      document.dispatchEvent(new CustomEvent('my10:leads',{detail:{touching:touch,line:nl&&nl.k,earth:ne&&ne.k,megohm:R,sample:smp}}));
    }
  }
  function setSample(n){if(!SMP[n])return; smp=n; drawSample(); document.querySelectorAll('[data-sm]').forEach(function(b){b.classList.toggle('on',b.dataset.sm===n)}); checkTouch(true)}
  function setCond(c){
    condHid=(c==='acak'); if(condHid)c=['baik','lembap','bocor'][Math.floor(Math.random()*3)]; cond=c;
    document.querySelectorAll('[data-cd]').forEach(function(b){b.classList.toggle('on',condHid?b.dataset.cd==='acak':b.dataset.cd===c)}); checkTouch(true);
  }
  function setTip(k,x,y){
    var s=LS[k]; x=cl(x,X0,X1); y=cl(y,Y0,Y1); var sn=nearT(x,y,16); if(sn){x=sn.x;y=sn.y}   // klip menempel di terminal sampel
    var dx=x-s.A.x, dy=y-s.A.y, d=Math.hypot(dx,dy);
    if(d>MAXD){x=s.A.x+dx/d*MAXD; y=s.A.y+dy/d*MAXD}
    else if(d<30){var u=nrm(dx,dy,{x:-1,y:0}); x=s.A.x+u.x*30; y=s.A.y+u.y*30}
    s.tip.x=cl(x,X0,X1); s.tip.y=cl(y,Y0,Y1); layout(s); checkTouch();
    document.dispatchEvent(new CustomEvent('lead:move',{detail:{lead:k,tip:{x:s.tip.x,y:s.tip.y}}}));
  }
  function setOpen(k,open){
    var s=LS[k]; s.open=!!open; s.clip.classList.toggle('open',s.open); s.clip.setAttribute('aria-pressed',String(s.open));
    document.dispatchEvent(new CustomEvent('lead:clip',{detail:{lead:k,open:s.open}}));
  }
  function buildLead(k){
    var c=LC[k], s=LS[k]={A:{x:TX-38,y:c.ty},tip:{x:c.tip[0],y:c.tip[1]},open:false};
    var g=el('g',{filter:'url(#mg-lsh)'},svg); s.g=g;
    s.base=el('path',{fill:'none',stroke:c.cable,'stroke-width':6,'stroke-linecap':'round'},g);
    s.hl=el('path',{fill:'none',stroke:c.hl,'stroke-width':1.6,'stroke-opacity':.55,'stroke-linecap':'round',transform:'translate(-.8 -1.3)'},g);
    s.hit=el('path',{'class':'hit','aria-hidden':'true'},g);
    // steker (plug) yang tertancap di terminal
    var y=c.ty;
    el('rect',{x:TX-7,y:y-2.6,width:10,height:5.2,rx:1.5,fill:'url(#mg-metal)',stroke:'#6b7076','stroke-width':.6},g);
    el('path',{d:'M'+(TX-8)+','+(y-5.5)+' H'+(TX-30)+' Q'+(TX-33)+','+(y-5.5)+' '+(TX-33)+','+(y-3)+' V'+(y+3)+' Q'+(TX-33)+','+(y+5.5)+' '+(TX-30)+','+(y+5.5)+' H'+(TX-8)+' Z',fill:c.boot,stroke:c.edge,'stroke-width':1},g);
    el('rect',{x:TX-38,y:y-3.2,width:6,height:6.4,fill:c.boot,stroke:c.edge,'stroke-width':.8},g);
    el('path',{d:'M'+(TX-14)+','+(y-5)+' V'+(y+5)+' M'+(TX-19)+','+(y-5)+' V'+(y+5)+' M'+(TX-24)+','+(y-5)+' V'+(y+5),stroke:'#000','stroke-opacity':.25,'stroke-width':1},g);
    // klip buaya (ujung bebas)
    var cg=el('g',{'class':'clip',tabindex:0,role:'button','aria-label':'Klip '+c.name+' (seret; klik untuk buka atau tutup)','aria-pressed':'false'},g);
    cg.innerHTML=clipMarkup(c); s.clip=cg;
    [cg,s.hit].forEach(function(node){
      var st=null;
      node.addEventListener('pointerdown',function(e){
        g.parentNode.appendChild(g); st={p:ptr(e),x:s.tip.x,y:s.tip.y,m:false};
        node.classList.add('drag'); node.setPointerCapture(e.pointerId); e.preventDefault();
      });
      node.addEventListener('pointermove',function(e){
        if(!st)return; var q=ptr(e), dx=q.x-st.p.x, dy=q.y-st.p.y;
        if(Math.hypot(dx,dy)>4)st.m=true; if(st.m)setTip(k,st.x+dx,st.y+dy);
      });
      node.addEventListener('pointerup',function(){node.classList.remove('drag'); if(st&&!st.m&&node===cg)setOpen(k,!s.open); st=null});
      node.addEventListener('pointercancel',function(){node.classList.remove('drag');st=null});
    });
    cg.addEventListener('keydown',function(e){
      var m={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,-10],ArrowDown:[0,10]}[e.key];
      if(m){setTip(k,s.tip.x+m[0],s.tip.y+m[1]);e.preventDefault()}
      else if(e.key==='Enter'||e.key===' '){setOpen(k,!s.open);e.preventDefault()}
    });
    layout(s);
  }
  function resetLeads(){
    Object.keys(LC).forEach(function(k){var s=LS[k],c=LC[k]; s.tip.x=c.tip[0]; s.tip.y=c.tip[1]; setOpen(k,false); layout(s)});
    checkTouch();
  }
  Object.keys(LC).forEach(buildLead);
  document.querySelectorAll('[data-sm]').forEach(function(b){b.addEventListener('click',function(){setSample(b.dataset.sm)})});
  document.querySelectorAll('[data-cd]').forEach(function(b){b.addEventListener('click',function(){setCond(b.dataset.cd)})});
  drawSample(); checkTouch(true);

  window.MY10={setMegohm:setMegohm,battCheck:battCheck,read:function(){return {megohm:valOf((ang-A0)/SPAN),batt:batt}},
    setSample:setSample,setCondition:setCond,leads:{get:function(k){var s=LS[k];return {tip:{x:s.tip.x,y:s.tip.y},open:s.open}},setTip:setTip,setOpen:setOpen,reset:resetLeads}};
  apply(-44,true);
})();
(function(){const home=document.getElementById('home'),mg=document.getElementById('mgv');
window.openMegger=()=>{home.hidden=true;mg.hidden=false;window.scrollTo(0,0)};
document.getElementById('mgBack').onclick=()=>{mg.hidden=true;home.hidden=false};
document.getElementById('mgReset').onclick=()=>{MY10.leads.reset();MY10.setMegohm(1000)}})();
/* ---------- efek suara megger: salah.wav dan benar.wav (dibuat dengan Python: Python/buat_aset.py) ---------- */
(function(){
  var DIR=document.currentScript?new URL('../assets/audio/',document.currentScript.src).href:'assets/audio/';
  var SND={salah:new Audio(DIR+'salah.wav'),benar:new Audio(DIR+'benar.wav')}, last=null;
  document.addEventListener('my10:leads',function(e){
    var d=e.detail, st=null;
    if(d.touching)st='salah';                                   // kedua klip bersentuhan
    else if(d.line&&d.earth)st=([d.line,d.earth].sort().join('')==='LN')?'salah':'benar';   // L-N salah; yang melibatkan E benar
    if(st&&st!==last){var s=SND[st];s.currentTime=0;s.play().catch(function(){})}   // bunyi hanya saat status berubah
    last=st;
  });
})();
