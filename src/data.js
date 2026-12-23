/* ===== Data library: three fictional organisations, nine linked tables. Seeded, so every visit sees the same rows. ===== */
const mul = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rnd = seed => { const r = mul(seed); return { r, i: (a, b) => a + Math.floor(r() * (b - a + 1)), p: l => l[Math.floor(r() * l.length)], n: (m, s) => m + s * (r() + r() + r() + r() - 2) * 1.7 }; };
const WS = [
  { id: 'lumen', n: 'Lumen Langgan', d: 'Subscription software for small shops', c: 'blue' },
  { id: 'kalandra', n: 'Kalandra Pangan', d: 'Food distributor with 24 products', c: 'orange' },
  { id: 'sehat', n: 'Klinik Sehat Raya', d: 'Six outpatient clinics', c: 'purple' },
];
const MONTHS = [...Array(24)].map((_, i) => `${2025 + Math.floor(i / 12)}-${String(i % 12 + 1).padStart(2, '0')}`);
const WEEKS = [...Array(26)].map((_, i) => 'W' + String(i + 23).padStart(2, '0'));

/* Lumen: accounts that log in less, raise more tickets and have gone quiet are the ones that leave. */
const accounts = [], usage = [], billing = [];
{
  const g = rnd(11), A = ['Toko', 'Warung', 'Kedai', 'Apotek', 'Salon', 'Bengkel', 'Butik', 'Kopi'], B = ['Melati', 'Sinar', 'Bahari', 'Cendana', 'Anggrek', 'Purnama', 'Rejeki', 'Lestari', 'Mentari', 'Pelangi', 'Kenanga', 'Mutiara', 'Harapan', 'Samudra', 'Gemilang'], C = ['Bandung', 'Surabaya', 'Medan', 'Semarang', 'Makassar', 'Denpasar'];
  for (let i = 0; i < 120; i++) {
    const id = 'AC-' + String(i + 1).padStart(3, '0'), plan = g.p(['Starter', 'Starter', 'Team', 'Team', 'Business']), seats = plan === 'Starter' ? g.i(1, 4) : plan === 'Team' ? g.i(5, 18) : g.i(20, 60), weak = g.r() < .2;
    accounts.push({ account_id: id, name: A[i % 8] + ' ' + B[(i * 7 + Math.floor(i / 15)) % 15], city: g.p(C), plan, seats, mrr: Math.round(seats * (plan === 'Business' ? 82 : plan === 'Team' ? 95 : 110)) * 1000 });
    usage.push({ account_id: id, logins_30d: Math.max(0, Math.round(g.n(weak ? 5 : 34, weak ? 3 : 9))), tickets_90d: Math.max(0, Math.round(g.n(weak ? 6 : 1.6, 1.4))), days_quiet: Math.max(0, Math.round(g.n(weak ? 24 : 3, weak ? 7 : 2))), rating: g.r() < .12 ? null : Math.max(1, Math.min(10, Math.round(g.n(weak ? 4 : 8, 1.2)))) });
  }
  usage.splice(40, 0, { ...usage[12] }); usage.splice(77, 0, { ...usage[60] }); usage.splice(95, 0, { ...usage[3] }); usage.splice(50, 2);
  MONTHS.forEach((m, t) => ['Starter', 'Team', 'Business'].forEach((p, k) => billing.push({ month: m, plan: p, revenue: Math.round([21, 46, 58][k] * (1 + t * [.004, .016, .024][k]) * (1 + .05 * Math.sin((t % 12) / 12 * 2 * Math.PI)) * (1 + (g.r() - .5) * .03) * 10) / 10 })));
}
/* Kalandra: four products run out before the next delivery; price falls lift volume with an elasticity near -1.6. */
const products = [], sales = [], price_test = [];
{
  const g = rnd(27), P = [['Beras Pandan 5 kg', 'Staples', 68], ['Beras Merah 2 kg', 'Staples', 42], ['Gula Tebu 1 kg', 'Staples', 17], ['Tepung Terigu 1 kg', 'Staples', 13], ['Minyak Sawit 2 L', 'Staples', 37], ['Garam Laut 500 g', 'Staples', 6], ['Teh Melati 50s', 'Drinks', 14], ['Kopi Bubuk 200 g', 'Drinks', 24], ['Sirup Markisa', 'Drinks', 22], ['Susu UHT 1 L', 'Drinks', 19], ['Air Kelapa 330 ml', 'Drinks', 9], ['Cokelat Bubuk', 'Drinks', 28], ['Kecap Manis 600 ml', 'Sauces', 23], ['Saus Sambal 340 ml', 'Sauces', 15], ['Sambal Bawang', 'Sauces', 21], ['Terasi Bakar', 'Sauces', 11], ['Kerupuk Udang', 'Snacks', 16], ['Keripik Singkong', 'Snacks', 12], ['Kacang Garing', 'Snacks', 18], ['Biskuit Gandum', 'Snacks', 13], ['Mi Telur 200 g', 'Noodles', 8], ['Bihun Jagung', 'Noodles', 10], ['Kwetiau Kering', 'Noodles', 14], ['Mi Instan Dus', 'Noodles', 112]], low = [2, 9, 13, 20];
  P.forEach(([name, category, price], i) => {
    const sku = 'KP-' + (101 + i), base = g.i(140, 620), lead_days = g.i(4, 14);
    products.push({ sku, name, category, price: price * 1000, lead_days, stock: Math.round(base / 7 * lead_days * (low.includes(i) ? .45 + g.r() * .35 : 1.7 + g.r() * 1.8)) });
    WEEKS.forEach(w => sales.push({ week: w, sku, units: g.r() < .015 ? null : Math.round(base * (1 + (g.r() - .5) * .3)) }));
  });
  for (let i = 0; i < 40; i++) { const price = 18 + (i * 7 % 17) * .5; price_test.push({ store_week: 'S' + (i % 8 + 1) + '-' + WEEKS[Math.floor(i / 8)], price, units: Math.round(420 * Math.pow(price / 22, -1.6) * (1 + (g.r() - .5) * .16)) }); }
}
/* Sehat Raya: a reminder message cuts missed visits. The satisfaction survey is thin on purpose, so its result should not pass a gate. */
const visits = [], clinics = [], survey = [];
{
  const g = rnd(43), N = ['Cemara', 'Dahlia', 'Flamboyan', 'Kamboja', 'Seruni', 'Teratai'];
  N.forEach((n, i) => clinics.push({ clinic: n, rooms: [6, 4, 8, 3, 5, 4][i], doctors: [7, 5, 9, 3, 6, 4][i], opened: 2012 + i * 2 }));
  for (let i = 0; i < 420; i++) { const reminder = g.r() < .55 ? 'Yes' : 'No', wait = g.i(1, 30); visits.push({ visit_id: 'V-' + (1001 + i), clinic: N[[0, 0, 1, 2, 2, 3, 3, 3, 4, 5][i % 10]], age_group: g.p(['0-17', '18-39', '40-59', '60+']), days_waited: g.r() < .05 ? null : wait, reminder, missed: g.r() < (reminder === 'Yes' ? .08 : .23) + wait * .002 ? 1 : 0 }); }
  for (let i = 0; i < 23; i++) survey.push({ reply_id: 'R-' + (i + 1), clinic: N[i % 6], score: g.r() < .35 ? null : g.i(4, 10), waited_min: g.r() < .26 ? null : g.i(5, 70) });
}
const T = (id, ws, n, d, key, rows, cols) => ({ id, ws, n, d, key, rows, cols: cols.map(([c, t, x, ref]) => ({ c, t, d: x, ref })) });
const TABLES = [
  T('accounts', 'lumen', 'Accounts', 'Every paying customer', 'account_id', accounts, [['account_id', 'text', 'Customer number'], ['name', 'text', 'Shop name'], ['city', 'text', 'Home city'], ['plan', 'text', 'Starter, Team or Business'], ['seats', 'number', 'Paid users'], ['mrr', 'number', 'Monthly fee, rupiah']]),
  T('usage', 'lumen', 'Product usage', 'How each customer used the product lately', 'account_id', usage, [['account_id', 'text', 'Customer number', 'accounts'], ['logins_30d', 'number', 'Logins in 30 days'], ['tickets_90d', 'number', 'Support tickets in 90 days'], ['days_quiet', 'number', 'Days since the last login'], ['rating', 'number', 'Last rating, 1 to 10']]),
  T('billing', 'lumen', 'Billing', 'Revenue by month and plan, million rupiah', 'month', billing, [['month', 'text', 'Billing month'], ['plan', 'text', 'Plan'], ['revenue', 'number', 'Million rupiah']]),
  T('products', 'kalandra', 'Products', 'Price, stock and delivery time', 'sku', products, [['sku', 'text', 'Product code'], ['name', 'text', 'Product'], ['category', 'text', 'Category'], ['price', 'number', 'Shelf price, rupiah'], ['lead_days', 'number', 'Days from order to delivery'], ['stock', 'number', 'Units on hand']]),
  T('sales', 'kalandra', 'Weekly sales', 'Units sold per product, 26 weeks', 'week', sales, [['week', 'text', 'Week of 2026'], ['sku', 'text', 'Product code', 'products'], ['units', 'number', 'Units sold']]),
  T('price_test', 'kalandra', 'Price test', 'Chilli sauce sold at different prices in 8 stores', 'store_week', price_test, [['store_week', 'text', 'Store and week'], ['price', 'number', 'Price tried, thousand rupiah'], ['units', 'number', 'Units sold']]),
  T('visits', 'sehat', 'Visits', 'Booked visits and who missed them', 'visit_id', visits, [['visit_id', 'text', 'Visit number'], ['clinic', 'text', 'Clinic', 'clinics'], ['age_group', 'text', 'Age group'], ['days_waited', 'number', 'Days between booking and visit'], ['reminder', 'text', 'Reminder message sent'], ['missed', 'number', '1 if the patient did not come']]),
  T('clinics', 'sehat', 'Clinics', 'Rooms and doctors per clinic', 'clinic', clinics, [['clinic', 'text', 'Clinic'], ['rooms', 'number', 'Consulting rooms'], ['doctors', 'number', 'Doctors'], ['opened', 'number', 'Year opened']]),
  T('survey', 'sehat', 'Patient survey', 'Only 23 replies, many left blank', 'reply_id', survey, [['reply_id', 'text', 'Reply number'], ['clinic', 'text', 'Clinic', 'clinics'], ['score', 'number', 'Satisfaction, 1 to 10'], ['waited_min', 'number', 'Minutes in the waiting room']]),
];
const TB = Object.fromEntries(TABLES.map(t => [t.id, t]));

