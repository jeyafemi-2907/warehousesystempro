/* WarehousePro - frontend-only warehouse management. Data lives in JS objects, saved to localStorage. */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = n => '$' + Number(n).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2});
const today = () => new Date().toISOString().slice(0, 10);

/* ---------- Data ---------- */
const seed = () => ({
  products: [
    {id:1, sku:'PROD-001', name:'Wireless Headphones', category:'Electronics', price:79.99, qty:150, reorder:20, loc:1},
    {id:2, sku:'PROD-002', name:'Ergonomic Office Chair', category:'Furniture', price:249.99, qty:45, reorder:10, loc:3},
    {id:3, sku:'PROD-003', name:'USB-C Hub', category:'Electronics', price:34.5, qty:12, reorder:15, loc:1},
    {id:4, sku:'PROD-004', name:'Standing Desk', category:'Furniture', price:399, qty:0, reorder:5, loc:3},
    {id:5, sku:'PROD-005', name:'Packing Tape (36 rolls)', category:'Supplies', price:42, qty:220, reorder:40, loc:5},
    {id:6, sku:'PROD-006', name:'Cardboard Boxes (50)', category:'Supplies', price:28.75, qty:8, reorder:25, loc:5},
    {id:7, sku:'PROD-007', name:'Barcode Scanner', category:'Equipment', price:129, qty:30, reorder:8, loc:2},
    {id:8, sku:'PROD-008', name:'Pallet Jack', category:'Equipment', price:310, qty:6, reorder:3, loc:2}
  ],
  locations: [
    {id:1, zone:'A', aisle:'1', bin:'12', cap:300}, {id:2, zone:'A', aisle:'2', bin:'04', cap:120},
    {id:3, zone:'B', aisle:'3', bin:'08', cap:100}, {id:4, zone:'B', aisle:'4', bin:'01', cap:80},
    {id:5, zone:'C', aisle:'1', bin:'20', cap:400}
  ],
  incoming: [
    {id:1, pid:3, qty:60, party:'Nova Components', date:'2026-12-16', status:'Ordered'},
    {id:2, pid:4, qty:10, party:'DeskWorks Ltd', date:'2026-12-18', status:'Ordered'},
    {id:3, pid:1, qty:50, party:'SoundHub', date:'2026-12-05', status:'Received'}
  ],
  outgoing: [
    {id:1, pid:5, qty:20, party:'Greenline Retail', date:'2026-12-12', status:'Picking'},
    {id:2, pid:2, qty:5, party:'Orbit Offices', date:'2026-12-10', status:'Shipped'}
  ],
  history: [
    {id:1, pid:1, type:'Received', qty:50, date:'2026-12-05', note:'PO from SoundHub'},
    {id:2, pid:2, type:'Shipped', qty:5, date:'2026-12-10', note:'Order for Orbit Offices'}
  ]
});
let S = JSON.parse(localStorage.getItem('wp_data') || 'null') || seed();
const save = () => localStorage.setItem('wp_data', JSON.stringify(S));
const nid = a => a.reduce((m, x) => Math.max(m, x.id), 0) + 1;
const prod = id => S.products.find(p => p.id == id);
const loc = id => S.locations.find(l => l.id == id);
const locName = id => { const l = loc(id); return l ? `Zone ${l.zone} / Aisle ${l.aisle} / Bin ${l.bin}` : 'Unassigned'; };
const pName = id => prod(id) ? prod(id).name : 'Deleted product';
const log = (pid, type, qty, note) => S.history.unshift({id: nid(S.history), pid, type, qty, date: today(), note});
const onOrder = pid => S.incoming.some(i => i.pid == pid && i.status !== 'Received');
const status = p => p.qty <= p.reorder && onOrder(p.id) ? 'order' : p.qty === 0 ? 'out' : p.qty <= p.reorder ? 'low' : 'in';
const LABEL = {in:'In Stock', low:'Low Stock', out:'Out of Stock', order:'On Order'};
const badge = s => `<span class="badge s-${s}">${LABEL[s]}</span>`;
const used = id => S.products.filter(p => p.loc == id).reduce((n, p) => n + p.qty, 0);

