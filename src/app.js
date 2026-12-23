{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = o => JSON.parse(JSON.stringify(o)), CHEV = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
/* ---------- state ---------- */
const KEY = 'nalar-v1', fresh = () => ({ v: 1, theme: '', pj: clone(SEED), rev: {}, log: [], tables: [], orgs: [], me: 'Demo user', z: .8 });
const okP = p => p && typeof p.id === 'string' && typeof p.n === 'string' && WS.some(w => w.id === p.ws) && Array.isArray(p.nodes) && p.nodes.every(n => n && OPS[n.op] && n.cfg && Array.isArray(n.in) && isN(n.x) && isN(n.y));
const okO = o => o && /^o\w+$/.test(o.id) && typeof o.n === 'string' && o.n.trim();
const syncO = l => { for (let i = WS.length; i--;) if (WS[i].own) WS.splice(i, 1); (Array.isArray(l) ? l : []).filter(okO).forEach(o => WS.push({ id: o.id, n: o.n.slice(0, 60), d: String(o.d || '').slice(0, 120), c: 'green', own: true })); };
let S; try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; } if (S) syncO(S.orgs);
if (!(S && S.v === 1 && Array.isArray(S.pj) && S.pj.length && S.pj.every(okP) && S.rev && Array.isArray(S.log))) S = fresh(); if (!isN(S.z)) S.z = .8;
const okT = t => t && /^c\w+$/.test(t.id) && typeof t.n === 'string' && WS.some(w => w.id === t.ws) && Array.isArray(t.rows) && t.rows.length && t.rows.every(r => r && typeof r === 'object') && Array.isArray(t.cols) && t.cols.length && t.cols.every(c => c && /^\w+$/.test(c.c));
/* own files join the built-in tables */
const sync = () => { syncO(S.orgs); S.orgs = WS.filter(w => w.own).map(({ own, ...o }) => o); S.tables = Array.isArray(S.tables) ? S.tables.filter(okT) : []; for (let i = TABLES.length; i--;) if (TABLES[i].own) { delete TB[TABLES[i].id]; TABLES.splice(i, 1); } S.tables.forEach(t => { const x = { ...t, own: true }; TABLES.push(x); TB[t.id] = x; }); }; sync();
REVS = () => S.rev;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch (e) { return false; } };
let pop = null, sel = null, arm = null, tT, undoAll = null, fq = ''; const H = {}; // H: undo and redo per project
const PR = id => S.pj.find(p => p.id === id), parts = () => { const h = location.hash.slice(1) || 'home', i = h.indexOf('-'); return i < 0 ? [h, ''] : [h.slice(0, i), h.slice(i + 1)]; };
const cur = () => { const [r, id] = parts(); return r === 'p' ? PR(id) : null; };
const step = P => { const h = H[P.id] = H[P.id] || { u: [], r: [] }; h.u.push(JSON.stringify(P.nodes)); if (h.u.length > 50) h.u.shift(); h.r = []; };
const jump = (P, a, b) => { const h = H[P.id]; if (!h || !h[a].length) return; h[b].push(JSON.stringify(P.nodes)); P.nodes = JSON.parse(h[a].pop()); if (!P.nodes.some(n => n.id === sel)) sel = null; save(); draw(); };
const toast = (m, undo) => { const el = $('#toast'); el.hidden = false; el.innerHTML = `<span>${esc(m)}</span>${undo ? '<button class="link" data-act="undoall">Undo</button>' : ''}`; clearTimeout(tT); tT = setTimeout(() => { el.hidden = true; }, 6000); };
const log = (t, p) => { S.log.unshift({ at: Date.now(), t, p }); S.log.length = Math.min(S.log.length, 200); };
const dlg = h => { const d = $('#dlg'); d.innerHTML = h; if (!d.open) d.showModal(); };
const applyTheme = () => { const th = S.theme || document.documentElement.dataset.theme || 'dark'; document.body.classList.toggle('light', th === 'light'); };
const GST = { passed: ['Cleared', 'green'], go: ['Cleared', 'green'], review: ['Needs sign-off', 'orange'], blocked: ['On hold', 'red'] };
const badge = (t, c) => `<span class="badge st-${c}"><i></i>${esc(t)}</span>`, conf = c => `<div class="cf"><span class="track"><i style="width:${Math.round(c * 100)}%"></i></span><span>Confidence <b>${pc(c)}</b></span></div>`;
const demo = '<p class="demo">Demo data. The three organisations, their customers, products, visits and every number are fictional. Confidence is a simple score worked out from data quality, sample size and type of reasoning; it is not a statistical probability.</p>';
const ownNote = '<p class="demo">Includes a file you added. It stays in this browser and is never uploaded. Confidence is a simple score, not a statistical probability.</p>';
/* the step a project is judged by: a decision first, else the last output */
const main = (P, R) => { const o = P.nodes.filter(n => n.op === 'output'); return o.find(n => n.cfg.type === 'decision') || o[o.length - 1] || P.nodes[P.nodes.length - 1]; };
const state = (P, R) => { const m = main(P, R), r = m && R[m.id]; if (!r) return ['Empty', 'grey']; if (P.nodes.some(n => R[n.id].err)) return ['Needs fixing', 'red']; const g = r.act || r.gate; return g ? GST[g.st] : ['No gate', 'grey']; };

/* ---------- shell ---------- */
const reviews = () => S.pj.flatMap(P => { const R = run(P); return P.nodes.filter(n => n.op === 'gate').map(n => ({ P, n, r: R[n.id] })); });
const shell = () => {
  const r = parts()[0], w = reviews().filter(x => !x.r.err && x.r.gate.st === 'review').length, on = { home: 'home', p: 'home', r: 'home', data: 'data', t: 'data', review: 'review' }[r];
  $('#top').innerHTML = `<a class="logo" href="#home" style="text-decoration:none"><svg width="28" height="28" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><circle cx="7" cy="8" r="4"/><circle cx="7" cy="24" r="4"/><circle cx="25" cy="16" r="4"/><path d="M11 9l10 6M11 23l10-6"/></svg><span>Nalar Studio</span></a>
  <nav id="nav" aria-label="Main">${[['home', 'Projects'], ['data', 'Data library'], ['review', 'Sign-off']].map(([h, l]) => `<a href="#${h}" class="${on === h ? 'on' : ''}" ${on === h ? 'aria-current="page"' : ''}>${l}${h === 'review' && w ? `<span class="n">${w}</span>` : ''}</a>`).join('')}</nav><span class="sp"></span>
  <div class="ddw"><button class="dd" data-pop="me" aria-haspopup="true" aria-expanded="${pop === 'me'}" aria-label="Settings"><span class="lb">Settings</span><svg class="gear" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>${CHEV}</button>${pop === 'me' ? `<div class="pop" role="menu"><div class="over" style="padding:8px 12px">Theme</div>${[['', 'Default'], ['dark', 'Dark'], ['light', 'Light']].map(([k, l]) => `<button role="menuitemradio" aria-checked="${S.theme === k}" data-theme-set="${k}">${l}</button>`).join('')}<div class="over" style="padding:8px 12px">Demo</div><button role="menuitem" data-act="reset">Reset demo data<small>Removes your changes. Can be undone for a moment</small></button></div>` : ''}</div>`;
};

