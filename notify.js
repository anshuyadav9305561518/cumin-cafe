(function(){
  let seen=null,ac=null,box=null;
  document.addEventListener('click',()=>{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume()});
  function beep(){
    if(!ac)return;
    [0,.3,.6].forEach(t=>{const o=ac.createOscillator();o.connect(ac.destination);o.frequency.value=880;o.start(ac.currentTime+t);o.stop(ac.currentTime+t+.15)});
  }
  function popup(list){
    if(!box){
      box=document.createElement('div');
      box.style.cssText='position:fixed;top:12px;left:12px;right:12px;max-width:420px;margin:auto;z-index:30;background:#2f3b25;color:#f3ecd9;border-radius:14px;padding:16px;box-shadow:0 6px 24px rgba(0,0,0,.35);max-height:70vh;overflow:auto';
      const h=document.createElement('b');h.textContent='🔔 New order';
      const ok=document.createElement('button');ok.textContent='OK';ok.style.marginTop='10px';
      ok.onclick=()=>{box.remove();box=null};
      box.append(h,ok);document.body.appendChild(box);
    }
    list.forEach(o=>{
      const d=document.createElement('p'),added=o.name.split(' | New: ')[1];
      d.textContent=o.token+' | '+o.address+' | Rs. '+o.total+' | '+(added?'Added: '+added:o.items);
      box.insertBefore(d,box.lastChild);
    });
    beep();
    if(navigator.vibrate)navigator.vibrate([200,100,200]);
  }
  const key=o=>o.token+'|'+o.total;
  window.ownOrders=new Set();
  window.notify=function(orders){
    const fresh=orders.filter(o=>o.status==='New'&&!ownOrders.has(key(o)));
    if(seen){const n=fresh.filter(o=>!seen.has(key(o)));if(n.length)popup(n)}else seen=new Set();
    fresh.forEach(o=>seen.add(key(o)));
  };
  const extra={'pos.html':'print.js','admin.html':'edit-order.js'}[location.pathname.split('/').pop()];
  if(extra)document.addEventListener('DOMContentLoaded',()=>{
    const s=document.createElement('script');s.src=extra;document.body.appendChild(s);
  });
})();
