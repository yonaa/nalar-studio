// node smoke.js  (JSDOM_PATH: folder of an installed jsdom)
const { JSDOM } = require(process.env.JSDOM_PATH || 'jsdom'), html = require('fs').readFileSync(__dirname + '/index.html', 'utf8');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : (fail++, console.log('FAIL', m)); }, sleep = (ms = 15) => new Promise(r => setTimeout(r, ms));
const boot = pre => new JSDOM(html, { runScripts: 'dangerously', url: 'https://x.test/', pretendToBeVisual: true, beforeParse(w) { if (pre) w.localStorage.setItem('nalar-v1', pre); w.matchMedia = () => ({ matches: false }); w.scrollTo = () => { }; w.HTMLDialogElement.prototype.showModal = function () { this.open = true; }; w.HTMLDialogElement.prototype.close = function () { this.open = false; }; } }).window;
(async () => {
  for (const pre of ['x', 'null', '{"v":1,"pj":[]}', '{"v":1,"pj":[{"id":"a"}],"rev":{},"log":[]}']) { const w = boot(pre); await sleep(); ok(w.document.querySelector('h1')?.textContent === 'Projects', 'bad saved state ' + pre); }
  const w = boot(), d = w.document, $ = s => d.querySelector(s), $$ = s => [...d.querySelectorAll(s)], errs = []; w.addEventListener('error', e => errs.push(e.message));
  const click = async s => { const el = typeof s === 'string' ? $(s) : s; if (!el) throw Error('missing ' + s); el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); await sleep(); }, go = async h => { w.location.hash = h; await sleep(30); };
  const set = async (s, v, ev = 'change') => { const e = $(s); if (!e) throw Error('missing ' + s); e.value = v; e.dispatchEvent(new w.Event(ev, { bubbles: true })); await sleep(); }, submit = async () => { $('#dform').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true })); $('#dlg').open = false; await sleep(); }, card = id => $(`[data-node="${id}"]`), txt = () => $('#view').textContent;
  ok($$('.pc').length === 6, 'six projects'); ok(!/NaN|undefined|Infinity/.test(txt()), 'home clean');
  for (const h of ['data', 'review', ...['accounts', 'usage', 'billing', 'products', 'sales', 'price_test', 'visits', 'clinics', 'survey'].map(x => 't-' + x), ...['churn', 'revenue', 'reorder', 'price', 'missed', 'happy'].flatMap(x => ['p-' + x, 'r-' + x])]) { await go(h); ok(!/NaN|undefined|Infinity|\[object/.test($('#view').innerHTML) && $('h1'), 'clean ' + h); if (h[0] === 'p') for (const n of $$('.nd').map(x => x.dataset.node)) { await click(card(n)); ok(!/NaN|undefined/.test($('#ins').innerHTML) && !$('#ins .note.d')?.textContent.includes('Column'), h + ' ' + n); } }
  // planted truths come out of the engine
  await go('r-reorder'); ok(['Gula Tebu', 'Susu UHT', 'Saus Sambal', 'Mi Telur'].every(x => txt().includes(x)) && /Do now/.test(txt()), 'finds the four short products');
  await go('r-happy'); ok(/On hold/.test(txt()) && /More data is required/.test(txt()), 'thin survey is held back');
  await go('r-price'); ok(/units to 119/.test(txt()), 'price cut lifts units');
  // sign-off, then lapse after a change, then undo
  await go('review'); ok($$('[data-sign$=".1"]').length === 1, 'one waiting'); await click('[data-sign$=".1"]'); $('#d-note').value = '<b>fine</b>'; await submit(); ok(/Approved by Demo user/.test(txt()) && !$('#view b b') && /&lt;b&gt;fine/.test($('#view').innerHTML), 'approved, note escaped');
  await go('r-churn'); ok(/Do now/.test(txt()), 'decision cleared'); await go('p-churn'); await click(card('e')); await set('#f-w2', '5'); await go('r-churn'); ok(/no longer counts/.test(txt()) && /Waiting/.test(txt()), 'sign-off lapses');
  await go('p-churn'); await click('[data-act="undo"]'); await go('r-churn'); ok(/Do now/.test(txt()), 'undo restores the sign-off');
  // a bad branch cannot borrow approval
  await go('p-reorder'); await click(card('k')); await set('#f-min', '99'); ok(/Needs sign-off/.test(card('l').textContent), 'stricter gate stops the decision'); await click('[data-act="undo"]');
  await click(card('l')); await click('#ins [data-cut]'); ok(/Connect an input/.test(card('l').textContent), 'cut link reported'); await set('#f-in', 'j'); ok(/On hold/.test(card('l').textContent), 'decision without a gate is held');
  // errors name the cause
  await go('p-revenue'); await click(card('b')); await set('#f-by', 'plan'); ok(/Column “month”/.test(card('c').textContent) && /Waiting for/.test(card('d').textContent), 'missing column explained'); await click('[data-act="undo"]');
  // what-if slider, inside and outside the tested range
  await go('p-price'); await click(card('c')); await set('#f-pct', '40', 'input'); ok(/Outside the tested range/.test($('#live').textContent) && /Needs sign-off|On hold/.test(card('d').textContent), 'stretch lowers confidence'); await set('#f-pct', '40'); await click('[data-act="undo"]'); ok(/-10%/.test(card('c').textContent), 'slider is one undo step');
  // build a project by hand
  await go('home'); await click('[data-act="newp"]'); $('#d-n').value = '<img src=x>'; $('#d-w').value = 'sehat'; await submit(); await sleep(30); ok(/<img src=x>/.test($('h1').textContent) && !$('#view img'), 'title escaped');
  await click('#cv [data-act="add"]'); await click('[data-new="input"]'); await set('#f-table', 'visits'); await click('.pbar [data-act="add"]'); await click('[data-new="agg"]'); await set('#f-by', 'clinic'); await set('#f-fn', 'count'); ok($$('.nd').length === 2 && /6 groups by clinic/.test($('#live').textContent), 'group by clinic');
  await click('.pbar [data-act="add"]'); await click('[data-new="output"]'); await set('#f-type', 'bar'); ok($$('#live .hb').length === 6, 'bars drawn');
  await click('[data-out="n2"]'); await click(card('n1')); ok(/takes no input/.test($('#toast').textContent), 'table refuses input');
  await click(card('n2')); await click('#ins [data-act="deln"]'); ok($$('.nd').length === 2 && /Connect an input/.test(card('n3').textContent), 'delete step'); await click('[data-act="undo"]'); ok($$('.nd').length === 3, 'undo delete');
  await click('[data-pop="more"]'); ok($('.pop [data-act="delp"]'), 'menu opens'); await click('[data-act="delp"]'); await sleep(30); ok($$('.pc').length === 6, 'project deleted'); await click('[data-act="undoall"]'); ok($$('.pc').length === 7, 'undo project delete');
  await click('[data-pop="me"]'); await click('[data-theme-set="light"]'); ok(d.body.classList.contains('light'), 'light theme'); await click('[data-pop="me"]'); await click('[data-act="reset"]'); ok($$('.pc').length === 6 && d.body.classList.contains('light'), 'reset keeps theme');
  // own CSV: quotes, decimal commas, blanks, leading zeros, markup, bad files
  const add = async (text, name = 'shop.csv') => { await go('data'); await click('[data-act="csv"]'); Object.defineProperty($('#d-f'), 'files', { value: [new w.File([text], name)] }); await submit(); await sleep(80); };
  await add('Kode;Nama toko;Harga;__proto__\n007;"Toko ""A""; <img src=x>";1.234,5;1\n008;Toko B;10,25;\n'); ok(/^#t-c/.test(w.location.hash) && $('h1').textContent === 'shop' && !$('#view img') && /Toko "A"; <img src=x>/.test(txt()), 'csv added, escaped');
  ok(/007/.test(txt()) && /10.3 to 1,235/.test(txt()) && !/NaN|Infinity|undefined/.test(txt()), 'csv types'); const own = w.location.hash.slice(3), w2 = boot(w.localStorage.getItem('nalar-v1')); await sleep(); w2.location.hash = 'data'; await sleep(30); ok(w2.document.querySelector(`[href="#t-${own}"]`), 'csv kept after reload');
  await go('p-churn'); await click(card('a')); await set('#f-table', own); ok(/2 rows from shop/.test($('#live').textContent), 'csv used in a project'); await click('[data-act="undo"]');
  await go('t-' + own); await click('[data-act="delt"]'); await sleep(30); ok(!$(`[href="#t-${own}"]`), 'csv removed'); await click('[data-act="undoall"]'); ok($(`[href="#t-${own}"]`), 'undo remove'); await go('t-' + own); await click('[data-act="delt"]'); await sleep(30);
  await add('a,b\n1,2,3'); ok(/more cells/.test($('#toast').textContent), 'bad row explained'); await add('a,b\n"1,2'); ok(/never closed/.test($('#toast').textContent), 'open quote explained'); await add('x'); ok(/header row/.test($('#toast').textContent), 'empty file explained');
  await go('data'); await set('#q', 'price', 'input'); ok($$('.pc').length === 2, 'search tables ' + $$('.pc').length); await go('p-nothing'); ok($('h1').textContent === 'Projects', 'unknown link goes home');
  ok(!errs.length, errs.join('; ')); console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('CRASH', e.stack.split('\n').slice(0, 4).join('\n')); process.exit(1); });