/* ---------- charts ---------- */
const table = (R, n = 8, link) => R.rows.length ? `<div class="scroll"><table class="tbl mini"><thead><tr>${R.cols.map(c => `<th class="${R.rows.some(r => isN(r[c])) ? 'r' : ''}">${esc(c)}</th>`).join('')}</tr></thead><tbody>${R.rows.slice(0, n).map(r => `<tr>${R.cols.map(c => `<td class="${isN(r[c]) ? 'r' : ''}">${esc(cell(r[c]))}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="cap">${Math.min(n, R.rows.length)} of ${R.rows.length} rows</p>` : '<p class="muted">No rows.</p>';
const bars = (R, x, y) => { const L = R.rows.filter(r => isN(r[y])).slice(0, 12), mx = Math.max(...L.map(r => Math.abs(r[y])), 1e-9), sh = L.every(r => r[y] >= 0 && r[y] <= 1); return `<div>${L.map((r, i) => `<div class="hb ${i ? '' : 'f'}"><span title="${esc(r[x])}">${esc(cell(r[x]))}</span><span class="track"><i style="width:${Math.abs(r[y]) / mx * 100}%"></i></span><b>${sh ? pc(r[y]) : cell(r[y])}</b></div>`).join('')}</div><p class="cap">${esc(say(y))} by ${esc(say(x))}${R.rows.length > 12 ? `, first 12 of ${R.rows.length}` : ''}</p>`; };
const svgChart = (R, type, x, y, W = 560) => { if (innerWidth < 600) W = 360;
  const L = R.rows.filter(r => isN(r[y])), H = 220, l = 48, b = 26, t = 12, r = 14; if (!L.length) return '<p class="muted">Nothing to draw.</p>';
  const nx = L.every(q => isN(q[x])), X = nx ? L.map(q => q[x]) : L.map((_, i) => i), Y = L.map(q => q[y]); let x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y); const pad = (y1 - y0) * .12 || 1; y0 = y0 >= 0 ? Math.max(0, y0 - pad) : y0 - pad; y1 += pad; if (x0 === x1) x1++;
  const px = v => l + (v - x0) / (x1 - x0) * (W - l - r), py = v => H - b - (v - y0) / (y1 - y0) * (H - b - t), sh = v => Math.abs(v) >= 1e6 ? nf(v / 1e6, 1) + 'm' : Math.abs(v) >= 1e4 ? nf(v / 1e3, 0) + 'k' : cell(v);
  let g = [0, .5, 1].map(k => { const v = y0 + (y1 - y0) * k; return `<line class="gl" x1="${l}" x2="${W - r}" y1="${py(v)}" y2="${py(v)}"/><text x="${l - 6}" y="${py(v) + 4}" text-anchor="end">${sh(v)}</text>`; }).join('');
  if (type === 'scatter') { const top = new Set([...L].sort((a, c) => c[y] - a[y]).slice(0, 10)); g += L.map((q, i) => `<circle class="pt ${top.has(q) ? 'f' : ''}" cx="${px(X[i])}" cy="${py(Y[i])}" r="4"><title>${esc(lab(R, q))}: ${esc(x)} ${cell(q[x])}, ${esc(y)} ${cell(q[y])}</title></circle>`).join(''); }
  else { const P = i => `${px(X[i]).toFixed(1)} ${py(Y[i]).toFixed(1)}`, k = L.findIndex(q => q.kind === 'forecast'), a = k < 0 ? L.length : k, seg = (s, e) => 'M' + [...Array(e - s)].map((_, i) => P(s + i)).join('L'); g += `<path class="ln" d="${seg(0, a)}"/>${k > 0 ? `<path class="ln fc" d="${seg(k - 1, L.length)}"/><line class="mk" x1="${px(X[k - 1])}" x2="${px(X[k - 1])}" y1="${t}" y2="${H - b}"/><text x="${px(X[k - 1]) - 6}" y="${t + 10}" text-anchor="end">Forecast from here</text>` : ''}`; if (R.mark != null && nx) { const m = L.find(q => q[x] === R.mark); if (m) g += `<line class="mk" x1="${px(R.mark)}" x2="${px(R.mark)}" y1="${t}" y2="${H - b}"/><circle class="pt f" style="opacity:1" cx="${px(R.mark)}" cy="${py(m[y])}" r="6"/>`; } }
  const tx = nx ? [x0, (x0 + x1) / 2, x1].map(v => [v, sh(v) + (x === 'change' ? '%' : '')]) : [0, Math.floor((L.length - 1) / 2), L.length - 1].map(i => [i, cell(L[i][x])]);
  g += tx.map(([v, s], i) => `<text x="${px(v)}" y="${H - 6}" text-anchor="${['start', 'middle', 'end'][i]}">${esc(s)}</text>`).join('');
  return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(y)} against ${esc(x)}">${g}</svg><p class="cap">${esc(say(y))} against ${esc(say(x))}${type === 'scatter' ? '. Ten highest in teal' : ''}</p>`;
};
const chart = (n, R, W) => R.err ? '' : n.cfg.type === 'table' ? table(R, 12) : n.cfg.type === 'bar' || n.cfg.type === 'decision' ? bars(R, n.cfg.x, n.cfg.y) : svgChart(R, n.cfg.type, n.cfg.x, n.cfg.y, W);

/* ---------- projects ---------- */
const vHome = () => `<div class="title"><div><h1>Projects</h1><p class="muted">Each project turns data into a conclusion, shows how sure it is, and waits for sign-off when it should.</p></div><div class="row wrap"><button class="btn q" data-act="newo">New organisation</button><button class="btn q" data-act="open">Open project file</button><button class="btn" data-act="newp">New project</button></div></div>
${WS.map(w => `<section class="col"><div class="head"><div><h2>${esc(w.n)}</h2><p class="muted s">${esc(w.d)}</p></div>${w.own ? `<button class="btn dg sm" data-delo="${w.id}">Remove</button>` : ''}</div><div class="cards">${S.pj.filter(p => p.ws === w.id).map(p => { const R = run(p), m = main(p, R), r = m && R[m.id]; return `<a class="pc" href="#p-${p.id}"><span class="row" style="justify-content:space-between"><span class="kind h-${w.c}">${p.nodes.length} steps</span>${badge(...state(p, R))}</span><b>${esc(p.n)}</b><span class="say">${esc(r ? r.err || r.say || p.q : 'No steps yet. Open it to add a table.')}</span>${r && !r.err ? conf(r.conf) : ''}</a>`; }).join('') || '<p class="muted">No projects yet.</p>'}</div></section>`).join('')}${demo}`;

