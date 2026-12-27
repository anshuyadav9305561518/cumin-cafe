(function(){
  const API='https://script.google.com/macros/s/AKfycbxURq_o5w10UE5G6alUbuddComf7HcfARsbXDWQ2d2Rq3BnRYwm9TVRBoobNq01DKkz/exec';
  function apply(list){
    if(!list||!list.length)return;
    Object.keys(MENU).forEach(k=>delete MENU[k]);
    list.filter(m=>m.available).forEach(m=>{
      const row=[m.name,m.price2?{S:m.price,M:m.price2}:m.price];
      if(m.cat==='Pastas')row.push('pasta');
      (MENU[m.cat]=MENU[m.cat]||[]).push(row);
    });
    cats.length=0;cats.push(...Object.keys(MENU));
    if(!MENU[activeCat])activeCat=cats[0];
    Object.keys(cart).forEach(k=>{const i=cart[k];if(!(MENU[i.cat]||[]).some(r=>r[0]===i.name))delete cart[k]});
    renderTabs();if(activeCat)renderMenu();updateCartBar();
  }
  fetch(API+'?action=menu').then(r=>r.json()).then(r=>{if(r.ok)apply(r.menu)}).catch(()=>{});
  const btn=document.getElementById('send-wa'),old=btn.onclick;
  btn.onclick=function(){
    const v=id=>document.getElementById(id).value.trim();
    const q=new URLSearchParams({action:'order',token:orderToken,name:v('f-name'),phone:v('f-phone'),
      address:'Villa '+v('f-villa')+', Phase '+v('f-phase')+' '+v('f-landmark'),
      items:items().map(i=>i.qty+'x '+i.name+(i.variant?' ('+i.variant+')':'')).join(', '),total:total()});
    fetch(API+'?'+q,{mode:'no-cors',keepalive:true}).catch(()=>{});
    old.call(this);
  };
})();
