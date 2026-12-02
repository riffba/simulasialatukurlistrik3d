/* Tombol pilih tampilan HP/Laptop + penyimpanan pilihan di localStorage. */
(function(){var d=document.documentElement,k='lab-view',bs=document.querySelectorAll('[data-vw]'),
saved=function(){try{var s=localStorage.getItem(k);return s=='hp'||s=='lp'?s:null}catch(e){return null}},
auto=function(){return innerWidth<=820||(matchMedia('(pointer:coarse)').matches&&innerWidth<=1100)?'hp':'lp'};
function apply(v){d.dataset.view=v;bs.forEach(function(b){var o=b.dataset.vw==v;b.classList.toggle('on',o);b.setAttribute('aria-pressed',o)});setTimeout(function(){dispatchEvent(new Event('resize'))},30)}
bs.forEach(function(b){b.onclick=function(){try{localStorage.setItem(k,b.dataset.vw)}catch(e){}apply(b.dataset.vw)}});
addEventListener('resize',function(){if(!saved()&&d.dataset.view!=auto())apply(auto())});apply(saved()||auto())})();
