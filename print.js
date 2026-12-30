(function(){
  const DEF={method:/Android/i.test(navigator.userAgent)?'bt':'serial',width:'80',lang:'en',name:'Cumin, The green bistro',footer:'Thank you! Visit again',kot:'on'};
  let S=Object.assign({},DEF),port=null,queue=Promise.resolve();
  try{Object.assign(S,JSON.parse(localStorage.getItem('cm_print')||'{}'))}catch(e){}
  const L={en:{kot:'KOT',bill:'BILL',table:'Table',total:'TOTAL'},hi:{kot:'किचन ऑर्डर (KOT)',bill:'बिल',table:'टेबल',total:'कुल'}};
  const t=k=>L[S.method==='pc'?S.lang:'en'][k];
  const mk=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};

  function escpos(title,sub,lines,total){
    const ESC='\x1b',GS='\x1d',n=S.width==='58'?32:48,rule='-'.repeat(n)+'\n';
    const clean=s=>String(s).replace(/[^\x20-\x7e]/g,'');
    let d=ESC+'@'+ESC+'a\x01'+ESC+'E\x01'+clean(S.name)+'\n'+GS+'!\x11'+title+'\n'+GS+'!\x00'+ESC+'E\x00';
    d+=clean(sub+' | '+new Date().toLocaleString('en-IN'))+'\n'+ESC+'a\x00'+rule;
    lines.forEach(x=>d+=clean(x)+'\n');
    if(total!=null)d+=rule+ESC+'E\x01'+GS+'!\x01'+'TOTAL: Rs. '+total+'\n'+GS+'!\x00'+ESC+'E\x00'+ESC+'a\x01'+clean(S.footer)+'\n';
    return d+'\n\n\n'+GS+'V\x42\x00';
  }

  async function connect(ask){
    if(!navigator.serial)throw new Error('Use the latest Google Chrome on the laptop');
    if(ask){if(port&&port.writable)await port.close().catch(()=>{});port=await navigator.serial.requestPort()}
    port=port||(await navigator.serial.getPorts())[0]||await navigator.serial.requestPort();
    if(!port.writable)await port.open({baudRate:9600});
  }
  function serial(...a){
    queue=queue.then(async()=>{
      await connect();
      const w=port.writable.getWriter();
      try{await w.write(Uint8Array.from(escpos(...a),c=>c.charCodeAt(0)))}finally{w.releaseLock()}
    }).catch(e=>{port=null;alert('Printer not connected: '+e.message+'\nOpen Settings and press Connect printer.')});
  }
  function bluetooth(...a){
    location.href='intent:base64,'+btoa(escpos(...a))+'#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;';
  }

  function computer(title,sub,lines,total){
    const f=mk('iframe');f.style.cssText='position:fixed;width:0;height:0;border:0';document.body.appendChild(f);
    const d=f.contentDocument,add=(x,css)=>{const e=d.createElement('div');e.textContent=x;e.style.cssText=css||'';d.body.appendChild(e)};
    const st=d.createElement('style');st.textContent='@page{size:'+S.width+'mm auto;margin:0}body{width:'+(S.width-8)+'mm;margin:0 auto;font:'+(S.width==='58'?11:13)+'px monospace}';d.head.appendChild(st);
    add(S.name,'text-align:center;font-weight:bold');
    add(title,'text-align:center;font-weight:bold;font-size:1.3em');
    add(sub+' | '+new Date().toLocaleString('en-IN'),'text-align:center');
    add('','border-top:1px dashed #000;margin:4px 0');
    lines.forEach(x=>add(x,'margin:2px 0'));
    if(total!=null){add('','border-top:1px dashed #000;margin:4px 0');add(t('total')+': Rs. '+total,'font-weight:bold;font-size:1.3em');add(S.footer,'text-align:center;margin-top:6px')}
    setTimeout(()=>{f.contentWindow.focus();f.contentWindow.print();setTimeout(()=>f.remove(),60000)},100);
  }
  const print=(...a)=>({serial,bt:bluetooth,pc:computer}[S.method])(...a);

  const orig=window.send;
  window.send=async function(){
    const n=table,lines=Object.entries(carts[n]||{}).map(([k,i])=>i.q+'x '+k);
    await orig();
    if(S.kot!=='on'||!lines.length||Object.keys(carts[n]||{}).length)return;
    const go=()=>print(t('kot'),t('table')+' '+n,lines);
    if(S.method!=='bt')return go();
    const b=mk('button','🖨️ Print KOT - Table '+n,'on');
    b.style.cssText='position:fixed;left:12px;right:12px;bottom:12px;z-index:25;padding:18px;font-size:18px';
    b.onclick=()=>{b.remove();go()};document.body.appendChild(b);
  };

  function price(key){
    for(const m of data.menu){
      const k=m.cat+' - '+m.name;
      if(key===k)return m.price;
      if(m.price2&&key===k+' (S)')return m.price;
      if(m.price2&&key===k+' (M)')return m.price2;
    }
  }
  function printBill(){
    const rows=openRows(table),q={};
    rows.forEach(o=>o.items.split(', ').forEach(x=>{const m=x.match(/^(\d+)x (.+)$/);if(m)q[m[2]]=(q[m[2]]||0)+Number(m[1])}));
    print(t('bill'),t('table')+' '+table,Object.entries(q).map(([k,n])=>n+'x '+k.split(' - ')[1]+(price(k)?'  Rs. '+n*price(k):'')),sumOf(rows));
  }

  const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  function decorate(){
    document.querySelectorAll('.pos .grid .item:not([data-p])').forEach(b=>{
      b.dataset.p=1;
      const name=b.firstChild.textContent.replace(/ \((S|M)\)$/,'');
      const m=data.menu.find(x=>x.name===name&&x.cat===cat)||data.menu.find(x=>x.name===name);
      if(!m)return;
      const img=mk('img');img.style.cssText='width:100%;height:80px;object-fit:cover;border-radius:6px';
      img.onerror=()=>img.remove();img.src='photos/'+slug(m.cat+' '+m.name)+'.jpg';b.prepend(img);
    });
    const bill=document.querySelector('.pos > .card');
    if(bill&&openRows(table).length&&!bill.querySelector('.pb')){const b=mk('button','🖨️ Print bill','pb');b.onclick=printBill;bill.appendChild(b)}
    if(view==='kitchen')document.querySelectorAll('#view .cols .card:not([data-p])').forEach(c=>{
      c.dataset.p=1;
      const parts=[...c.querySelectorAll('div')].slice(1).map(x=>x.textContent),head=c.querySelector('b').textContent;
      const b=mk('button','🖨️ KOT');b.onclick=()=>print(t('kot'),head,parts);c.appendChild(b);
    });
  }
  new MutationObserver(decorate).observe(document.getElementById('view'),{childList:true,subtree:true});

  function settings(){
    const box=mk('div',null,'card');box.style.cssText='position:fixed;inset:12px;z-index:20;overflow:auto;max-width:460px;margin:auto';
    const field=(label,key,opts)=>{
      const e=mk(opts?'select':'input');
      if(opts)opts.forEach(([v,x])=>e.add(new Option(x,v)));
      e.value=S[key];e.style.width='100%';
      e.onchange=()=>{S[key]=e.value;localStorage.setItem('cm_print',JSON.stringify(S))};
      box.append(mk('div',label,'sm'),e);
    };
    box.append(mk('h3','Settings'));
    field('Print using','method',[['serial','Laptop Bluetooth (direct)'],['pc','Computer print window (driver)'],['bt','Android phone (RawBT app)']]);
    field('Paper size','width',[['80','80 mm'],['58','58 mm']]);
    field('Print language (print window only)','lang',[['en','English'],['hi','हिन्दी']]);
    field('Auto print KOT','kot',[['on','On'],['off','Off']]);
    field('Name on bill','name');field('Bill footer','footer');
    const link=mk('button','🔗 Connect printer','on');link.onclick=()=>connect(true).then(()=>alert('Connected. Now press Test print.')).catch(e=>alert(e.message));
    const test=mk('button','Test print');test.onclick=()=>print('TEST','Printer check',['1x Test item'],0);
    const items=mk('a','Edit menu items');items.href='admin.html';
    const names=mk('details');names.append(mk('summary','Photo file names'));
    data.menu.forEach(m=>names.append(mk('div',slug(m.cat+' '+m.name)+'.jpg','sm')));
    const close=mk('button','Close');close.onclick=()=>box.remove();
    box.append(mk('div',null,'bar'),link,' ',test,' ',items,names,close);document.body.appendChild(box);
  }
  const gear=mk('button','⚙️ Settings');gear.onclick=settings;document.querySelector('header').appendChild(gear);
  decorate();
})();
