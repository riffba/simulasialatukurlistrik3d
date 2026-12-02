/* Luxmeter UT383 BT: LCD 7-segmen, tombol, dan perhitungan iluminansi. */
(function(){
var $=function(i){return document.getElementById(i)},NS='http://www.w3.org/2000/svg',svg=$('lx-svg'),
S={on:1,fc:0,hold:0,mode:0,bl:0,base:0,live:0,mx:0,mn:0,held:0},T=4.2,W=17,H=38,g=.8,
SEG={'0':'abcdef','1':'bc','2':'abdeg','3':'abcdg','4':'bcfg','5':'acdfg','6':'acdefg','7':'abc','8':'abcdefg','9':'abcdfg','-':'g','O':'abcdef','L':'def',' ':''};
function hz(a,b,y){return [[a,y+T/2],[a+T/2,y],[b-T/2,y],[b,y+T/2],[b-T/2,y+T],[a+T/2,y+T]]}
function vt(x,a,b){return [[x+T/2,a],[x+T,a+T/2],[x+T,b-T/2],[x+T/2,b],[x,b-T/2],[x,a+T/2]]}
var P={a:hz(g,W-g,0),g:hz(T/2+g,W-T/2-g,H/2-T/2),d:hz(g,W-g,H-T),f:vt(0,T/2+g,H/2-g),b:vt(W-T,T/2+g,H/2-g),e:vt(0,H/2+g,H-T/2-g),c:vt(W-T,H/2+g,H-T/2-g)},cells=[],dg=$('lx-dig');
for(var i=0;i<4;i++){var c=document.createElementNS(NS,'g'),o={};c.setAttribute('transform','translate('+i*21+' 0)');
 for(var k in P){var p=document.createElementNS(NS,'polygon');p.setAttribute('points',P[k].join(' '));p.setAttribute('class','sg');c.appendChild(p);o[k]=p}
 var q=document.createElementNS(NS,'circle');q.setAttribute('cx',W+2.1);q.setAttribute('cy',H-1.6);q.setAttribute('r',1.6);q.setAttribute('class','dp');c.appendChild(q);o.dp=q;dg.appendChild(c);cells.push(o)}
function draw(s,dp){for(var i=0;i<4;i++){var on=SEG[s.charAt(i)]||'';for(var k in P)cells[i][k].setAttribute('class','sg'+(on.indexOf(k)>=0?' on':''));cells[i].dp.setAttribute('class','dp'+(i==dp?' on':''))}}
function cur(){return S.mode==1?S.mx:S.mode==2?S.mn:S.live}
function fmt(L){if(L>2e5)return{s:'  OL',dp:-1,k:0};var k=0,v=S.fc?L/10.7639:L,s;
 if(v>=9999.5){k=1;v/=1000;s=v<100?v.toFixed(2):v.toFixed(1)}else s=(S.fc&&v<999.95)?v.toFixed(1):String(Math.round(v));
 var d=s.replace('.',''),p=s.indexOf('.'),n=d.length;while(d.length<4)d=' '+d;return{s:d,dp:p<0?-1:p-1+4-n,k:k}}
function vis(id,x){$(id).setAttribute('visibility',x?'visible':'hidden')}
function rd(){var on=S.on,f=on?fmt(S.hold?S.held:cur()):{s:'    ',dp:-1,k:0};draw(f.s,f.dp);
 vis('lx-hold',on&&S.hold);vis('lx-max',on&&S.mode==1);vis('lx-min',on&&S.mode==2);vis('lx-k',on&&f.k);vis('lx-u',on);vis('lx-bt',on);vis('lx-batt',on);
 $('lx-u').textContent=S.fc?'FC':'Lux';svg.classList.toggle('bl',!!(on&&S.bl));
 var m=$('lxmini');if(m){var t='';for(var i=0;i<4;i++){t+=f.s.charAt(i);if(i==f.dp)t+='.'}m.textContent=on?t.trim()+(f.k?' k':' ')+$('lx-u').textContent:'alat mati'}}
function tk(){var b=S.base;S.live=b>0?Math.max(0,b*(1+.004*(Math.random()*2-1))+Math.random()*1.2-.6):0;
 if(S.mode){S.mx=Math.max(S.mx,S.live);S.mn=Math.min(S.mn,S.live)}rd()}
function bt(id,fn,lg){var el=$(id),t,l,dn=0;
 function d(){if(dn)return;dn=1;l=0;el.classList.add('dn');if(lg)t=setTimeout(function(){l=1;lg();rd()},750)}
 function u(ok){if(!dn)return;dn=0;el.classList.remove('dn');clearTimeout(t);if(ok&&!l){fn();rd()}}
 el.addEventListener('pointerdown',function(e){e.preventDefault();d()});
 el.addEventListener('pointerup',function(){u(1)});el.addEventListener('pointerleave',function(){u(0)});el.addEventListener('pointercancel',function(){u(0)});
 el.addEventListener('keydown',function(e){if(e.key=='Enter'||e.key==' '){e.preventDefault();if(!e.repeat)d()}});
 el.addEventListener('keyup',function(e){if(e.key=='Enter'||e.key==' ')u(1)});el.addEventListener('blur',function(){u(0)})}
bt('lx-pw',function(){S.on=!S.on;S.hold=0;S.mode=0;S.bl=0;if(S.on)tk()});
bt('lx-un',function(){if(S.on)S.fc=!S.fc});
bt('lx-mm',function(){if(S.on){S.mode=(S.mode+1)%3;if(S.mode==1)S.mx=S.mn=S.live}},function(){S.mode=0});
bt('lx-hd',function(){if(S.on){S.hold=!S.hold;S.held=cur()}},function(){if(S.on)S.bl=!S.bl});
window.LUX={setLux:function(x){S.base=Math.max(0,+x||0);tk()},reset:function(){S.on=1;S.fc=S.hold=S.mode=S.bl=0;tk()},S:S};
setInterval(tk,450);tk();
})();

