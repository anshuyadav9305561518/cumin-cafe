(function(){
  const DEF={method:/Android/i.test(navigator.userAgent)?'bt':'serial',width:'80',size:'1',lang:'en',kot:'on',
    station:'Continental',emp:'Owner',posname:'CUMIN',address:'Shop NO 2 The Empyrean Chikkatirupathi, Kolar, Karnataka, 563160',thanks:'Thank you for Choosing Cumin :-)'};
  let S=Object.assign({},DEF),port=null,queue=Promise.resolve();
  try{Object.assign(S,JSON.parse(localStorage.getItem('cm_print')||'{}'))}catch(e){}
  const L={en:{dine:'Dine in',del:'Delivery',total:'Total',order:'Order',emp:'Employee'},hi:{dine:'डाइन इन',del:'डिलीवरी',total:'कुल',order:'ऑर्डर',emp:'कर्मचारी'}};
  const t=k=>L[S.lang][k];
  const mk=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};

  // ops: ['c'|'l',text,size,style] ['lr',left,right,size,style] ['-']
  function render(ops){
    const W=S.width==='58'?384:576,k=Number(S.size)*(W/576);
    const c=mk('canvas');c.width=W;c.height=6000;
    const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,6000);x.fillStyle='#000';x.textBaseline='top';
    let y=10;
    const font=(s,st)=>x.font=(st||'')+' '+Math.round(s*k)+'px Roboto,Arial,sans-serif';
    const wrap=(text,max)=>{const out=[];let line='';String(text).split(' ').forEach(w=>{const n=line?line+' '+w:w;if(line&&x.measureText(n).width>max){out.push(line);line=w}else line=n});out.push(line);return out};
    ops.forEach(o=>{
      if(o[0]==='-'){for(let i=0;i<W;i+=12)x.fillRect(i,y+12,7,3);y+=30;return}
      if(o[0]==='lr'){
        const [,l,r,s,st]=o;font(s,st);
        const rw=x.measureText(r).width;x.fillText(r,W-rw-4,y);
        wrap(l,W-rw-20).forEach(line=>{x.fillText(line,4,y);y+=s*k*1.35});return;
      }
      const [type,text,s,st]=o;font(s,st);
      wrap(text,W-8).forEach(line=>{x.fillText(line,type==='c'?(W-x.measureText(line).width)/2:4,y);y+=s*k*1.35});
    });
    const out=mk('canvas');out.width=W;out.height=Math.ceil(y)+20;
    const ox=out.getContext('2d');ox.fillStyle='#fff';ox.fillRect(0,0,W,out.height);ox.drawImage(c,0,0);
    return out;
  }
  function escpos(cv){
    const W=cv.width,H=cv.height,px=cv.getContext('2d').getImageData(0,0,W,H).data,bw=W/8,out=[27,64];
    for(let top=0;top<H;top+=128){
      const h=Math.min(128,H-top);
      out.push(29,118,48,0,bw&255,bw>>8,h&255,h>>8);
      for(let y=top;y<top+h;y++)for(let b=0;b<bw;b++){
        let v=0;for(let i=0;i<8;i++){const p=(y*W+b*8+i)*4;if(px[p]+px[p+1]+px[p+2]<420)v|=128>>i}
        out.push(v);
      }
    }
    out.push(10,10,10,29,86,66,0);
    return new Uint8Array(out);
  }

  async function connect(ask){
    if(!navigator.serial)throw new Error('Use the latest Google Chrome on the laptop');
    if(ask){if(port&&port.writable)await port.close().catch(()=>{});port=await navigator.serial.requestPort()}
    port=port||(await navigator.serial.getPorts())[0]||await navigator.serial.requestPort();
    if(!port.writable)await port.open({baudRate:9600});
  }
  function print(ops){
    const cv=render(ops);
    if(S.method==='serial')queue=queue.then(async()=>{
      await connect();
      const w=port.writable.getWriter(),d=escpos(cv);
      try{for(let i=0;i<d.length;i+=4096)await w.write(d.subarray(i,i+4096))}finally{w.releaseLock()}
    }).catch(e=>{port=null;alert('Printer not connected: '+e.message+'\nOpen Settings and press Connect printer.')});
    else if(S.method==='bt'){
      let s='';escpos(cv).forEach(b=>s+=String.fromCharCode(b));
      location.href='intent:base64,'+btoa(s)+'#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;';
    }else{
      const f=mk('iframe');f.style.cssText='position:fixed;width:0;height:0;border:0';document.body.appendChild(f);
      const d=f.contentDocument,img=d.createElement('img'),st=d.createElement('style');
      st.textContent='@page{size:'+S.width+'mm auto;margin:0}body{margin:0}img{width:'+(S.width-8)+'mm}';
      img.onload=()=>{f.contentWindow.focus();f.contentWindow.print();setTimeout(()=>f.remove(),60000)};
      img.src=cv.toDataURL();d.head.appendChild(st);d.body.appendChild(img);
    }
  }

  const EXTRA={Pizzas:'pizza',Burgers:'burger',Fries:'Fries',Sandwiches:'sandwich',Wraps:'wrap',Tacos:'tacos',Soups:'soup',Salads:'salad',Wedges:'wedges','Garlic breads':'garlic bread',Chaats:'chaat'};
  function nice(key){
    let size='';const k=key.replace(/ \((S|Small|M|Medium)\)$/,(m,z)=>{size=z[0]==='S'?' small':' medium';return''});
    const i=k.indexOf(' - ');if(i<0)return k+size;
    const cat=k.slice(0,i),name=k.slice(i+3),add=EXTRA[cat];
    return name+(add&&!name.toLowerCase().includes(add.toLowerCase().replace(/s$/,''))?' '+add:'')+size;
  }
  const parse=texts=>{const q={};texts.forEach(s=>s.split(', ').forEach(v=>{const m=v.match(/^(\d+)x (.+)$/);if(m)q[m[2]]=(q[m[2]]||0)+Number(m[1])}));return Object.entries(q)};
  function price(key){
    for(const m of data.menu){
      const k=m.cat+' - '+m.name;
      if(key===k||key===m.name)return m.price;
      if(m.price2&&(key===k+' (S)'||key===m.name+' (Small)'))return m.price;
      if(m.price2&&(key===k+' (M)'||key===m.name+' (Medium)'))return m.price2;
    }
  }
  const stamp=()=>new Date().toLocaleString('en-IN',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'numeric',minute:'2-digit',hour12:true});
  const short=token=>'#'+String(token).replace(/^(CUM-|T)/,'');

  function kot(head,token,lines,type){
    const ops=[];
    if(S.station)ops.push(['c','*** '+S.station+' ***',28,'italic']);
    ops.push(['c',token?short(token):head,52,'bold'],['l',stamp(),30,'italic'],['l',S.emp+', '+S.posname,30,'italic'],['-'],['c',type,38,'bold'],['c',head,38,'bold'],['-']);
    parse(lines).forEach(([name,n])=>ops.push(['l',n+' x '+nice(name),42,'italic bold']));
    ops.push(['-']);print(ops);
  }
  function bill(rows,mode){
    const first=rows[0],isTable=first.phone.indexOf('table')===0,total=sumOf(rows),money=n=>'₹'+n.toFixed(2);
    const ops=[['c','c u m i n',56,'bold'],['c','The green bistro',24,'bold'],['l',' ',20],['c','Cumin',34,'bold'],['c',S.address,28],['l',' ',20],
      ['l',t('order')+': '+short(first.token),30],['l',t('emp')+': '+S.emp,30],['l','POS: '+S.posname,30],['-'],
      ['l',(isTable?t('dine')+' - '+first.address:t('del')+' - '+first.address),32],['-']];
    parse(rows.map(o=>o.items)).forEach(([name,n])=>{
      const p=price(name);
      ops.push(['lr',nice(name),p?money(n*p):'',32],['l',n+' x '+(p?money(p):''),28]);
    });
    ops.push(['-'],['lr',t('total'),money(total),46,'bold']);
    if(mode)ops.push(['lr',mode,money(total),32]);
    ops.push(['-'],['c',S.thanks,30],['l',' ',16],['lr',stamp(),short(rows[rows.length-1].token),28]);
    print(ops);
  }

  function offer(label,fn){
    const b=mk('button',label,'on');b.style.cssText='position:fixed;left:12px;right:12px;bottom:12px;z-index:25;padding:18px;font-size:18px';
    b.onclick=()=>{b.remove();fn()};document.body.appendChild(b);
  }
  const auto=(label,fn)=>S.method==='bt'?offer(label,fn):fn();

  const origSend=window.send;
  window.send=async function(){
    const n=table,lines=Object.entries(carts[n]||{}).map(([k,i])=>i.q+'x '+k);
    await origSend();
    if(S.kot!=='on'||!lines.length||Object.keys(carts[n]||{}).length)return;
    const row=openRows(n)[0];
    auto('🖨️ Print KOT - Table '+n,()=>kot('Table '+n,row&&row.token,lines,t('dine')));
  };
  const origSettle=window.settle;
  window.settle=async function(rows,mode){
    const copy=rows.slice(),ids=copy.map(o=>o.row);
    await origSettle(rows,mode);
    const paid=data.orders.filter(o=>ids.includes(o.row));
    if(paid.length&&paid.every(o=>o.status==='Paid '+mode))offer('🖨️ Print '+mode+' receipt',()=>bill(copy,mode));
  };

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
    const box=document.querySelector('.pos > .card');
    if(box&&openRows(table).length&&!box.querySelector('.pb')){const b=mk('button','🖨️ Print bill','pb');b.onclick=()=>bill(openRows(table));box.appendChild(b)}
    if(view==='kitchen')document.querySelectorAll('#view .cols .card:not([data-p])').forEach(c=>{
      c.dataset.p=1;
      const lines=[...c.querySelectorAll('div')].slice(1).map(x=>x.textContent),head=c.querySelector('b').textContent.split(' • ')[0];
      const b=mk('button','🖨️ KOT');b.onclick=()=>kot(head,null,lines,head.indexOf('Table')===0?t('dine'):t('del'));c.appendChild(b);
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
    field('Text size','size',[['1','Normal'],['1.15','Large'],['1.3','Extra large']]);
    field('Print language','lang',[['en','English'],['hi','हिन्दी']]);
    field('Auto print KOT','kot',[['on','On'],['off','Off']]);
    field('KOT heading','station');field('Employee','emp');field('POS name','posname');field('Address on bill','address');field('Bill footer','thanks');
    const link=mk('button','🔗 Connect printer','on');link.onclick=()=>connect(true).then(()=>alert('Connected. Now press Test print.')).catch(e=>alert(e.message));
    const test=mk('button','Test print');test.onclick=()=>kot('Table 0','T0000',['1x Pizzas - Margherita (S)','1x Fries - Peri Peri'],t('dine'));
    const items=mk('a','Edit menu items');items.href='admin.html';
    const names=mk('details');names.append(mk('summary','Photo file names'));
    data.menu.forEach(m=>names.append(mk('div',slug(m.cat+' '+m.name)+'.jpg','sm')));
    const close=mk('button','Close');close.onclick=()=>box.remove();
    box.append(mk('div',null,'bar'),link,' ',test,' ',items,names,close);document.body.appendChild(box);
  }
  const gear=mk('button','⚙️ Settings');gear.onclick=settings;document.querySelector('header').appendChild(gear);
  decorate();
})();
