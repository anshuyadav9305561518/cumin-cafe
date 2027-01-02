function money(e) {
  const p = e.parameter;
  if (p.action !== 'report' && p.action !== 'expense') return null;
  if (p.pin !== PIN) return out({ ok: false, error: 'Wrong PIN' });
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = SpreadsheetApp.getActive();
    let x = ss.getSheetByName('Expenses');
    if (!x) {
      x = ss.insertSheet('Expenses');
      x.appendRow(['Date', 'Category', 'Amount', 'Note']);
    }
    if (p.action === 'expense') {
      x.appendRow([new Date(), safe(p.cat), Number(p.amount), safe(p.note)]);
      SpreadsheetApp.flush();
    }
    const tz = Session.getScriptTimeZone();
    const f = (d, s) => Utilities.formatDate(new Date(d), tz, s);
    const period = String(p.month); // yyyy-MM or yyyy-MM-dd
    const oneDay = period.length === 10;
    const rows = n => {
      const s = ss.getSheetByName(n);
      return s ? s.getDataRange().getValues().slice(1).filter(r => r[0]) : [];
    };
    const add = (o, k, v) => o[k] = (o[k] || 0) + v;
    const menu = {};
    menuList(tabs().m).forEach(m => menu[m.cat + '|' + m.name] = menu[m.name] = m);

    const total = { sales: 0, orders: 0, expense: 0 };
    const time = {}, items = {}, catQty = {}, catSales = {}, cats = {}, pay = {};

    rows('Orders').forEach(r => {
      const s = String(r[7]);
      if (!s.startsWith('Paid') && s !== 'Delivered') return;
      const day = f(r[0], 'yyyy-MM-dd'), amt = Number(r[6]) || 0;
      if (!day.startsWith(period)) return;
      total.sales += amt; total.orders++;
      add(time, oneDay ? f(r[0], 'HH') + ':00' : day.slice(8), amt);
      add(pay, s.startsWith('Paid') ? s.slice(5) : 'Delivery', amt);
      String(r[5]).split(', ').forEach(t => {
        const q = t.match(/^(\d+)x (.+)$/);
        if (!q || q[2].indexOf('Discount') === 0) return;
        const n = Number(q[1]);
        const size = (q[2].match(/ \((S|Small|M|Medium)\)$/) || [])[1] || '';
        let name = q[2].replace(/ \((S|Small|M|Medium)\)$/, ''), cat = '';
        const i = name.indexOf(' - ');
        if (i > 0) { cat = name.slice(0, i); name = name.slice(i + 3); }
        const m = menu[cat + '|' + name] || menu[name];
        add(items, name + (size ? ' (' + size[0] + ')' : ''), n);
        const c = cat || (m ? m.cat : 'Other');
        add(catQty, c, n);
        if (m) add(catSales, c, n * (size[0] === 'M' && m.price2 ? m.price2 : m.price));
      });
    });

    const spend = (date, cat, amt) => {
      if (!f(date, 'yyyy-MM-dd').startsWith(period)) return;
      total.expense += amt;
      add(cats, cat, amt);
    };
    rows('Expenses').forEach(r => spend(r[0], String(r[1]), Number(r[2]) || 0));
    rows('Purchases').forEach(r => spend(r[0], 'Vendor bills', Number(r[7]) || 0));

    const sorted = o => Object.fromEntries(Object.entries(o).sort());
    const top = Object.entries(items).sort((a, b) => b[1] - a[1]);
    return out({ ok: true, today: total, total: total, time: sorted(time), top: top,
      catQty: catQty, catSales: catSales, cats: cats, pay: pay });
  } finally {
    lock.releaseLock();
  }
}
