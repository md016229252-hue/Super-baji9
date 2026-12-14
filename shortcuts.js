(function(){
  function openLayer(id){
    var layer=document.getElementById(id); if(!layer) return;
    layer.classList.remove('closing'); layer.classList.add('active');
    layer.setAttribute('aria-hidden','false');
    document.body.style.overflow='hidden';
  }
  function closeLayer(id){
    var layer=document.getElementById(id); if(!layer) return;
    layer.classList.remove('active','closing');
    layer.setAttribute('aria-hidden','true');
    if(!document.querySelector('.overlay.active, .overlay-deposit.active')) document.body.style.overflow='';
  }
  document.addEventListener('DOMContentLoaded',function(){
    var floats=document.querySelectorAll('.floating-social .floating-gif-wrapper');
    if(floats[0]){floats[0].setAttribute('role','button');floats[0].setAttribute('aria-label','ট্রেজার বোনাস খুলুন');floats[0].setAttribute('tabindex','0');floats[0].addEventListener('click',function(){openLayer('overlay');});floats[0].addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();openLayer('overlay');}});}
    if(floats[1]){floats[1].setAttribute('role','button');floats[1].setAttribute('aria-label','সোনার ডিমের পুরস্কার খুলুন');floats[1].setAttribute('tabindex','0');floats[1].addEventListener('click',function(){openLayer('overlayDeposit');});floats[1].addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();openLayer('overlayDeposit');}});}
    var nav=document.querySelector('.bottom-nav');
    var home=document.getElementById('homeView');
    var homeWrap=document.getElementById('homeWrapper');
    if(nav && home && homeWrap && home.classList.contains('active') &&
       homeWrap.style.display === 'flex' && !document.body.classList.contains('ck-guest')) {
      nav.classList.remove('nav-hidden');
    }
    var floating=document.querySelector('.floating-social');
    if(floating && home && home.classList.contains('active')) floating.classList.remove('floating-hidden');
    var vipClose=document.getElementById('closeBottom'); if(vipClose) vipClose.addEventListener('click',function(){closeLayer('overlay');});
    var eggClose=document.getElementById('depositCloseBottom'); if(eggClose) eggClose.addEventListener('click',function(){closeLayer('overlayDeposit');});
  });
})();