(function(){
var $=function(i){return document.getElementById(i)},XM=[-.45,-.15,.15,.45],SY=204,PX=266,
G=[['LED',90,[3,5,7,9,12,15,18],'#fff7dc'],['CFL',55,[5,8,14,20],'#eefbff'],['Pijar',12,[15,25,40,60],'#ffcf80']],
sel=$('lx-sel'),dyn=$('lx-dyn'),sn=$('lx-sens'),sc=$('lx-sc'),D=$('lxd'),Hh=$('lxh'),ss=[],dg=0,tk='';
for(var j=-6;j<=6;j++){var tx=180+j*26.6;tk+='<path d="M'+tx+' 250v'+(j%5?4:7)+'"/>'}$('lx-tk').innerHTML=tk;
for(var i=0;i<4;i++){var s=document.createElement('select');s.setAttribute('aria-label','Lampu '+(i+1));var o='<option value="">Mati</option>';
 G.forEach(function(g,gi){o+='<optgroup label="'+g[0]+'">'+g[2].map(function(w){return '<option value="'+gi+'-'+w+'">'+g[0]+' '+w+' W</option>'}).join('')+'</optgroup>'});
 s.innerHTML=o;s.onchange=upd;sel.appendChild(s);ss.push(s)}
function L(i){var v=ss[i].value;if(!v)return null;var p=v.split('-'),g=G[p[0]];return{w:+p[1],e:g[1],c:g[3]}}
function upd(){var d=+D.value,h=+Hh.value,tot=0,W=0,lm=0,per=[],R='',Gw='',B='',by=SY-d*120,sx=180+h*PX,i,l;
 for(i=0;i<4;i++){l=L(i);var e=0;if(l){var f=l.w*l.e,dx=h-XM[i];e=f/(4*Math.PI)*d/Math.pow(dx*dx+d*d,1.5);W+=l.w;lm+=f}per.push(e);tot+=e}
 for(i=0;i<4;i++){l=L(i);var x=180+XM[i]*PX;
  B+='<line x1="'+x+'" y1="8" x2="'+x+'" y2="'+(by-15)+'" stroke="#6b7780"/><rect x="'+(x-4)+'" y="'+(by-17)+'" width="8" height="7" fill="#6b7780"/>';
  if(l){var lmn=l.w*l.e;Gw+='<circle cx="'+x+'" cy="'+by+'" r="'+(16+Math.sqrt(lmn)*1.3)+'" fill="url(#lx-gl)" opacity="'+Math.min(.9,.2+lmn/1400)+'"/>';
   R+='<line x1="'+x+'" y1="'+by+'" x2="'+sx+'" y2="203" stroke="#ffe8a6" stroke-opacity="'+(tot?per[i]/tot*.8:0)+'" stroke-dasharray="3 3"/>';
   B+='<text x="'+(x+12)+'" y="'+(by+3)+'" font-family="Arial,sans-serif" font-size="9" font-weight="700" fill="#d7e6ea">'+l.w+'W</text>'}
  B+='<circle cx="'+x+'" cy="'+by+'" r="9" fill="'+(l?l.c:'#39434a')+'" stroke="#8a97a0"/>'}
 dyn.innerHTML=R+Gw+B;sn.setAttribute('transform','translate('+sx+' 0)');
 $('lxdo').textContent=d.toFixed(2)+' m';$('lxho').textContent=(h>0?'+':'')+h.toFixed(2)+' m';$('lxtw').textContent=W+' W · '+Math.round(lm)+' lm';
 $('lxth').innerHTML='Teoritis: <b>'+tot.toFixed(1)+' lux</b> ('+(tot/10.7639).toFixed(1)+' fc). Model: E = Σ (Φ / 4π) · cosθ / r², lampu dianggap sumber titik ke segala arah, sensor menghadap ke atas, tanpa pantulan ruangan. Efikasi: LED 90, CFL 55, pijar 12 lm/W. Alat menambahkan fluktuasi kecil (±0,4%) seperti sensor nyata.';
 LUX.setLux(tot)}
function mv(e){var p=sc.createSVGPoint();p.x=e.clientX;p.y=e.clientY;Hh.value=Math.max(-.6,Math.min(.6,(p.matrixTransform(sc.getScreenCTM().inverse()).x-180)/PX)).toFixed(2);upd()}
sc.onpointerdown=function(e){dg=1;sc.setPointerCapture(e.pointerId);mv(e)};sc.onpointermove=function(e){if(dg)mv(e)};sc.onpointerup=sc.onpointercancel=function(){dg=0};
sn.onkeydown=function(e){var k=e.key=='ArrowRight'?.02:e.key=='ArrowLeft'?-.02:0;if(k){e.preventDefault();Hh.value=Math.max(-.6,Math.min(.6,+Hh.value+k)).toFixed(2);upd()}};
D.oninput=Hh.oninput=upd;
function setv(a){a.forEach(function(v,i){ss[i].value=v});upd()}
var PR=[['Semua mati',['','','','']],['1× LED 9 W',['0-9','','','']],['4× LED 9 W',['0-9','0-9','0-9','0-9']],['Campuran',['0-5','1-14','2-40','0-12']]];
PR.forEach(function(p){var b=document.createElement('button');b.className='s';b.textContent=p[0];b.onclick=function(){setv(p[1])};$('lxpre').appendChild(b)});
function reset(){D.value=.5;Hh.value=0;LUX.reset();setv(['0-9','','',''])}
$('lxReset').onclick=reset;
var home=$('home'),v=$('lxv');window.openLux=function(){home.hidden=true;v.hidden=false;window.scrollTo(0,0)};$('lxBack').onclick=function(){v.hidden=true;home.hidden=false};
reset();
})();