/* ---------- UI helpers ---------- */
let q = '';
const match = (...t) => !q || t.join(' ').toLowerCase().includes(q);
const tbl = (heads, rows) => `<div class="tw"><table><thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${
  rows.length ? rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${heads.length}" class="empty">Nothing here yet. Use the button above to add one.</td></tr>`}</tbody></table></div>`;
const btn = (a, id, label, cls = '') => `<button class="btn ghost sm ${cls}" data-a="${a}" data-id="${id}">${label}</button>`;
const toast = m => { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 2600); };
const closeModal = () => $('#modal').hidden = true;

function form(title, fields, vals, ok) {
  const m = $('#modal');
  m.innerHTML = `<form class="card box"><h3>${title}</h3>${fields.map(f => `<label>${f.l}${
    f.t === 'select'
      ? `<select name="${f.k}">${f.o.map(o => `<option value="${esc(o[0])}" ${String(vals[f.k] ?? '') === String(o[0]) ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`
      : `<input name="${f.k}" type="${f.t || 'text'}" value="${esc(vals[f.k] ?? '')}" ${f.t === 'number' ? 'min="0" step="any"' : ''} required>`}</label>`).join('')
  }<div class="row"><button type="button" class="btn ghost" data-a="close">Cancel</button><button class="btn">Save</button></div></form>`;
  m.hidden = false;
  m.querySelector('form').onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    const err = ok(d);
    if (err) return toast(err);
    save(); closeModal(); render();
  };
  m.querySelector('input,select').focus();
}
const prodOpts = () => S.products.map(p => [p.id, `${p.sku} - ${p.name}`]);
const locOpts = () => S.locations.map(l => [l.id, locName(l.id)]);

function csv(name, head, rows) {
  const t = [head, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([t], {type: 'text/csv'}));
  a.download = name + '.csv'; a.click();
}

/* ---------- Pages ---------- */
const PAGES = {
  dashboard() {
    const units = S.products.reduce((n, p) => n + p.qty, 0);
    const value = S.products.reduce((n, p) => n + p.qty * p.price, 0);
    const alerts = S.products.filter(p => ['low', 'out', 'order'].includes(status(p)));
    const cap = S.locations.reduce((n, l) => n + l.cap, 0), pct = cap ? Math.min(100, Math.round(units / cap * 100)) : 0;
    const cats = {}; S.products.forEach(p => cats[p.category] = (cats[p.category] || 0) + p.qty * p.price);
    const top = Math.max(1, ...Object.values(cats));
    const st = (v, l) => `<div class="card stat"><b>${v}</b><span>${l}</span></div>`;
    return `<div class="stats">${st(S.products.length, 'Products')}${st(units.toLocaleString(), 'Units in stock')}${st(money(value), 'Inventory value')}
      ${st(alerts.length, 'Stock alerts')}${st(S.incoming.filter(i => i.status !== 'Received').length, 'Incoming shipments')}${st(S.outgoing.filter(o => o.status !== 'Shipped').length, 'Outgoing to ship')}</div>
      <div class="grid2"><div class="card"><h3>Warehouse capacity</h3><div class="meter ${pct > 85 ? 'hot' : ''}"><i style="width:${pct}%"></i></div>
        <p>${units.toLocaleString()} of ${cap.toLocaleString()} units used (${pct}%)</p><h3>Value by category</h3>
        ${Object.entries(cats).map(([c, v]) => `<div class="cat"><span>${esc(c)}</span><div class="meter"><i style="width:${v / top * 100}%"></i></div><span>${money(v).replace(/\.\d+$/, '')}</span></div>`).join('')}</div>
      <div class="card"><h3>Stock alerts</h3>${tbl(['Product', 'Qty', 'Status'], alerts.map(p => [esc(p.name), p.qty, badge(status(p))]))}</div></div>
      <div class="card"><h3>Recent stock movement</h3>${tbl(['Date', 'Product', 'Type', 'Qty'], S.history.slice(0, 6).map(h => [h.date, esc(pName(h.pid)), h.type, h.qty]))}</div>`;
  },
  products() {
    const rows = S.products.filter(p => match(p.sku, p.name, p.category)).map(p => [p.sku, esc(p.name), esc(p.category), money(p.price), p.qty, esc(locName(p.loc)), badge(status(p)),
      `<div class="acts">${btn('editP', p.id, 'Edit')}${btn('delP', p.id, 'Delete', 'del')}</div>`]);
    return `<div class="bar"><span>${rows.length} products</span><button class="btn" data-a="addP">Add product</button></div><div class="card">${tbl(['SKU', 'Name', 'Category', 'Price', 'Qty', 'Location', 'Status', ''], rows)}</div>`;
  },
  stock() {
    const rows = S.products.filter(p => match(p.sku, p.name)).map(p => [p.sku, esc(p.name), p.qty, p.reorder, badge(status(p)), btn('adjust', p.id, 'Adjust stock')]);
    return `<div class="card">${tbl(['SKU', 'Product', 'On hand', 'Reorder level', 'Status', ''], rows)}</div><br>
      <div class="card"><h3>Movement history</h3>${tbl(['Date', 'Product', 'Type', 'Qty', 'Note'], S.history.filter(h => match(pName(h.pid), h.type, h.note)).slice(0, 25).map(h => [h.date, esc(pName(h.pid)), h.type, h.qty, esc(h.note)]))}</div>`;
  },
  incoming() {
    const rows = S.incoming.filter(i => match(pName(i.pid), i.party, i.status)).map(i => [`PO-${String(i.id).padStart(3, '0')}`, esc(pName(i.pid)), i.qty, esc(i.party), i.date, i.status,
      i.status === 'Received' ? '' : `<div class="acts">${btn('recv', i.id, 'Receive and put away')}${btn('cancelIn', i.id, 'Cancel', 'del')}</div>`]);
    return `<div class="bar"><span>Receiving adds the quantity to stock.</span><button class="btn" data-a="addIn">New purchase order</button></div><div class="card">${tbl(['PO', 'Product', 'Qty', 'Supplier', 'Expected', 'Status', ''], rows)}</div>`;
  },
  outgoing() {
    const next = {Picking: 'Mark packed', Packed: 'Ship order'};
    const rows = S.outgoing.filter(o => match(pName(o.pid), o.party, o.status)).map(o => [`SO-${String(o.id).padStart(3, '0')}`, esc(pName(o.pid)), o.qty, esc(o.party), o.date, o.status,
      o.status === 'Shipped' ? '' : `<div class="acts">${btn('adv', o.id, next[o.status])}${btn('cancelOut', o.id, 'Cancel', 'del')}</div>`]);
    return `<div class="bar"><span>Shipping an order deducts the quantity from stock.</span><button class="btn" data-a="addOut">New sales order</button></div><div class="card">${tbl(['SO', 'Product', 'Qty', 'Customer', 'Date', 'Status', ''], rows)}</div>`;
  },
  locations() {
    const rows = S.locations.map(l => { const u = used(l.id), pc = Math.min(100, Math.round(u / l.cap * 100));
      return [`Zone ${esc(l.zone)}`, esc(l.aisle), esc(l.bin), l.cap, `<div class="meter ${pc > 90 ? 'hot' : ''}" style="min-width:110px"><i style="width:${pc}%"></i></div> ${u}/${l.cap}`,
        `<div class="acts">${btn('editL', l.id, 'Edit')}${btn('delL', l.id, 'Delete', 'del')}</div>`]; });
    return `<div class="bar"><span>${S.locations.length} bins</span><button class="btn" data-a="addL">Add location</button></div><div class="card">${tbl(['Zone', 'Aisle', 'Bin', 'Capacity', 'Used', ''], rows)}</div>`;
  },
  reports() {
    const total = S.products.reduce((n, p) => n + p.qty * p.price, 0);
    return `<div class="bar"><span>Total inventory value: <b>${money(total)}</b></span><div class="acts"><button class="btn ghost" data-a="csvStock">Export stock CSV</button><button class="btn ghost" data-a="csvHist">Export movements CSV</button></div></div>
      <div class="card"><h3>Stock valuation</h3>${tbl(['SKU', 'Product', 'Category', 'Qty', 'Unit price', 'Value'], S.products.map(p => [p.sku, esc(p.name), esc(p.category), p.qty, money(p.price), money(p.qty * p.price)]))}</div><br>
      <div class="card"><h3>Movement history</h3>${tbl(['Date', 'Product', 'Type', 'Qty', 'Note'], S.history.map(h => [h.date, esc(pName(h.pid)), h.type, h.qty, esc(h.note)]))}</div>`;
  }
};
const TITLES = {dashboard:'Dashboard', products:'Product management', stock:'Stock management', incoming:'Incoming shipments', outgoing:'Outgoing shipments', locations:'Warehouse locations', reports:'Inventory reports'};
let page = 'dashboard';
function render() {
  page = PAGES[location.hash.slice(1)] ? location.hash.slice(1) : 'dashboard';
  $('#title').textContent = TITLES[page];
  $('#view').innerHTML = PAGES[page]();
  document.querySelectorAll('.sidebar a').forEach(a => a.classList.toggle('on', a.dataset.p === page));
  $('#sidebar').classList.remove('open');
}

/* ---------- Actions ---------- */
const prodFields = [{k:'sku',l:'SKU'},{k:'name',l:'Name'},{k:'category',l:'Category'},{k:'price',l:'Price',t:'number'},{k:'qty',l:'Stock quantity',t:'number'},{k:'reorder',l:'Reorder level',t:'number'},{k:'loc',l:'Location',t:'select',o:null}];
function prodForm(p) {
  const f = prodFields.map(x => x.k === 'loc' ? {...x, o: locOpts()} : x);
  form(p ? 'Edit product' : 'Add product', f, p || {sku: 'PROD-' + String(nid(S.products)).padStart(3, '0'), qty: 0, reorder: 10, loc: S.locations[0]?.id}, d => {
    if (S.products.some(x => x.sku === d.sku && (!p || x.id !== p.id))) return 'That SKU is already used.';
    const n = {sku: d.sku, name: d.name, category: d.category, price: +d.price, qty: +d.qty, reorder: +d.reorder, loc: +d.loc};
    if (p) { if (n.qty !== p.qty) log(p.id, 'Adjusted', n.qty - p.qty, 'Edited product'); Object.assign(p, n); }
    else { n.id = nid(S.products); S.products.push(n); if (n.qty) log(n.id, 'Added', n.qty, 'Opening stock'); }
  });
}
const A = {
  close: closeModal,
  addP: () => prodForm(), editP: id => prodForm(prod(id)),
  delP: id => { if (confirm('Delete this product?')) { S.products = S.products.filter(p => p.id !== id); save(); render(); } },
  adjust: id => { const p = prod(id);
    form(`Adjust stock: ${esc(p.name)}`, [{k:'type',l:'Action',t:'select',o:[['add','Add units'],['remove','Remove units (damage, loss, count)']]},{k:'qty',l:'Quantity',t:'number'},{k:'note',l:'Reason'}], {type:'add'}, d => {
      const n = +d.qty, delta = d.type === 'add' ? n : -n;
      if (p.qty + delta < 0) return `Only ${p.qty} units on hand.`;
      p.qty += delta; log(p.id, 'Adjusted', delta, d.note); }); },
  addIn: () => form('New purchase order', [{k:'pid',l:'Product',t:'select',o:prodOpts()},{k:'qty',l:'Quantity',t:'number'},{k:'party',l:'Supplier'},{k:'date',l:'Expected date',t:'date'}], {date: today()}, d => {
    if (+d.qty < 1) return 'Quantity must be at least 1.';
    S.incoming.push({id: nid(S.incoming), pid: +d.pid, qty: +d.qty, party: d.party, date: d.date, status: 'Ordered'}); }),
  recv: id => { const i = S.incoming.find(x => x.id === id), p = prod(i.pid); if (!p) return toast('Product no longer exists.');
    i.status = 'Received'; p.qty += i.qty; log(p.id, 'Received', i.qty, `PO-${String(id).padStart(3, '0')} from ${i.party}`); save(); render(); toast('Stock updated.'); },
  cancelIn: id => { if (confirm('Cancel this purchase order?')) { S.incoming = S.incoming.filter(i => i.id !== id); save(); render(); } },
  addOut: () => form('New sales order', [{k:'pid',l:'Product',t:'select',o:prodOpts()},{k:'qty',l:'Quantity',t:'number'},{k:'party',l:'Customer'},{k:'date',l:'Order date',t:'date'}], {date: today()}, d => {
    if (+d.qty < 1) return 'Quantity must be at least 1.';
    S.outgoing.push({id: nid(S.outgoing), pid: +d.pid, qty: +d.qty, party: d.party, date: d.date, status: 'Picking'}); }),
  adv: id => { const o = S.outgoing.find(x => x.id === id);
    if (o.status === 'Picking') o.status = 'Packed';
    else { const p = prod(o.pid); if (!p || p.qty < o.qty) return toast(`Not enough stock: ${p ? p.qty : 0} on hand.`);
      p.qty -= o.qty; o.status = 'Shipped'; log(p.id, 'Shipped', -o.qty, `SO-${String(id).padStart(3, '0')} to ${o.party}`); }
    save(); render(); },
  cancelOut: id => { if (confirm('Cancel this sales order?')) { S.outgoing = S.outgoing.filter(o => o.id !== id); save(); render(); } },
  addL: () => locForm(), editL: id => locForm(loc(id)),
  delL: id => { if (S.products.some(p => p.loc === id)) return toast('Move the products stored here first.'); S.locations = S.locations.filter(l => l.id !== id); save(); render(); },
  csvStock: () => csv('stock-report', ['SKU','Name','Category','Qty','Price','Value'], S.products.map(p => [p.sku, p.name, p.category, p.qty, p.price, (p.qty * p.price).toFixed(2)])),
  csvHist: () => csv('stock-movements', ['Date','Product','Type','Qty','Note'], S.history.map(h => [h.date, pName(h.pid), h.type, h.qty, h.note]))
};
function locForm(l) {
  form(l ? 'Edit location' : 'Add location', [{k:'zone',l:'Zone'},{k:'aisle',l:'Aisle'},{k:'bin',l:'Bin / rack'},{k:'cap',l:'Capacity (units)',t:'number'}], l || {}, d => {
    const n = {zone: d.zone, aisle: d.aisle, bin: d.bin, cap: +d.cap};
    if (l) Object.assign(l, n); else S.locations.push({id: nid(S.locations), ...n}); });
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (b && A[b.dataset.a]) A[b.dataset.a](b.dataset.id ? +b.dataset.id : undefined);
  if (e.target.id === 'modal') closeModal();
});