/* ---------- canvas ---------- */
const NW = 200, wire = (a, b) => { const x1 = a[0], y1 = a[1], x2 = b[0], y2 = b[1], d = Math.max(30, (x2 - x1) / 2); if (x2 < x1) return `M${x1} ${y1}H${x1 + 28}V${y2 - 76}H${x2 - 28}V${y2}H${x2}`; return `M${x1} ${y1}C${x1 + d} ${y1} ${x2 - d} ${y2} ${x2} ${y2}`; };
const outP = n => [n.x + NW, n.y + 52], inP = n => [n.x, n.y + 52];
const wires = (P, R) => P.nodes.flatMap(n => n.in.map(i => { const a = P.nodes.find(z => z.id === i); if (!a) return ''; const d = wire(outP(a), inP(n)); return `<path class="hitw" d="${d}" data-cut="${i}>${n.id}"><title>Remove the link from ${esc(a.n)} to ${esc(n.n)}</title></path><path class="wire ${R[i].err ? 'off' : ''}" d="${d}"/>`; })).join('');
const node = (n, r) => { const o = OPS[n.op], g = n.op === 'gate' && r.gate ? r.gate : r.act; return `<div class="nd h-${HUE[o.mode]} ${sel === n.id ? 'sel' : ''} ${r.err ? 'err' : ''}" data-node="${n.id}" tabindex="0" role="button" aria-pressed="${sel === n.id}" style="left:${n.x}px;top:${n.y}px"><span class="kl"><span>${o.mode}</span><span>${r.err ? '' : pc(r.conf)}</span></span><span class="nm">${esc(n.n)}</span>${g && !r.err ? `<span>${badge(...GST[g.st])}</span>` : `<span class="t ${r.err ? 'd-t' : r.warn ? 'w-t' : ''}">${esc(r.err || r.warn || r.t)}</span>`}${o.max ? `<button class="port in" data-in="${n.id}" tabindex="-1" aria-label="Input of ${esc(n.n)}"></button>` : ''}${n.op !== 'output' ? `<button class="port out ${arm === n.id ? 'arm' : ''}" data-out="${n.id}" tabindex="-1" aria-label="Output of ${esc(n.n)}"></button>` : ''}</div>`; };
const vCanvas = P => {
  const R = run(P), w = Math.max(900, ...P.nodes.map(n => n.x + NW + 80)), h = Math.max(560, ...P.nodes.map(n => n.y + 220)), hh = H[P.id] || { u: [], r: [] }, n = P.nodes.find(x => x.id === sel);
  return `<div class="pbar"><a class="ghost" href="#home" aria-label="Back to projects">←</a><div class="grow"><h1>${esc(P.n)}</h1><p class="q">${esc(P.q)}</p></div>${badge(...state(P, R))}
  <button class="btn q sm" data-act="undo" ${hh.u.length ? '' : 'disabled'}>Undo</button><button class="btn q sm" data-act="redo" ${hh.r.length ? '' : 'disabled'}>Redo</button>
  <button class="btn q sm" data-act="add">Add step</button><a class="btn sm" href="#r-${P.id}">Report</a>
  <div class="ddw"><button class="dd" data-pop="more" aria-haspopup="true" aria-expanded="${pop === 'more'}">More ${CHEV}</button>${pop === 'more' ? `<div class="pop" role="menu"><button role="menuitem" data-act="ren">Rename<small>Title and question</small></button><button role="menuitem" data-act="tidy">Tidy up<small>Line the steps up left to right</small></button><button role="menuitem" data-act="file">Save as file<small>Includes the tables it uses</small></button><button role="menuitem" data-act="dupp">Duplicate project</button><button role="menuitem" data-act="delp">Delete project</button></div>` : ''}</div></div>
  <div class="studio"><div class="cv" id="cv"><div class="cvi" style="width:${w}px;height:${h}px;zoom:${S.z}"><svg width="${w}" height="${h}">${wires(P, R)}<path class="wire tmp" id="tmp" d=""/></svg>${P.nodes.map(x => node(x, R[x.id])).join('')}${P.nodes.length ? '' : '<div class="empty" style="margin:120px auto;max-width:360px"><h2>Start with data</h2><p class="muted">Add a table, then join steps from left to right.</p><button class="btn" data-act="add">Add step</button></div>'}</div></div>
  <div class="zm"><button class="ghost sm" data-z="-.1" aria-label="Zoom out">−</button><button class="ghost sm" style="width:52px" data-z="0" aria-label="Fit to screen">${Math.round(S.z * 100)}%</button><button class="ghost sm" data-z=".1" aria-label="Zoom in">+</button></div>
  <aside class="ins ${n ? '' : 'none'}" id="ins" aria-label="Step details">${n ? inspect(P, n, R) : guide(P, R)}</aside></div>`;
};
const guide = (P, R) => { const bad = P.nodes.filter(n => R[n.id].err || R[n.id].warn), m = main(P, R), r = m && R[m.id]; return `<h2>${bad.length ? 'Fix these first' : 'Where it stands'}</h2>${bad.map(n => `<button class="note d lk" data-sel="${n.id}" style="cursor:pointer"><span><b>${esc(n.n)}</b><br><span class="s">${esc(R[n.id].err || R[n.id].warn)}</span></span></button>`).join('')}${!bad.length && r ? `<p>${esc(r.say || r.t)}</p>${conf(r.conf)}` : ''}<hr><p class="muted s">Select a card to change it. Drag from the dot on its right edge to another card to link them. Select a line to remove it. Every change is worked out again at once.</p>`; };