/* ===== Seed projects: [id, op, name, x, y, cfg, inputs] ===== */
const PJ = (id, ws, n, q, nodes) => ({ id, ws, n, q, nodes: nodes.map(([i, op, nm, x, y, cfg, inp]) => ({ id: i, op, n: nm, x, y, cfg, in: inp || [] })) });
const SEED = [
  PJ('churn', 'lumen', 'Customers about to leave', 'Which paying customers should we call this week?', [
    ['a', 'input', 'Accounts', 40, 40, { table: 'accounts' }], ['b', 'input', 'Product usage', 40, 250, { table: 'usage' }],
    ['c', 'clean', 'Clean usage', 300, 250, { miss: 'mean', dup: 'yes' }, ['b']], ['d', 'join', 'Join to accounts', 560, 130, { type: 'inner', lk: 'account_id', rk: 'account_id' }, ['a', 'c']],
    ['e', 'score', 'Risk of leaving', 820, 130, { name: 'risk', c1: 'days_quiet', w1: 3, d1: 'high', c2: 'logins_30d', w2: 2, d2: 'low', c3: 'tickets_90d', w3: 1, d3: 'high' }, ['d']],
    ['f', 'sort', 'Ten highest risks', 1080, 130, { col: 'risk', dir: 'desc', top: 10 }, ['e']], ['g', 'gate', 'Customer lead signs off', 1340, 130, { min: 80, rows: 5, who: 'Head of customers' }, ['f']],
    ['h', 'output', 'Call list', 1600, 40, { type: 'decision', x: 'name', y: 'risk', act: 'Call these customers this week' }, ['g']], ['i', 'output', 'Risk against fee', 1080, 340, { type: 'scatter', x: 'mrr', y: 'risk', act: '' }, ['e']]]),
  PJ('revenue', 'lumen', 'Revenue next six months', 'Where is monthly revenue heading if nothing changes?', [
    ['a', 'input', 'Billing', 40, 130, { table: 'billing' }], ['b', 'agg', 'Total per month', 300, 130, { by: 'month', col: 'revenue', fn: 'sum' }, ['a']],
    ['c', 'trend', 'Six-month forecast', 560, 130, { x: 'month', y: 'sum_revenue', ahead: 6 }, ['b']], ['d', 'gate', 'Finance check', 820, 130, { min: 75, rows: 12, who: 'Finance manager' }, ['c']],
    ['e', 'output', 'Revenue outlook', 1080, 130, { type: 'line', x: 'month', y: 'sum_revenue', act: '' }, ['d']]]),
  PJ('reorder', 'kalandra', 'What to reorder today', 'Which products run out before the next delivery arrives?', [
    ['a', 'input', 'Weekly sales', 40, 40, { table: 'sales' }], ['b', 'clean', 'Drop blank weeks', 300, 40, { miss: 'drop', dup: 'no' }, ['a']], ['c', 'agg', 'Average week', 560, 40, { by: 'sku', col: 'units', fn: 'mean' }, ['b']],
    ['d', 'input', 'Products', 560, 250, { table: 'products' }], ['e', 'join', 'Add stock', 820, 130, { type: 'inner', lk: 'sku', rk: 'sku' }, ['d', 'c']],
    ['f', 'calc', 'Weeks of stock', 1080, 130, { name: 'weeks_left', a: 'stock', op: '/', b: 'mean_units' }, ['e']], ['g', 'calc', 'Days of stock', 1340, 130, { name: 'days_left', a: 'weeks_left', op: '*', b: '7' }, ['f']],
    ['h', 'calc', 'Days short', 1600, 130, { name: 'days_short', a: 'lead_days', op: '-', b: 'days_left' }, ['g']], ['i', 'filter', 'Runs out first', 1860, 130, { col: 'days_short', op: '>', val: '0' }, ['h']],
    ['j', 'sort', 'Most urgent first', 2120, 130, { col: 'days_short', dir: 'desc', top: 0 }, ['i']], ['k', 'gate', 'Buyer signs off', 2380, 130, { min: 80, rows: 1, who: 'Purchasing lead' }, ['j']],
    ['l', 'output', 'Order list', 2640, 130, { type: 'decision', x: 'name', y: 'days_short', act: 'Order these products today' }, ['k']]]),
  PJ('price', 'kalandra', 'Should chilli sauce cost less?', 'What happens to sales income if the price changes?', [
    ['a', 'input', 'Price test', 40, 130, { table: 'price_test' }], ['b', 'relate', 'Price and units', 300, 130, { x: 'price', y: 'units' }, ['a']], ['c', 'whatif', 'Change the price', 560, 130, { pct: -10 }, ['b']],
    ['d', 'gate', 'Pricing check', 820, 130, { min: 70, rows: 5, who: 'Pricing manager' }, ['c']], ['e', 'output', 'Income by price', 1080, 130, { type: 'line', x: 'change', y: 'income_index', act: '' }, ['d']]]),
  PJ('missed', 'sehat', 'Do reminders work?', 'Do patients who get a reminder miss fewer visits?', [
    ['a', 'input', 'Visits', 40, 130, { table: 'visits' }], ['b', 'agg', 'Missed share by reminder', 300, 130, { by: 'reminder', col: 'missed', fn: 'mean' }, ['a']],
    ['c', 'gate', 'Medical lead check', 560, 130, { min: 90, rows: 2, who: 'Medical lead' }, ['b']], ['d', 'output', 'Send every patient a reminder', 820, 130, { type: 'decision', x: 'reminder', y: 'mean_missed', act: 'Send a reminder for every booking' }, ['c']]]),
  PJ('happy', 'sehat', 'Which clinic do patients like?', 'Can we rank clinics on satisfaction?', [
    ['a', 'input', 'Patient survey', 40, 130, { table: 'survey' }], ['b', 'clean', 'Drop blank replies', 300, 130, { miss: 'drop', dup: 'yes' }, ['a']], ['c', 'agg', 'Average score', 560, 130, { by: 'clinic', col: 'score', fn: 'mean' }, ['b']],
    ['d', 'gate', 'Medical lead check', 820, 130, { min: 75, rows: 4, who: 'Medical lead' }, ['c']], ['e', 'output', 'Clinic ranking', 1080, 130, { type: 'decision', x: 'clinic', y: 'mean_score', act: 'Publish the clinic ranking' }, ['d']]]),
];
