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
    const today = f(new Date(), 'yyyy-MM-dd');
    const rows = n => {
      const s = ss.getSheetByName(n);
      return s ? s.getDataRange().getValues().slice(1).filter(r => r[0]) : [];
    };
    const T = { sales: 0, orders: 0, expense: 0 };
    const M = { sales: 0, orders: 0, expense: 0 };
    const hours = {}, items = {}, cats = {}, pay = {};
    const add = (o, k, v) => o[k] = (o[k] || 0) + v;

    rows('Orders').forEach(r => {
      const s = String(r[7]);
      if (!s.startsWith('Paid') && s !== 'Delivered') return;
      const day = f(r[0], 'yyyy-MM-dd'), amt = Number(r[6]) || 0;
      if (day === today) {
        T.sales += amt; T.orders++;
        add(hours, f(r[0], 'HH') + ':00', amt);
      }
      if (day.slice(0, 7) !== p.month) return;
      M.sales += amt; M.orders++;
      add(pay, s.startsWith('Paid') ? s.slice(5) : 'Delivery', amt);
      String(r[5]).split(', ').forEach(t => {
        const m = t.match(/^(\d+)x (.+)$/);
        if (m) add(items, m[2], Number(m[1]));
      });
    });

    const spend = (date, cat, amt) => {
      const day = f(date, 'yyyy-MM-dd');
      if (day === today) T.expense += amt;
      if (day.slice(0, 7) === p.month) { M.expense += amt; add(cats, cat, amt); }
    };
    rows('Expenses').forEach(r => spend(r[0], String(r[1]), Number(r[2]) || 0));
    rows('Purchases').forEach(r => spend(r[0], 'Vendor bills', Number(r[7]) || 0));

    const top = Object.entries(items).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const order = Object.fromEntries(Object.entries(hours).sort());
    return out({ ok: true, today: T, total: M, hours: order, top: top, cats: cats, pay: pay });
  } finally {
    lock.releaseLock();
  }
}