/* ---------- Auth (simulated, stored in this browser only) ---------- */
const users = () => JSON.parse(localStorage.getItem('wp_users') || '[{"name":"Demo Admin","email":"admin@warehouse.com","pw":"admin123"}]');
let mode = 'login';
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
  mode = b.dataset.mode;
  document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b));
  $('#nameRow').hidden = mode === 'login'; $('#authBtn').textContent = mode === 'login' ? 'Log in' : 'Create account'; $('#authErr').textContent = '';
});
$('#authForm').onsubmit = e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target)), list = users(), email = d.email.trim().toLowerCase();
  if (mode === 'register') {
    if (list.some(u => u.email === email)) return $('#authErr').textContent = 'An account with this email already exists. Log in instead.';
    list.push({name: d.name || email, email, pw: d.pw}); localStorage.setItem('wp_users', JSON.stringify(list));
    localStorage.setItem('wp_session', email);
  } else {
    const u = list.find(x => x.email === email && x.pw === d.pw);
    if (!u) return $('#authErr').textContent = 'Email or password is incorrect.';
    localStorage.setItem('wp_session', email);
  }
  start();
};
$('#logout').onclick = () => { localStorage.removeItem('wp_session'); start(); };
function start() {
  const u = users().find(x => x.email === localStorage.getItem('wp_session'));
  $('#auth').hidden = !!u; $('#app').hidden = !u;
  if (u) { $('#who').textContent = u.name; render(); }
}

/* ---------- Chrome ---------- */
$('#menu').onclick = () => $('#sidebar').classList.toggle('open');
$('#search').oninput = e => { q = e.target.value.trim().toLowerCase(); $('#view').innerHTML = PAGES[page](); };
$('#theme').onclick = () => { const d = document.documentElement.dataset.theme === 'dark' ? '' : 'dark'; document.documentElement.dataset.theme = d; localStorage.setItem('wp_theme', d); };
document.documentElement.dataset.theme = localStorage.getItem('wp_theme') || '';
window.addEventListener('hashchange', () => { q = ''; $('#search').value = ''; render(); });
start();