/* ---------- inspector ---------- */
const opt = (l, v) => l.map(([k, t]) => `<option value="${esc(k)}" ${String(k) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('');
const F = (k, l, h, hint) => `<label class="field">${l}${h}${hint ? `<span class="hint">${hint}</span>` : ''}</label>`;
const fsel = (n, k, l, o, hint) => { const v = n.cfg[k] ?? '', has = o.some(x => String(x[0]) === String(v)); return F(k, l, `<select id="f-${k}" data-cfg="${k}">${has ? '' : `<option value="${esc(v)}" selected>${v ? esc(v) + ' (missing)' : 'Choose…'}</option>`}${opt(o, v)}</select>`, hint); };
const ftxt = (n, k, l, hint, t = 'text', ex = '') => F(k, l, `<input id="f-${k}" type="${t}" data-cfg="${k}" value="${esc(n.cfg[k])}" ${ex}>`, hint);
const form = (P, n, R) => {
  const A = n.in[0] && R[n.in[0]], B = n.in[1] && R[n.in[1]], all = (x => x ? x.cols.map(c => [c, c]) : []), num = x => x ? x.cols.filter(c => x.rows.some(r => isN(r[c]))).map(c => [c, c]) : [], a = all(A), u = num(A), g = (...x) => `<div class="g2">${x.join('')}</div>`;
  switch (n.op) {
    case 'input': return fsel(n, 'table', 'Table', TABLES.filter(t => t.ws === P.ws).map(t => [t.id, t.n])) + (TB[n.cfg.table] ? `<a class="link" href="#t-${n.cfg.table}">Open in the data library</a>` : '');
    case 'clean': return fsel(n, 'dup', 'Repeated rows', [['yes', 'Remove repeats'], ['no', 'Keep all rows']]) + fsel(n, 'miss', 'Blank cells', [['mean', 'Fill with the average'], ['drop', 'Drop rows with blanks']]);
    case 'filter': return fsel(n, 'col', 'Column', a) + g(fsel(n, 'op', 'Is', ['=', '≠', '>', '≥', '<', '≤'].map(x => [x, x])), ftxt(n, 'val', 'Value'));
    case 'join': return fsel(n, 'type', 'Keep', [['inner', 'Only rows that match'], ['left', 'All rows of the first input'], ['right', 'All rows of the second input'], ['full', 'All rows of both']]) + g(fsel(n, 'lk', 'First input column', a), fsel(n, 'rk', 'Second input column', all(B)));
    case 'agg': return fsel(n, 'by', 'One row per', a) + g(fsel(n, 'fn', 'Work out', Object.entries(FN)), n.cfg.fn === 'count' ? '' : fsel(n, 'col', 'Of', u));
    case 'calc': return ftxt(n, 'name', 'New column name') + fsel(n, 'a', 'First column', u) + g(fsel(n, 'op', 'Do', [['+', 'Add'], ['-', 'Subtract'], ['*', 'Multiply by'], ['/', 'Divide by']]), ftxt(n, 'b', 'Column or number', '', 'text', 'list="cols"')) + `<datalist id="cols">${opt(u)}</datalist>`;
    case 'sort': return fsel(n, 'col', 'Column', a) + g(fsel(n, 'dir', 'Order', [['desc', 'Highest first'], ['asc', 'Lowest first']]), ftxt(n, 'top', 'Keep top', '0 keeps all', 'number', 'min="0"'));
    case 'score': return ftxt(n, 'name', 'Score name') + [1, 2, 3].map(i => fsel(n, 'c' + i, 'Sign ' + i, [['', 'Not used'], ...u]) + (n.cfg['c' + i] ? g(fsel(n, 'd' + i, 'Riskier when', [['high', 'High'], ['low', 'Low']]), ftxt(n, 'w' + i, 'Weight', '', 'number', 'min="0" step="0.5"')) : '')).join('');
    case 'trend': return fsel(n, 'x', 'Month column', a) + g(fsel(n, 'y', 'Number', u), ftxt(n, 'ahead', 'Months ahead', '1 to 12', 'number', 'min="1" max="12"'));
    case 'relate': return fsel(n, 'x', 'When this changes', u) + fsel(n, 'y', 'What happens to', u);
    case 'whatif': return F('pct', `Change ${esc(A && A.model ? A.model.x : 'it')} by <output id="pv">${+n.cfg.pct > 0 ? '+' : ''}${+n.cfg.pct || 0}%</output>`, `<input id="f-pct" type="range" min="-40" max="40" step="1" data-cfg="pct" value="${+n.cfg.pct || 0}">`);
    case 'gate': return g(ftxt(n, 'min', 'Confidence needed, %', '', 'number', 'min="0" max="100"'), ftxt(n, 'rows', 'Fewest rows', '', 'number', 'min="0"')) + ftxt(n, 'who', 'Who decides when it is close', 'Up to 20 points under goes to this person');
    case 'output': return fsel(n, 'type', 'Show as', [['decision', 'Decision'], ['bar', 'Bars'], ['line', 'Line'], ['scatter', 'Dots'], ['table', 'Table']]) + (n.cfg.type === 'table' ? '' : g(fsel(n, 'x', 'Label', a), fsel(n, 'y', 'Number', u))) + (n.cfg.type === 'decision' ? ftxt(n, 'act', 'Action once cleared') : '');
  }
};
const signBox = (P, n, r) => { const g = r.gate; return `<div class="note ${g.st === 'passed' ? 'ok' : g.st === 'review' ? 'w' : 'd'}"><span>${esc(g.why)}.${g.old ? '<br><b>An earlier sign-off no longer counts, because the data or steps changed.</b>' : ''}</span></div>${g.st === 'review' || g.by ? `<div class="row wrap">${g.by ? `<button class="btn q sm" data-unsign="${P.id}.${n.id}">Withdraw sign-off</button>` : `<button class="btn sm" data-sign="${P.id}.${n.id}.1">Approve</button><button class="btn dg sm" data-sign="${P.id}.${n.id}.0">Send back</button>`}</div>` : ''}`; };
const inspect = (P, n, R) => {
  const o = OPS[n.op], r = R[n.id], free = P.nodes.filter(x => x.id !== n.id && x.op !== 'output' && !n.in.includes(x.id) && !loops(P, x.id, n.id));
  return `<div class="head" style="flex-wrap:nowrap;align-items:flex-start"><div><span class="kind h-${HUE[o.mode]}">${o.mode === o.n ? o.n : o.mode + ' · ' + o.n}</span><h2>${esc(n.n)}</h2></div><button class="ghost" data-act="desel" aria-label="Close step">✕</button></div>
  <div id="live">${live(P, n, r)}</div><hr>
  <label class="field">Step name<input id="f-name" data-name value="${esc(n.n)}" maxlength="60"></label>
  ${o.max ? `<div class="field">${o.max > 1 ? 'Inputs, first and second' : 'Input'}${n.in.map(i => { const a = P.nodes.find(x => x.id === i); return a ? `<span class="row"><button class="lk grow" data-sel="${i}">${esc(a.n)}</button><button class="ghost sm" data-cut="${i}>${n.id}" aria-label="Remove input ${esc(a.n)}">✕</button></span>` : ''; }).join('')}${n.in.length < o.max && free.length ? `<select id="f-in" data-link="${n.id}" aria-label="Add an input"><option value="">Add an input…</option>${opt(free.map(x => [x.id, x.n]))}</select>` : ''}</div>` : ''}
  ${form(P, n, R)}<div class="row wrap"><button class="btn q sm" data-act="dupn">Duplicate step</button><button class="btn dg sm" data-act="deln">Delete step</button></div>`;
};
const live = (P, n, r) => r.err ? `<div class="note d"><span>${esc(r.err)}.</span></div>` : `<div class="col">${n.op === 'gate' ? signBox(P, n, r) : r.act ? `<div class="note ${r.act.st === 'go' ? 'ok' : r.act.st === 'review' ? 'w' : 'd'}"><span>${esc(r.t)}</span></div>` : `<p>${esc(r.t)}</p>`}${conf(r.conf)}${(f => f && f.why ? `<p class="cap">${esc(f.why)}: × ${nf(f.f, 2)}</p>` : '')(r.facts[r.facts.length - 1])}${n.op === 'output' ? chart(n, r, 360) : n.op === 'whatif' ? svgChart(r, 'line', 'change', 'income_index', 360) + `<p>${esc(r.say)}</p>` : n.op === 'trend' ? svgChart(r, 'line', n.cfg.x, n.cfg.y, 360) + `<p>${esc(r.say)}</p>` : table(n.cfg.name && r.cols.includes(n.cfg.name) ? { rows: r.rows, cols: [...new Set([r.cols.includes('name') ? 'name' : r.cols[0], n.cfg.name, ...r.cols])] } : r, 5)}</div>`;

/* ---------- data library ---------- */
const used = id => S.pj.filter(p => p.nodes.some(n => n.op === 'input' && n.cfg.table === id));
const vData = () => { const q = fq.toLowerCase(), hit = t => !q || (t.n + t.d + t.cols.map(c => c.c + c.d).join()).toLowerCase().includes(q), L = TABLES.filter(hit); return `<div class="title"><div><h1>Data library</h1><p class="muted">${TABLES.length} tables, ${nf(TABLES.reduce((s, t) => s + t.rows.length, 0))} rows, ready to use in any project of the same organisation.</p></div><div class="row wrap"><button class="btn" data-act="csv">Add a CSV file</button><input class="search" id="q" type="search" placeholder="Search tables, columns" aria-label="Search tables and columns" value="${esc(fq)}"></div></div>
${WS.map(w => { const l = L.filter(t => t.ws === w.id); return l.length ? `<section class="col"><h2>${esc(w.n)}</h2><div class="cards">${l.map(t => { const k = quality(t); return `<a class="pc" href="#t-${t.id}"><b>${esc(t.n)}</b><span class="say">${esc(t.d)}</span><span class="s muted">${t.rows.length} rows · ${t.cols.length} columns · used in ${used(t.id).length} project${used(t.id).length === 1 ? '' : 's'}</span><span class="s ${k.blank || k.reps ? 'w-t' : 'ok-t'}">${k.blank || k.reps ? [k.blank && k.blank + ' blanks', k.reps && k.reps + ' repeats'].filter(Boolean).join(', ') : 'Complete'}</span></a>`; }).join('')}</div></section>` : ''; }).join('') || '<div class="empty"><h2>Nothing found</h2><p class="muted">Try a column name such as “price”.</p></div>'}${demo}`; };
const vTable = t => { const k = quality(t), u = used(t.id), back = TABLES.filter(x => x.cols.some(c => c.ref === t.id));
  return `<div class="title"><div><a class="link" href="#data">← Data library</a><h1>${esc(t.n)}</h1><p class="muted">${esc(t.d)}. ${t.rows.length} rows.</p></div>${t.own ? '<button class="btn dg" data-act="delt">Remove table</button>' : ''}</div>
  <section class="card"><h2>Columns</h2><div class="scroll"><table class="tbl"><thead><tr><th>Column</th><th>Meaning</th><th>Range or values</th><th>Blanks</th></tr></thead><tbody>${t.cols.map(c => { const v = t.rows.map(r => r[c.c]).filter(x => x != null), uq = [...new Set(v)]; return `<tr><td class="strong">${esc(c.c)}</td><td>${esc(c.d)}${c.ref ? `<br><a class="link s" href="#t-${c.ref}">Matches ${esc(TB[c.ref].n)}</a>` : ''}</td><td>${c.t === 'number' ? `${cell(Math.min(...v))} to ${cell(Math.max(...v))}, average ${cell(mean(v))}` : uq.length <= 6 ? esc(uq.join(', ')) : uq.length + ' different values'}</td><td class="${k.by[c.c] ? 'w-t' : 'muted'}">${k.by[c.c] || 0}</td></tr>`; }).join('')}</tbody></table></div>${k.reps ? `<p class="w-t">${k.reps} rows are exact repeats.</p>` : ''}</section>
  <section class="card"><h2>First rows</h2>${table({ rows: t.rows, cols: t.cols.map(c => c.c) }, 12)}</section>
  <div class="g2"><section class="card"><h2>Used in</h2>${u.map(p => `<a class="link" href="#p-${p.id}">${esc(p.n)}</a>`).join('') || '<p class="muted">No project uses this table yet.</p>'}</section><section class="card"><h2>Related tables</h2>${[...t.cols.filter(c => c.ref).map(c => TB[c.ref]), ...back].map(x => `<a class="link" href="#t-${x.id}">${esc(x.n)}</a>`).join('') || '<p class="muted">Stands alone.</p>'}</section></div>${t.own ? ownNote : demo}`; };

/* ---------- sign-off ---------- */
const vReview = () => { const L = reviews().sort((a, b) => 'rbp'.indexOf((a.r.gate || { st: 'b' }).st[0]) - 'rbp'.indexOf((b.r.gate || { st: 'b' }).st[0])); return `<div class="title"><div><h1>Sign-off</h1><p class="muted">Every approval gate, with those waiting for a person first. A sign-off lapses when the data or steps behind it change.</p></div></div>
<div class="col" style="gap:15px">${L.map(({ P, n, r }) => `<section class="card"><div class="head"><div><h3><a class="lk" href="#r-${P.id}">${esc(P.n)}</a></h3><p class="muted s">${esc(n.n)}</p></div>${r.err ? badge('Needs fixing', 'red') : badge(...GST[r.gate.st])}</div>${r.err ? `<p class="d-t">${esc(r.err)}</p>` : `<p>${esc(r.say || r.t)}</p>${conf(r.conf)}${signBox(P, n, r)}`}</section>`).join('') || '<p class="muted">No gates yet. Add an approval gate to a project.</p>'}</div>
<section class="card"><h2>History</h2>${S.log.length ? S.log.slice(0, 30).map(l => `<div class="row" style="justify-content:space-between;align-items:baseline"><span>${esc(l.t)}</span><span class="muted s" style="white-space:nowrap">${new Date(l.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></div>`).join('') : '<p class="muted">Nothing signed yet.</p>'}</section>${demo}`; };

/* ---------- report ---------- */
const weak = r => [...r.facts].filter(f => f.f < .995 && f.why).sort((a, b) => a.f - b.f).slice(0, 3);
const vReport = P => {
  const R = run(P), m = main(P, R), r = m && R[m.id], bad = P.nodes.find(n => R[n.id].err); const head = `<div class="title"><div><a class="link" href="#p-${P.id}">← Open the canvas</a><h1>${esc(P.n)}</h1><p class="muted">${esc(P.q)}</p></div><button class="btn" data-act="md" ${!r || bad ? 'disabled' : ''}>Copy report</button></div>`;
  if (!r || bad) return head + `<div class="note d"><span>The report is not ready. ${bad ? `Fix “${esc(bad.n)}” first: ${esc(R[bad.id].err)}.` : 'Add some steps first.'}</span></div>`;
  const others = P.nodes.filter(n => n.op === 'output' && n.id !== m.id), g = r.act || r.gate, gn = r.gate && P.nodes.find(n => n.id === r.gate.node), src = P.nodes.filter(n => n.op === 'input');
  return head + `<div class="tw"><div class="col" style="gap:20px"><section class="card">${badge(...state(P, R))}<p class="big">${esc(r.say || r.t)}</p>${conf(r.conf)}${m.cfg.type === 'decision' ? `<p><b class="strong">${r.act.st === 'go' ? 'Do now' : 'Waiting'}:</b> ${esc(m.cfg.act || 'No action written')}</p>` : ''}</section><section class="card"><h2>${esc(m.n)}</h2>${chart(m, r, 640)}</section>${others.map(n => `<section class="card"><h2>${esc(n.n)}</h2>${chart(n, R[n.id], 640)}</section>`).join('')}</div>
  <div class="col" style="gap:20px">${g ? `<section class="card"><h2>Sign-off</h2>${gn && R[gn.id].gate ? signBox(P, gn, R[gn.id]) : `<div class="note d"><span>${esc(g.why)}.</span></div>`}</section>` : ''}<section class="card"><h2>How it got here</h2><ol class="tl">${r.facts.map(f => `<li class="done"><span class="dt"></span><div><button class="lk" data-goto="${P.id}.${f.id}">${esc(f.n)}</button> <span class="muted s">${pc(f.conf)}</span><br><span class="f">${esc(f.t)}</span></div></li>`).join('')}</ol></section>
  <section class="card"><h2>What holds confidence back</h2>${weak(r).map(f => `<p><b class="strong">${esc(f.n)}</b> × ${nf(f.f, 2)}<br><span class="s muted">${esc(f.why)}</span></p>`).join('') || '<p class="muted">Nothing: complete data and exact steps only.</p>'}</section><section class="card"><h2>Data used</h2>${src.map(n => TB[n.cfg.table] ? `<a class="link" href="#t-${n.cfg.table}">${esc(TB[n.cfg.table].n)}</a>` : '').join('')}</section></div></div>${ownIn(P) ? ownNote : demo}`;
};
const ownIn = P => P.nodes.some(n => n.op === 'input' && TB[n.cfg.table]?.own);
const markdown = P => { const R = run(P), m = main(P, R), r = R[m.id]; return `# ${P.n}\n\n${P.q}\n\n**${r.say || r.t}**\n\nConfidence: ${pc(r.conf)}. Status: ${state(P, R)[0]}.${r.gate ? ' ' + r.gate.why + '.' : ''}\n\n## How it got here\n\n${r.facts.map((f, i) => `${i + 1}. **${f.n}** (${pc(f.conf)}): ${f.t}`).join('\n')}\n${ownIn(P) ? '' : '\nDemo data, fictional.\n'}`; };

/* ---------- draw ---------- */
let lastH = null;
const draw = () => {
  const [r, id] = parts(), P = PR(id), v = $('#view'), cv = $('#cv'), ins = $('#ins'), keep = cv && [cv.scrollLeft, cv.scrollTop, ins.scrollTop], f = document.activeElement && document.activeElement.id, same = lastH === location.hash; lastH = location.hash; if (!same) arm = null;
  document.body.classList.toggle('wide', r === 'p' && !!P); applyTheme(); shell();
  v.innerHTML = r === 'p' && P ? vCanvas(P) : r === 'r' && P ? vReport(P) : r === 't' && TB[id] ? vTable(TB[id]) : r === 'data' ? vData() : r === 'review' ? vReview() : vHome();
  if ($('#cv')) { if (same && keep) { [$('#cv').scrollLeft, $('#cv').scrollTop] = keep; $('#ins').scrollTop = keep[2]; } else if (!same) fitZ(P); }
  if (f && $('#' + f)) { const e = $('#' + f); e.focus({ preventScroll: true }); } if (!same) scrollTo(0, 0);
};
const fitZ = P => { const c = $('#cv'); if (!c || !P.nodes.length || !c.clientWidth || matchMedia('(max-width:900px)').matches) return; const w = Math.max(...P.nodes.map(n => n.x + NW + 40)); S.z = Math.max(.75, Math.min(1.1, Math.floor(c.clientWidth / w * 20) / 20)); $('.cvi').style.zoom = S.z; $('[data-z="0"]').textContent = Math.round(S.z * 100) + '%'; };
const nid = P => { let i = 1; while (P.nodes.some(n => n.id === 'n' + i)) i++; return 'n' + i; };
const link = (P, a, b) => {
  const n = P.nodes.find(x => x.id === b), s = P.nodes.find(x => x.id === a); if (!n || !s || a === b || n.in.includes(a)) return; if (!OPS[n.op].max) return toast('A data table takes no input'); if (s.op === 'output') return toast('An output is the end of the chain'); if (loops(P, a, b)) return toast('That would make a loop');
  step(P); if (n.in.length >= OPS[n.op].max) n.in.pop(); n.in.push(a); save(); draw();
};
const DEF = { input: () => ({ table: '' }), clean: () => ({ miss: 'mean', dup: 'yes' }), filter: () => ({ col: '', op: '>', val: '0' }), join: () => ({ type: 'inner', lk: '', rk: '' }), agg: () => ({ by: '', col: '', fn: 'sum' }), calc: () => ({ name: 'result', a: '', op: '*', b: '1' }), sort: () => ({ col: '', dir: 'desc', top: 10 }), score: () => ({ name: 'score', c1: '', w1: 1, d1: 'high', c2: '', w2: 1, d2: 'high', c3: '', w3: 1, d3: 'high' }), trend: () => ({ x: '', y: '', ahead: 6 }), relate: () => ({ x: '', y: '' }), whatif: () => ({ pct: -10 }), gate: () => ({ min: 75, rows: 5, who: 'Team lead' }), output: () => ({ type: 'table', x: '', y: '', act: '' }) };
const addStep = (P, op) => {
  const from = P.nodes.find(n => n.id === sel), ok = OPS[op].max && from && from.op !== 'output'; step(P); const n = { id: nid(P), op, n: OPS[op].n, x: from ? from.x + 260 : 40, y: from ? from.y : 40, cfg: DEF[op](), in: ok ? [from.id] : [] };
  while (P.nodes.some(q => Math.abs(q.x - n.x) < 210 && Math.abs(q.y - n.y) < 130)) n.y += 150;
  if (ok) { const A = run(P)[from.id], nums = A.cols.filter(c => A.rows.some(r => isN(r[c]))), k = nums[nums.length - 1] || '', first = A.cols[0] || ''; ['col', 'a', 'y'].forEach(z => { if (z in n.cfg) n.cfg[z] = k; }); if (op === 'relate') n.cfg.x = nums[0] || ''; else if ('x' in n.cfg) n.cfg.x = first; if (op === 'agg') n.cfg.by = first; if (op === 'score') n.cfg.c1 = k; if (op === 'join') n.cfg.lk = first; }
  P.nodes.push(n); sel = n.id; save(); $('#dlg').close?.(); draw();
};

/* ---------- project files: everything read from a file is checked and rebuilt field by field ---------- */
const pack = P => { const w = WS.find(x => x.id === P.ws), ids = new Set(P.nodes.filter(n => n.op === 'input').map(n => n.cfg.table)); return JSON.stringify({ app: 'nalar', v: 1, org: { id: w.id, n: w.n, d: w.d }, project: { n: P.n, q: P.q, nodes: P.nodes }, tables: S.tables.filter(t => ids.has(t.id)) }); };
const unpack = txt => {
  const F = JSON.parse(txt), no = m => { throw Error(m || 'That is not a Nalar project file'); }, str = (v, n) => String(v ?? '').slice(0, n), T = Date.now().toString(36), J = F && F.project; if (!F || F.app !== 'nalar' || F.v !== 1 || !J || !Array.isArray(J.nodes) || J.nodes.length > 200) no();
  const O = F.org || {}, on = str(O.n, 60).trim() || 'Opened files'; let w = WS.find(x => !x.own && x.id === O.id) || WS.find(x => x.own && x.n === on); if (!w) { w = { id: 'o' + T, n: on, d: str(O.d, 120) }; S.orgs.push(w); }
  const map = {}; (Array.isArray(F.tables) ? F.tables : []).slice(0, 20).forEach((t, i) => { const cols = t.cols.slice(0, 40).filter(c => /^[a-z]\w*$/i.test(c.c)).map(c => ({ c: c.c, t: c.t === 'number' ? 'number' : 'text', d: str(c.d, 200) })); if (!cols.length || !t.rows.length || t.rows.length > 5000) no('A table in that file is empty or too large'); const id = 'c' + T + i; map['_' + t.id] = id; S.tables.push({ id, ws: w.id, n: str(t.n, 60) || 'Table', d: str(t.d, 120), cols, rows: t.rows.map(r => Object.fromEntries(cols.map(c => { const v = Object.hasOwn(r, c.c) ? r[c.c] : null; return [c.c, v == null ? null : c.t === 'number' ? (isN(v) ? v : null) : String(v)]; }))) }); });
  const ids = J.nodes.map(n => n.id); if (new Set(ids).size !== ids.length || !ids.every(i => typeof i === 'string' && /^\w{1,20}$/.test(i))) no();
  const nodes = J.nodes.map(n => { if (!Object.hasOwn(OPS, n.op) || !isN(n.x) || !isN(n.y)) no(); const cfg = DEF[n.op](), c = n.cfg || {}; Object.keys(cfg).forEach(k => { if (Object.hasOwn(c, k) && (isN(c[k]) || typeof c[k] === 'string')) cfg[k] = c[k]; }); if (n.op === 'input') cfg.table = map['_' + cfg.table] || (TABLES.some(t => !t.own && t.id === cfg.table) ? cfg.table : ''); return { id: n.id, op: n.op, n: str(n.n, 60) || OPS[n.op].n, x: Math.min(2e4, Math.max(20, n.x)), y: Math.min(2e4, Math.max(10, n.y)), cfg, in: [...new Set(n.in)].filter(i => ids.includes(i)).slice(0, OPS[n.op].max) }; });
  let left = nodes; while (left.length) { const k = left.filter(n => n.in.some(i => left.some(x => x.id === i))); if (k.length === left.length) no('The steps in that file form a loop'); left = k; }
  const id = 'u' + T; S.pj.push({ id, ws: w.id, n: str(J.n, 60) || 'Opened project', q: str(J.q, 120), nodes }); sync(); return id;
};

/* ---------- events ---------- */
const ask = (t, body, ok, cl = '') => dlg(`<form method="dialog" id="dform"><h2>${t}</h2>${body}<div class="row wrap" style="justify-content:flex-end"><button type="button" class="btn q" data-x>Cancel</button><button class="btn ${cl}">${ok}</button></div></form>`);
const dl = window.claude?.use ? window.claude.use('downloads') : null; // file saving inside claude.ai
let onOk = null; const act = {
  reset() { undoAll = JSON.stringify(S); const th = S.theme; S = fresh(); sync(); S.theme = th; sel = null; for (const k in H) delete H[k]; save(); draw(); toast('Demo data reset', 1); },
  undoall() { if (undoAll) { S = JSON.parse(undoAll); sync(); undoAll = null; save(); $('#toast').hidden = true; draw(); } },
  undo() { jump(cur(), 'u', 'r'); }, redo() { jump(cur(), 'r', 'u'); }, desel() { sel = null; draw(); },
  add() { const P = cur(), from = P.nodes.find(n => n.id === sel); dlg(`<div class="head"><h2>Add a step</h2><button type="button" class="ghost" data-x aria-label="Close">✕</button></div><p class="muted s">${from && from.op !== 'output' ? `It will follow “${esc(from.n)}”.` : 'Select a card first to continue from it.'}</p><div class="pop" style="position:static;box-shadow:none;border:0;padding:0;background:none;max-height:60dvh;overflow:auto">${Object.entries(OPS).map(([k, o]) => `<button data-new="${k}"><span><span class="kind h-${HUE[o.mode]}">${o.mode}</span> <b class="strong">${o.n}</b></span><small>${o.d}</small></button>`).join('')}</div>`); },
  newo() { ask('New organisation', `<label class="field">Name<input id="d-n" required maxlength="60"></label><label class="field">What it does<input id="d-q" maxlength="120"></label>`, 'Create'); onOk = () => { const n = $('#d-n').value.trim(); if (!n) return; S.orgs.push({ id: 'o' + Date.now().toString(36), n, d: $('#d-q').value.trim() }); sync(); save(); draw(); toast(`“${n}” added`); }; },
  async file() {
    const P = cur(), name = (P.n.replace(/\W+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'project') + '.nalar.json', text = pack(P); draw();
    if (window.claude?.use) { let d = null; try { d = await dl; } catch (e) { } if (!d) return toast('Saving files is not available in this view'); try { await d.save({ filename: name, data: text }); } catch (e) { return toast('The file was not saved'); } return toast('Project file saved. Sign-offs are not included'); }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast('Project file sent to your downloads. Sign-offs are not included');
  },
  open() { ask('Open a project file', `<p class="muted s">Choose a file ending in .nalar.json. It is added as a new project; nothing is replaced.</p><label class="field">File<input id="d-f" type="file" accept=".json,application/json" required></label>`, 'Open'); onOk = () => { const f = $('#d-f').files[0]; if (!f) return; if (f.size > 8e6) return toast('That file is over 8 MB'); const rd = new FileReader(); rd.onerror = () => toast('That file could not be read'); rd.onload = () => { const old = JSON.stringify(S); try { const id = unpack(rd.result); if (!save()) throw Error('No room left in this browser'); location.hash = 'p-' + id; toast('Project opened'); } catch (e) { S = JSON.parse(old); sync(); save(); toast(e instanceof SyntaxError || e instanceof TypeError ? 'That is not a Nalar project file' : e.message); } }; rd.readAsText(f); }; },
  csv() { ask('Add a CSV file', `<p class="muted s">First row must be the headings. Up to 5,000 rows and 2 MB. Date columns also get a month column, ready to group and forecast. The file stays in this browser.</p><label class="field">File<input id="d-f" type="file" accept=".csv,.tsv,.txt,text/csv" required></label><label class="field">Table name<input id="d-n" maxlength="60" placeholder="Uses the file name if empty"></label><label class="field">Organisation<select id="d-w">${opt(WS.map(w => [w.id, w.n]))}</select></label>`, 'Add'); onOk = () => { const f = $('#d-f').files[0], n = $('#d-n').value.trim(), ws = $('#d-w').value; if (!f) return; if (f.size > 2e6) return toast('That file is over 2 MB'); const rd = new FileReader(); rd.onerror = () => toast('That file could not be read'); rd.onload = () => { let p; try { p = parseCSV(rd.result); } catch (e) { return toast(e.message); } const id = 'c' + Date.now().toString(36); S.tables.push({ id, ws, n: n || f.name.replace(/\.\w+$/, '').slice(0, 60) || 'My table', d: 'Added from a file', ...p }); sync(); if (!save()) { S.tables.pop(); sync(); save(); return toast('No room left in this browser. Try a smaller file'); } location.hash = 't-' + id; toast(`${p.rows.length} rows added`); }; rd.readAsText(f); }; },
  delt() { undoAll = JSON.stringify(S); const id = parts()[1], n = TB[id].n; S.tables = S.tables.filter(t => t.id !== id); sync(); save(); location.hash = 'data'; toast(`“${n}” removed`, 1); },
  newp() { ask('New project', `<label class="field">Title<input id="d-n" required maxlength="60"></label><label class="field">Question it should answer<input id="d-q" maxlength="120"></label><label class="field">Organisation<select id="d-w">${opt(WS.map(w => [w.id, w.n]))}</select></label><label class="field">Start from<select id="d-t">${opt([['', 'An empty canvas'], ...SEED.map(p => [p.id, `Template: ${p.n}`])])}</select><span class="hint">A template brings its steps. In another organisation, choose your own table and columns.</span></label>`, 'Create'); onOk = () => { const n = $('#d-n').value.trim(); if (!n) return; const id = 'u' + Date.now().toString(36), ws = $('#d-w').value, t = SEED.find(p => p.id === $('#d-t').value), nodes = t ? clone(t.nodes) : []; nodes.forEach(x => { if (x.op === 'input' && TB[x.cfg.table].ws !== ws) x.cfg.table = ''; }); S.pj.push({ id, ws, n, q: $('#d-q').value.trim() || (t ? t.q : ''), nodes }); sel = null; save(); location.hash = 'p-' + id; }; },
  ren() { const P = cur(); ask('Rename project', `<label class="field">Title<input id="d-n" required maxlength="60" value="${esc(P.n)}"></label><label class="field">Question<input id="d-q" maxlength="120" value="${esc(P.q)}"></label>`, 'Save'); onOk = () => { const n = $('#d-n').value.trim(); if (n) P.n = n; P.q = $('#d-q').value.trim(); save(); draw(); }; },
  tidy() { const P = cur(); step(P); layout(P); save(); draw(); fitZ(P); },
  dupp() { const P = clone(cur()); P.id = 'u' + Date.now().toString(36); P.n += ' (copy)'; S.pj.push(P); save(); location.hash = 'p-' + P.id; },
  delp() { undoAll = JSON.stringify(S); const P = cur(); S.pj = S.pj.filter(p => p !== P); save(); location.hash = 'home'; toast(`“${P.n}” deleted`, 1); },
  dupn() { const P = cur(), n = P.nodes.find(x => x.id === sel); step(P); const c = { ...clone(n), id: nid(P), n: n.n + ' (copy)', y: n.y + 150 }; P.nodes.push(c); sel = c.id; save(); draw(); },
  deln() { const P = cur(); step(P); P.nodes = P.nodes.filter(n => n.id !== sel); P.nodes.forEach(n => { n.in = n.in.filter(i => i !== sel); }); sel = null; save(); draw(); toast('Step deleted. Use Undo to bring it back'); },
  md() { const t = markdown(PR(parts()[1])); const no = () => dlg(`<h2>Copy this report</h2><textarea style="width:100%;min-height:240px;background:var(--canvas);color:inherit;border:1px solid var(--line2);border-radius:10px;padding:10px" readonly>${esc(t)}</textarea><button class="btn" data-x>Close</button>`); try { navigator.clipboard.writeText(t).then(() => toast('Report copied'), no); } catch (e) { no(); } },
};
let moved = false;
document.addEventListener('click', e => {
  const q = s => e.target.closest(s); let t;
  if (moved) { moved = false; return; }
  if ((t = q('[data-pop]'))) { pop = pop === t.dataset.pop ? null : t.dataset.pop; draw(); return; }
  const had = pop; if (pop) pop = null;
  if (q('[data-x]')) { $('#dlg').close?.(); return; }
  if ((t = q('[data-act]'))) return act[t.dataset.act]();
  if ((t = q('[data-delo]'))) { undoAll = JSON.stringify(S); const id = t.dataset.delo, n = WS.find(w => w.id === id).n; S.orgs = S.orgs.filter(o => o.id !== id); S.pj = S.pj.filter(p => p.ws !== id); S.tables = S.tables.filter(x => x.ws !== id); sync(); save(); draw(); return toast(`“${n}” removed with its projects and tables`, 1); }
  if ((t = q('[data-theme-set]'))) { S.theme = t.dataset.themeSet; save(); return draw(); }
  if ((t = q('[data-new]'))) return addStep(cur(), t.dataset.new);
  if ((t = q('[data-z]'))) { const P = cur(); if (t.dataset.z === '0') fitZ(P); else S.z = Math.round(Math.max(.4, Math.min(1.4, S.z + +t.dataset.z)) * 100) / 100; save(); return draw(); }
  if ((t = q('[data-cut]'))) { const P = cur(), [a, b] = t.dataset.cut.split('>'); step(P); const n = P.nodes.find(x => x.id === b); n.in = n.in.filter(i => i !== a); save(); return draw(); }
  if ((t = q('[data-sign]'))) { const [p, n, ok] = t.dataset.sign.split('.'); ask(ok === '1' ? 'Approve this conclusion' : 'Send it back', `<label class="field">Your name<input id="d-who" required maxlength="40" value="${esc(S.me)}"></label><label class="field">Reason<textarea id="d-note" required maxlength="240"></textarea></label>`, ok === '1' ? 'Approve' : 'Send back', ok === '1' ? '' : 'dg'); onOk = () => { const who = $('#d-who').value.trim(), note = $('#d-note').value.trim(); if (!who || !note) return; const P = PR(p), g = run(P)[n].gate; S.me = who; S.rev[p + '.' + n] = { sig: g.sig, ok: ok === '1', who, note }; log(`${who} ${ok === '1' ? 'approved' : 'sent back'} “${P.n}”: ${note}`, p); save(); draw(); }; return; }
  if ((t = q('[data-unsign]'))) { const k = t.dataset.unsign; delete S.rev[k]; log(`Sign-off withdrawn on “${PR(k.split('.')[0]).n}”`); save(); return draw(); }
  if ((t = q('[data-goto]'))) { const [p, n] = t.dataset.goto.split('.'); sel = n; location.hash = 'p-' + p; return; }
  if ((t = q('[data-sel]'))) { sel = t.dataset.sel; return draw(); }
  if ((t = q('[data-out]'))) { arm = arm === t.dataset.out ? null : t.dataset.out; draw(); if (arm) toast('Now select the card to link to'); return; }
  if ((t = q('[data-node]'))) { const P = cur(), id = t.dataset.node; if (arm && arm !== id) { const a = arm; arm = null; link(P, a, id); return draw(); } sel = id; draw(); if (matchMedia('(max-width:900px)').matches) $('#ins').scrollIntoView?.(); return; }
  if (had) draw();
});
document.addEventListener('submit', e => { if (e.target.id !== 'dform') return; const f = onOk; onOk = null; f && f(); });
/* drag cards, or drag a link from an output dot */
document.addEventListener('pointerdown', e => {
  const P = cur(), t = e.target.closest?.('[data-node]'); moved = false; if (!P || !t || e.button || matchMedia('(max-width:900px)').matches) return; const n = P.nodes.find(x => x.id === t.dataset.node), out = e.target.closest('[data-out]'); if (e.target.closest('[data-in]')) return;
  const sx = e.clientX, sy = e.clientY, ox = n.x, oy = n.y, z = S.z, R = run(P); let on = false; const svg = $('.cvi>svg');
  const mv = v => { const dx = (v.clientX - sx) / z, dy = (v.clientY - sy) / z; if (!on && Math.hypot(dx, dy) < 4) return; if (!on) { on = true; if (!out) step(P); } if (out) { const o = outP(n); $('#tmp').setAttribute('d', wire(o, [o[0] + dx, o[1] + dy])); } else { n.x = Math.max(20, Math.round((ox + dx) / 10) * 10); n.y = Math.max(10, Math.round((oy + dy) / 10) * 10); t.style.left = n.x + 'px'; t.style.top = n.y + 'px'; svg.innerHTML = wires(P, R) + '<path class="wire tmp" id="tmp" d=""/>'; } };
  const up = v => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (!on) return; moved = true; setTimeout(() => { moved = false; }, 0); if (out) { $('#tmp').setAttribute('d', ''); const to = document.elementFromPoint(v.clientX, v.clientY)?.closest('[data-node]'); if (to) link(P, n.id, to.dataset.node); } else { save(); draw(); } };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
});
document.addEventListener('change', e => {
  const P = cur(), d = e.target.dataset, n = P && P.nodes.find(x => x.id === sel); if (!n) return;
  if (d.cfg) { if (d.cfg !== 'pct') step(P); n.cfg[d.cfg] = e.target.type === 'number' || e.target.type === 'range' ? +e.target.value : e.target.value; save(); draw(); }
  else if (d.name !== undefined) { const v = e.target.value.trim(); if (v) { step(P); n.n = v; save(); } draw(); }
  else if (d.link && e.target.value) link(P, e.target.value, d.link);
});
let sliding = false;
document.addEventListener('input', e => {
  if (e.target.id === 'q') { fq = e.target.value; const p = e.target.selectionStart; draw(); $('#q').setSelectionRange?.(p, p); return; }
  if (e.target.dataset.cfg !== 'pct') return; const P = cur(), n = P.nodes.find(x => x.id === sel); if (!sliding) { step(P); sliding = true; } n.cfg.pct = +e.target.value; $('#pv').textContent = `${n.cfg.pct > 0 ? '+' : ''}${n.cfg.pct}%`; const R = run(P); $('#live').innerHTML = live(P, n, R[n.id]); P.nodes.forEach(x => { const el = $(`[data-node="${x.id}"]`); if (el) el.outerHTML = node(x, R[x.id]); });
});
document.addEventListener('change', () => { sliding = false; });
document.addEventListener('keydown', e => {
  const P = cur(), typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  if (e.key === 'Escape') { if (pop) { const k = pop; pop = null; draw(); $(`[data-pop="${k}"]`)?.focus(); } else if (arm) { arm = null; draw(); } else if (P && sel && !$('#dlg').open) { sel = null; draw(); } return; }
  if (!P || typing || $('#dlg').open) return; const c = e.target.closest?.('[data-node]');
  if (c && e.target === c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const id = c.dataset.node; sel = id; draw(); $(`[data-node="${id}"]`).focus(); }
  if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); act.deln(); }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); act[e.shiftKey ? 'redo' : 'undo'](); }
});
addEventListener('hashchange', () => { pop = null; const [r, id] = parts(); if (r === 'p' && !(PR(id)?.nodes.some(n => n.id === sel))) sel = null; draw(); });
draw();
}
