(function(){
  const mk=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};
  const button=(x,f,c)=>{const b=mk('button',x,c);b.onclick=f;return b};
  function price(key){
    for(const m of data.menu)for(const k of [m.cat+' - '+m.name,m.name]){
      if(key===k)return m.price;
      if(m.price2&&(key===k+' (S)'||key===k+' (Small)'))return m.price;
      if(m.price2&&(key===k+' (M)'||key===k+' (Medium)'))return m.price2;
    }
  }
  async function owner(){
    const p=prompt('Owner PIN');if(!p)return false;
    try{const r=await (await fetch(API+'?'+new URLSearchParams({action:'report',pin:p,month:'0'}))).json();if(r.ok&&r.today)return true}catch(e){}
    alert('Only the owner can change a bill');return false;
  }
  async function open(o){
    if(!await owner())return;
    const lines=o.items.split(', ').map(t=>{const m=t.match(/^(\d+)x (.+)$/);return m?{q:Number(m[1]),k:m[2]}:{q:1,k:t}});
    let total=o.total,discount=0;
    const box=mk('div',null,'card');box.style.cssText='position:fixed;inset:12px;z-index:20;overflow:auto;max-width:480px;margin:auto;box-shadow:0 6px 24px rgba(0,0,0,.35)';
    function change(l,d){
      let p=price(l.k);
      if(p===undefined){p=Number(prompt('Price of '+l.k));if(!(p>0))return}
      l.q+=d;total=Math.max(0,total+d*p);draw();
    }
    const pick=mk('select');pick.style.width='100%';pick.add(new Option('+ Add item',''));
    data.menu.filter(m=>m.available).forEach(m=>(m.price2?[' (S)',' (M)']:['']).forEach(z=>pick.add(new Option(m.name+z,m.cat+' - '+m.name+z))));
    pick.onchange=()=>{const k=pick.value;pick.value='';if(!k)return;let l=lines.find(x=>x.k===k);if(!l)lines.push(l={q:0,k});change(l,1)};
    const disc=mk('input');disc.placeholder='Discount: 50 or 10%';disc.style.width='100%';
    const final=mk('div',null,'big');
    const show=()=>{const v=disc.value.trim(),n=parseFloat(v)||0;discount=Math.min(total,Math.max(0,Math.round(v.endsWith('%')?total*n/100:n)));final.textContent='Total Rs. '+(total-discount)};
    disc.oninput=show;
    async function save(cancel){
      const items=lines.filter(l=>l.q>0).map(l=>l.q+'x '+l.k);
      if(cancel||!items.length){if(!confirm('Cancel this whole order?'))return;await load({action:'status',row:o.row,status:'Cancelled'});box.remove();return}
      if(discount)items.push('1x Discount -Rs.'+discount);
      const text=items.join(', ');
      if(text.length>490){alert('Bill is too long to edit here');return}
      if(!await load({action:'order',token:o.token,phone:o.phone,name:o.name.split(' | New: ')[0],address:o.address,items:text,total:total-discount},true))
        await new Promise(r=>setTimeout(r,500));
      await load({action:'status',row:o.row,status:o.status});box.remove();
    }
    function draw(){
      box.innerHTML='';box.append(mk('h3',o.address+' • '+o.token));
      lines.filter(l=>l.q>0).forEach(l=>{
        const r=mk('div',null,'line'),q=mk('div');
        if(l.k.indexOf('Discount')!==0)q.append(button('−',()=>change(l,-1),'danger'),mk('b',' '+l.q+' '),button('+',()=>change(l,1)));
        r.append(mk('div',l.k.replace(/^.* - /,'')),q);box.append(r);
      });
      const bar=mk('div',null,'bar');
      bar.append(button('Save bill',()=>save(false),'on'),button('Cancel order',()=>save(true),'danger'),button('Close',()=>box.remove()));
      box.append(pick,mk('div',null,'bar'),disc,final,bar);show();
    }
    draw();document.body.appendChild(box);
  }
  async function send(p){
    const r=await (await fetch(API+'?'+new URLSearchParams(p))).json();if(!r.ok)throw new Error(r.error);
  }
  const original=window.load;
  window.load=async function(extra,quiet){
    if(extra&&extra.action==='order'){try{await send(extra);return true}catch(e){alert('Not saved, try again');throw e}}
    return original(extra,quiet);
  };
  function decorate(){
    if(view!=='orders')return;
    document.querySelectorAll('#view .cols .card:not([data-e])').forEach(c=>{
      c.dataset.e=1;
      const info=c.querySelector('.sm').textContent;
      const o=data.orders.find(x=>x.today&&info.indexOf(x.token+' • '+x.time)===0);
      if(o&&o.status!=='Cancelled')c.appendChild(button('✏️ Edit bill',()=>open(data.orders.find(x=>x.row===o.row))));
    });
  }
  new MutationObserver(decorate).observe(document.getElementById('view'),{childList:true,subtree:true});
  decorate();
})();
