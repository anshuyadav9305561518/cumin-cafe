(function(){
  const API='https://script.google.com/macros/s/AKfycbxURq_o5w10UE5G6alUbuddComf7HcfARsbXDWQ2d2Rq3BnRYwm9TVRBoobNq01DKkz/exec';
  const $=id=>document.getElementById(id);

  const css=document.createElement('style');
  css.textContent=':root{--bg:#f3ecd9;--border:#d8d0b8}.header{text-align:center;padding:22px 16px;border-radius:18px}.header .t{font-size:30px;font-weight:800}.header .s{font-size:14px}.row{background:#fff;border:1px solid var(--border);border-radius:14px;padding:12px;margin-bottom:8px}button{border-radius:12px}#trk{position:fixed;inset:0;z-index:20;background:#f3ecd9;color:#2f3b25;overflow:auto;padding:28px 20px;text-align:center}#trk .box{max-width:380px;margin:auto}#trk .st{background:#fff;border:2px solid #d8d0b8;border-radius:14px;padding:14px;margin:8px 0;opacity:.45}#trk .st.on{opacity:1;border-color:#2f3b25;font-weight:700}#trk .st.now{background:#2f3b25;color:#f3ecd9}';
  document.head.appendChild(css);
  document.querySelector('.header .t').textContent='Cumin';
  document.querySelector('.header .s').textContent='The green bistro • Scan • Order • Track';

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

  let timer=null;
  const read=()=>{try{const o=JSON.parse(localStorage.getItem('cm_track'));return o&&Date.now()-o.at<6*3600000?o:null}catch(e){return null}};
  const STEPS=['Order sent','Accepted, being prepared','Ready','Out for delivery','Delivered'];
  function show(status){
    const o=read();if(!o)return;
    let box=$('trk');
    if(!box){box=document.createElement('div');box.id='trk';document.body.appendChild(box)}
    let n={New:0,Accepted:1,Preparing:1,Ready:2,'Out for delivery':3,Delivered:4}[status];
    if(String(status).indexOf('Paid')===0)n=4;
    let msg='Waiting for the cafe to accept your order';
    if(n===1)msg='Accepted! Ready in about '+o.eta;
    if(n===2)msg='Your food is ready';
    if(n===3)msg='Your order is on the way';
    if(n===4)msg='Delivered. Enjoy your food!';
    if(status==='Cancelled')msg='Sorry, the cafe could not accept this order';
    if(status==='Offline')msg='Checking status...';
    box.innerHTML='<div class="box"><h2>Order '+o.token+'</h2><p><b>'+msg+'</b></p>'+
      (status==='Cancelled'?'':STEPS.map((s,i)=>'<div class="st'+(i<=n?' on':'')+(i===n?' now':'')+'">'+s+'</div>').join(''))+
      '<button id="trk-new">New order</button></div>';
    $('trk-new').onclick=()=>{localStorage.removeItem('cm_track');location.reload()};
  }
  let last='Offline';
  async function poll(){
    const o=read();if(!o)return clearInterval(timer);
    try{
      const r=await (await fetch(API+'?'+new URLSearchParams({action:'track',token:o.token,phone:o.phone}))).json();
      if(r.ok&&r.status){last=r.status;show(last)}
    }catch(e){}
  }
  function start(){show(last);poll();clearInterval(timer);timer=setInterval(poll,8000)}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&read())poll()});

  const btn=$('send-wa'),old=btn.onclick;
  btn.onclick=function(){
    const v=id=>$(id).value.trim();
    const q=new URLSearchParams({action:'order',token:orderToken,name:v('f-name'),phone:v('f-phone'),
      address:'Villa '+v('f-villa')+', Phase '+v('f-phase')+' '+v('f-landmark'),
      items:items().map(i=>i.qty+'x '+i.name+(i.variant?' ('+i.variant+')':'')).join(', '),total:total()});
    fetch(API+'?'+q,{mode:'no-cors',keepalive:true}).catch(()=>{});
    localStorage.setItem('cm_track',JSON.stringify({token:orderToken,phone:v('f-phone'),eta:hasPizza()?'30 minutes':'20-25 minutes',at:Date.now()}));
    last='Offline';
    old.call(this);
    start();
  };
  if(read())start();
})();
