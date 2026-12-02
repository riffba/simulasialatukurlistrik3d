/* Menentukan mode tampilan awal (hp/lp) sebelum halaman digambar. Dimuat di <head>. */
(function(){var s=null;try{s=localStorage.getItem('lab-view')}catch(e){}document.documentElement.dataset.view=s=='hp'||s=='lp'?s:(innerWidth<=820||(matchMedia('(pointer:coarse)').matches&&innerWidth<=1100)?'hp':'lp')})()
