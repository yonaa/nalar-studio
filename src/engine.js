/* ===== Engine: every number on screen is worked out here from the rows. Nothing is random. ===== */
let REVS = () => ({}); const REV = () => REVS(); // sign-offs, supplied by the app
const isN = v => typeof v === 'number' && isFinite(v);
const nf = (v, d) => (+v).toLocaleString('en', { minimumFractionDigits: 0, maximumFractionDigits: d ?? (Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 10 ? 1 : 2) });
const pc = v => nf(v * 100, 0) + '%';
const cell = v => v == null || v === '' ? '—' : isN(v) ? (v > 1900 && v < 2100 && Number.isInteger(v) ? '' + v : nf(v)) : '' + v;
const say = c => String(c).replace(/^sum_/, 'total ').replace(/^mean_/, 'average ').replace(/^min_/, 'lowest ').replace(/^max_/, 'highest ').replace(/_/g, ' '); // column name as words
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(36); };
/* Steps. mode = what kind of thinking it is; max = inputs it takes. */
const OPS = {
  input: { n: 'Data table', mode: 'Input', max: 0, d: 'Start from a table in the data library' },
  clean: { n: 'Clean', mode: 'Interpret', max: 1, d: 'Remove repeats and deal with blanks' },
  filter: { n: 'Filter', mode: 'Interpret', max: 1, d: 'Keep only the rows that match' },
  join: { n: 'Join', mode: 'Interpret', max: 2, d: 'Match two tables on a shared column' },
  agg: { n: 'Group', mode: 'Interpret', max: 1, d: 'Sum, average or count per group' },
  calc: { n: 'Calculate', mode: 'Interpret', max: 1, d: 'Add a column from two others' },
  sort: { n: 'Rank', mode: 'Interpret', max: 1, d: 'Sort and keep the top rows' },
  score: { n: 'Score', mode: 'Reason', max: 1, d: 'Combine up to three signs into 0 to 100' },
  trend: { n: 'Forecast', mode: 'Reason', max: 1, d: 'Extend a monthly line forward' },
  relate: { n: 'Link two numbers', mode: 'Reason', max: 1, d: 'Measure how one number moves another' },
  whatif: { n: 'What if', mode: 'What if', max: 1, d: 'Change one number and see the effect' },
  gate: { n: 'Approval gate', mode: 'Check', max: 1, d: 'Stop weak conclusions, or ask a person' },
  output: { n: 'Output', mode: 'Output', max: 1, d: 'Chart, table or decision' },
};
const HUE = { Input: 'grey', Interpret: 'blue', Reason: 'purple', 'What if': 'orange', Check: 'indigo', Output: 'green' };
const FN = { sum: 'Total', mean: 'Average', count: 'Count', min: 'Lowest', max: 'Highest' };
const need = (R, c, num) => { if (!R.cols.includes(c)) throw Error(c ? `Column “${c}” is not in the data coming in` : 'Choose a column'); if (num && !R.rows.some(r => isN(r[c]))) throw Error(`Column “${c}” has no numbers`); return c; };
const fit = (X, Y) => { const mx = mean(X), my = mean(Y), sxx = X.reduce((s, x) => s + (x - mx) ** 2, 0), b = sxx ? X.reduce((s, x, i) => s + (x - mx) * (Y[i] - my), 0) / sxx : 0, a = my - b * mx, ss = Y.reduce((s, y) => s + (y - my) ** 2, 0), r2 = ss ? 1 - Y.reduce((s, y, i) => s + (y - a - b * X[i]) ** 2, 0) / ss : 0; return { a, b, r2 }; };
const lab = (R, r) => cell(r[['name', 'clinic', 'sku'].find(c => R.cols.includes(c)) || R.cols[0]]);
/* One step. Returns rows, columns, a sentence, and the factor by which this step changes confidence. */
const STEP = {
  input(n, I, o) {
    const t = TB[n.cfg.table]; if (!t) throw Error('Choose a table');
    const q = quality(t); o.rows = t.rows; o.cols = t.cols.map(c => c.c); o.conf = 1; o.set = (1 - q.miss) * (1 - q.dup);
    return [`${t.rows.length} rows from ${t.n}. ${q.blank ? q.blank + ' blank cells' : 'No blanks'}, ${q.reps ? q.reps + ' repeated rows' : 'no repeats'}.`, o.set, 'Share of cells that are filled and not repeated'];
  },
  clean(n, [A], o) {
    let rows = A.rows, reps = 0, f = 1; const c = n.cfg;
    if (c.dup === 'yes') { const s = new Set(); rows = rows.filter(r => { const k = JSON.stringify(r); if (s.has(k)) return false; s.add(k); return true; }); reps = A.rows.length - rows.length; }
    const blank = rows.reduce((s, r) => s + A.cols.filter(k => r[k] == null).length, 0), all = rows.length * A.cols.length || 1; let msg;
    if (c.miss === 'drop') { const k = rows.filter(r => A.cols.every(x => r[x] != null)); f = Math.sqrt(k.length / (rows.length || 1)); msg = `${rows.length - k.length} rows with blanks dropped`; rows = k; }
    else { const m = {}; A.cols.forEach(k => { const v = rows.map(r => r[k]).filter(isN); m[k] = v.length ? mean(v) : 'Not given'; }); rows = rows.map(r => { const x = { ...r }; A.cols.forEach(k => { if (x[k] == null) x[k] = m[k]; }); return x; }); f = 1 - blank / all; msg = `${blank} blanks filled with the average`; }
    o.rows = rows; o.set = f; return [`${reps} repeated rows removed, ${msg}. ${rows.length} rows left.`, f, c.miss === 'drop' ? 'Restarts at how much data survived the cleaning' : 'Restarts at the share of cells that were not guessed'];
  },
  filter(n, [A], o) {
    const { col, op, val } = n.cfg; need(A, col); const v = val !== '' && !isNaN(val) ? +val : val, T = { '=': x => x == v, '≠': x => x != v, '>': x => x != null && x > v, '≥': x => x != null && x >= v, '<': x => x != null && x < v, '≤': x => x != null && x <= v }[op];
    o.rows = A.rows.filter(r => T(r[col])); o.say = `${o.rows.length} of ${A.rows.length} rows have ${say(col)} ${op} ${cell(v)}${o.rows.length && o.rows.length < 7 ? ': ' + o.rows.map(r => lab(o, r)).join(', ') : ''}.`; return [o.say, 1];
  },
  join(n, [A, B], o) {
    if (!B) throw Error('Needs two inputs'); const { type, lk, rk } = n.cfg; need(A, lk); need(B, rk);
    const m = new Map(); B.rows.forEach(r => { const k = r[rk]; m.has(k) ? m.get(k).push(r) : m.set(k, [r]); });
    const extra = B.cols.filter(c => c !== rk), nm = c => A.cols.includes(c) ? c + '_2' : c, used = new Set(), out = []; let hit = 0;
    A.rows.forEach(r => { const b = r[lk] == null ? null : m.get(r[lk]); if (b) { hit++; used.add(r[lk]); b.forEach(x => out.push({ ...r, ...Object.fromEntries(extra.map(c => [nm(c), x[c]])) })); } else if (type === 'left' || type === 'full') out.push({ ...r, ...Object.fromEntries(extra.map(c => [nm(c), null])) }); });
    if (type === 'right' || type === 'full') B.rows.filter(x => !used.has(x[rk])).forEach(x => out.push({ ...Object.fromEntries(A.cols.map(c => [c, c === lk ? x[rk] : null])), ...Object.fromEntries(extra.map(c => [nm(c), x[c]])) }));
    o.rows = out; o.cols = [...A.cols, ...extra.map(nm)]; const f = A.rows.length ? hit / A.rows.length : 0;
    return [`${hit} of ${A.rows.length} rows found a match on ${say(lk)}. ${out.length} rows out.`, f, 'Share of rows that found a match'];
  },
  agg(n, [A], o) {
    const { by, col, fn } = n.cfg; need(A, by); if (fn !== 'count') need(A, col, 1);
    const g = new Map(); A.rows.forEach(r => { const k = r[by]; g.has(k) || g.set(k, []); g.get(k).push(r); });
    const y = fn === 'count' ? 'count' : fn + '_' + col, sizes = [];
    o.rows = [...g].map(([k, l]) => { const v = l.map(r => r[col]).filter(isN); sizes.push(fn === 'count' ? l.length : v.length); const x = fn === 'count' ? l.length : !v.length ? null : fn === 'sum' ? v.reduce((a, b) => a + b, 0) : fn === 'mean' ? mean(v) : fn === 'min' ? Math.min(...v) : Math.max(...v); return { [by]: k, [y]: x, rows: l.length }; }); o.cols = [by, y, 'rows'];
    const s = o.rows.filter(r => r[y] != null).sort((a, b) => b[y] - a[y]), lo = Math.min(...sizes), f = fn === 'mean' ? lo / (lo + 4) : 1;
    if (s.length > 1) { const a = s[0], z = s[s.length - 1], share = A.rows.every(r => r[col] == null || r[col] === 0 || r[col] === 1), F = share && fn === 'mean' ? pc : cell; o.say = `${say(by)[0].toUpperCase() + say(by).slice(1)} “${a[by]}” has the highest ${FN[fn].toLowerCase()}${fn === 'count' ? '' : ' ' + say(col)} (${F(a[y])}); “${z[by]}” the lowest (${F(z[y])}).`; }
    return [`${o.rows.length} groups by ${say(by)}. Smallest group: ${lo} rows.`, f, fn === 'mean' ? 'An average of few rows is less certain' : ''];
  },
  calc(n, [A], o) {
    const { name, a, op, b } = n.cfg, k = (name || '').trim(); if (!/^[a-z]\w*$/i.test(k)) throw Error('Name the new column with letters, digits or _'); need(A, a, 1); const c = b !== '' && !isNaN(b) ? +b : null; if (c === null) need(A, b, 1); let bad = 0;
    o.rows = A.rows.map(r => { const x = r[a], y = c ?? r[b]; let v = isN(x) && isN(y) ? op === '+' ? x + y : op === '-' ? x - y : op === '*' ? x * y : y ? x / y : null : null; if (v === null) bad++; return { ...r, [k]: v }; }); o.cols = [...new Set([...A.cols, k])];
    return [`${say(k)} = ${say(a)} ${{ '*': '×', '/': '÷', '-': '−', '+': '+' }[op]} ${say(b)}.${bad ? ` ${bad} rows could not be worked out.` : ''}`, A.rows.length ? 1 - bad / A.rows.length : 1, 'Share of rows that could be worked out'];
  },
  sort(n, [A], o) {
    const { col, dir, top } = n.cfg; need(A, col); const s = dir === 'asc' ? 1 : -1;
    o.rows = [...A.rows].sort((a, b) => (a[col] == null) - (b[col] == null) || (a[col] < b[col] ? -s : a[col] > b[col] ? s : 0)); if (+top > 0) o.rows = o.rows.slice(0, +top);
    if (o.rows.length) o.say = `${lab(o, o.rows[0])} comes first with ${say(col)} ${cell(o.rows[0][col])}${o.rows.length > 2 ? `, then ${lab(o, o.rows[1])} and ${lab(o, o.rows[2])}` : ''}.`; return [`Sorted by ${say(col)}, ${dir === 'asc' ? 'lowest' : 'highest'} first. ${o.rows.length} rows kept.`, 1];
  },
  score(n, [A], o) {
    const c = n.cfg, t = [1, 2, 3].filter(i => c['c' + i]).map(i => ({ c: need(A, c['c' + i], 1), w: +c['w' + i] || 0, d: c['d' + i] })), W = t.reduce((s, x) => s + x.w, 0); if (!W) throw Error('Give at least one sign a weight above 0'); const k = (c.name || '').trim(); if (!/^[a-z]\w*$/i.test(k)) throw Error('Name the score with letters, digits or _');
    const pr = t.map(x => { const v = A.rows.map(r => r[x.c]).filter(isN).sort((a, b) => a - b); return z => { if (!isN(z)) return .5; let l = 0, e = 0; v.forEach(q => { q < z ? l++ : q === z && e++; }); const p = (l + e / 2) / v.length; return x.d === 'low' ? 1 - p : p; }; });
    o.rows = A.rows.map(r => ({ ...r, [k]: Math.round(t.reduce((s, x, i) => s + x.w * pr[i](r[x.c]), 0) / W * 100) })); o.cols = [...new Set([...A.cols, k])]; const N = A.rows.length, hi = o.rows.filter(r => r[k] >= 80).length;
    o.say = `${hi} of ${N} rows score 80 or more on ${say(k)}.`; return [`${say(k)[0].toUpperCase() + say(k).slice(1)} combines ${t.map(x => `${x.d === 'low' ? 'low' : 'high'} ${say(x.c)} (${pc(x.w / W)})`).join(', ')}.`, .8 * N / (N + 4), 'A score built from signs is a best guess, not a proof'];
  },
  trend(n, [A], o) {
    const { x, y } = n.cfg, h = Math.max(1, Math.min(12, +n.cfg.ahead || 6)); need(A, x); need(A, y, 1); const R = A.rows.filter(r => isN(r[y])).sort((a, b) => a[x] < b[x] ? -1 : 1), cut = n.cfg.last === 'drop' ? R.pop() : null, N = R.length; if (N < 8) throw Error('Needs at least 8 points in time'); if (!R.every(r => /^\d{4}-\d\d$/.test(r[x]))) throw Error(`“${x}” must hold months like 2026-05`); if (new Set(R.map(r => r[x])).size < N) throw Error('More than one row per month. Group by month first');
    const model = Y => { const f = fit(Y.map((_, i) => i), Y), se = Array(12).fill(0), ct = Array(12).fill(0); if (Y.length >= 21) Y.forEach((v, i) => { se[i % 12] += v - f.a - f.b * i; ct[i % 12]++; }); return i => f.a + f.b * i + (ct[i % 12] ? se[i % 12] / ct[i % 12] : 0); };
    const Y = R.map(r => r[y]), bt = model(Y.slice(0, -3)), err = mean([3, 2, 1].map(i => Math.abs(bt(N - i) - Y[N - i]) / (Math.abs(Y[N - i]) || 1))), f = model(Y); let [yr, mo] = R[N - 1][x].split('-').map(Number); const fut = [];
    for (let i = 0; i < h; i++) { mo++; if (mo > 12) { mo = 1; yr++; } fut.push({ [x]: `${yr}-${String(mo).padStart(2, '0')}`, [y]: Math.round(f(N + i) * 10) / 10, kind: 'forecast' }); }
    o.rows = [...R.map(r => ({ [x]: r[x], [y]: r[y], kind: 'actual' })), ...fut]; o.cols = [x, y, 'kind']; const e = fut[h - 1], g = e[y] / Y[N - 1] - 1;
    o.say = `${say(y)[0].toUpperCase() + say(y).slice(1)} goes from ${cell(Y[N - 1])} in ${R[N - 1][x]} to about ${cell(e[y])} in ${e[x]}, ${g >= 0 ? 'up' : 'down'} ${pc(Math.abs(g))}, if the past pattern holds.`; return [`Straight line${N >= 24 ? ' plus time of year' : ''}, tested on the last 3 months: off by ${nf(err * 100, 1)}% on average.${cut ? ` ${cut[x]} left out as unfinished.` : ''}`, .9 * Math.max(0, 1 - err), 'The past may not repeat; test error is taken off'];
  },
  relate(n, [A], o) {
    const { x, y } = n.cfg; need(A, x, 1); need(A, y, 1); if (x === y) throw Error('Choose two different columns'); const R = A.rows.filter(r => r[x] > 0 && r[y] > 0); if (R.length < 6) throw Error('Needs at least 6 rows above zero'); const f = fit(R.map(r => Math.log(r[x])), R.map(r => Math.log(r[y])));
    o.model = { x, y, e: f.b, lo: Math.min(...R.map(r => r[x])), hi: Math.max(...R.map(r => r[x])), mid: mean(R.map(r => r[x])) }; const N = R.length; o.say = `Each 1% rise in ${say(x)} comes with a ${nf(Math.abs(f.b), 1)}% ${f.b < 0 ? 'fall' : 'rise'} in ${say(y)}.`;
    return [`${o.say} The link explains ${pc(Math.max(0, f.r2))} of the differences in ${N} rows.`, .9 * Math.sqrt(Math.max(0, f.r2)) * N / (N + 2), 'Strength of the link and number of rows'];
  },
  whatif(n, [A], o) {
    const m = A.model, p = +n.cfg.pct || 0; if (!m) throw Error('Put this after “Link two numbers”'); const at = q => ({ change: q, [m.y + '_index']: Math.round(100 * Math.pow(1 + q / 100, m.e)), income_index: Math.round(1000 * Math.pow(1 + q / 100, m.e + 1)) / 10 });
    o.rows = [...new Set([-30, -20, -10, 0, 10, 20, 30, p])].sort((a, b) => a - b).map(at); o.cols = ['change', m.y + '_index', 'income_index']; const z = at(p), v = m.mid * (1 + p / 100), inside = v >= m.lo && v <= m.hi; o.mark = p;
    o.say = p ? `${p > 0 ? 'Raising' : 'Cutting'} ${m.x} by ${Math.abs(p)}% moves ${say(m.y)} to ${z[m.y + '_index']} and income to ${nf(z.income_index, 1)}, where today is 100.` : `No change set. Move the slider to test a different ${m.x}.`;
    return [`${say(m.x)[0].toUpperCase() + say(m.x).slice(1)} ${p > 0 ? '+' : ''}${p}% gives ${nf(v, 1)}; tested range is ${nf(m.lo, 1)} to ${nf(m.hi, 1)}.`, inside ? 1 : .6, inside ? 'Inside the tested range' : 'Outside the tested range, so this is a stretch'];
  },
  gate(n, [A], o, P) {
    const min = (+n.cfg.min || 0) / 100, mr = +n.cfg.rows || 0, few = A.rows.length < mr, sig = hash(JSON.stringify([A.rows, A.conf.toFixed(3), n.cfg])), rv = REV()[P.id + '.' + n.id], live = rv && rv.sig === sig ? rv : null;
    let st = few ? 'blocked' : Math.round(A.conf * 100) >= Math.round(min * 100) ? 'passed' : A.conf >= min - .2 ? 'review' : 'blocked', why = few ? `Only ${A.rows.length} rows; the gate asks for ${mr}` : st === 'passed' ? `${pc(A.conf)} sure, above the ${pc(min)} needed` : st === 'review' ? `${pc(A.conf)} sure, just under the ${pc(min)} needed. ${n.cfg.who || 'A person'} must decide` : `${pc(A.conf)} sure, far under the ${pc(min)} needed. More data is required`;
    if (st === 'review' && live) { st = live.ok ? 'passed' : 'blocked'; why = `${live.ok ? 'Approved' : 'Sent back'} by ${live.who}: “${live.note}”`; }
    o.gate = { st, why, sig, who: n.cfg.who, node: n.id, old: !!rv && !live, by: live && live.who }; const rank = { blocked: 2, review: 1, passed: 0 }; if (A.gate && rank[A.gate.st] > rank[st]) o.gate = { ...A.gate };
    return [why + '.', 1];
  },
  output(n, [A], o) {
    const { type, x, y } = n.cfg; if (type !== 'table') { need(A, x); need(A, y, 1); }
    if (type === 'decision') { o.act = !A.gate ? { st: 'blocked', why: 'No approval gate before this decision. Add one' } : A.gate.st === 'passed' ? { st: 'go', why: A.gate.why } : { st: A.gate.st, why: A.gate.why }; return [o.act.st === 'go' ? `Cleared: ${n.cfg.act || 'go ahead'}.` : `On hold. ${o.act.why}.`, 1]; }
    return [`${{ bar: 'Bars', line: 'Line', scatter: 'Dots', table: 'Table' }[type]} of ${A.rows.length} rows.`, 1];
  },
};
const qMemo = {};
function quality(t) {
  if (qMemo[t.id]) return qMemo[t.id]; const s = new Set(); let reps = 0, blank = 0; const by = {};
  t.rows.forEach(r => { const k = JSON.stringify(r); s.has(k) ? reps++ : s.add(k); t.cols.forEach(({ c }) => { if (r[c] == null) { blank++; by[c] = (by[c] || 0) + 1; } }); });
  return qMemo[t.id] = { reps, blank, by, miss: blank / (t.rows.length * t.cols.length), dup: reps / t.rows.length };
}
/* Runs a project. A step with a problem reports it; steps after it say which one to fix. */
function run(P) {
  const R = {}, by = Object.fromEntries(P.nodes.map(n => [n.id, n])), busy = new Set();
  const go = id => {
    if (R[id]) return R[id]; const n = by[id], op = OPS[n.op], o = { rows: [], cols: [], facts: [], conf: 0 }; if (busy.has(id)) return { ...o, err: 'These steps form a loop' }; busy.add(id);
    const I = n.in.filter(i => by[i]).slice(0, op.max).map(go);
    try {
      if (I.length < Math.min(1, op.max)) throw Error('Connect an input'); const bad = n.in.find(i => R[i] && R[i].err); if (bad) throw Error(`Waiting for “${by[bad].n}”`); const A = I[0];
      if (A) { o.rows = A.rows; o.cols = A.cols; o.say = A.say; o.model = A.model; o.mark = A.mark; o.conf = I.reduce((c, x) => c * x.conf, 1); const w = I.map(x => x.gate).filter(Boolean).sort((a, b) => 'prb'.indexOf(b.st[0]) - 'prb'.indexOf(a.st[0])); o.gate = w[0]; const seen = new Set(); o.facts = I.flatMap(x => x.facts).filter(f => !seen.has(f.id) && seen.add(f.id)); }
      const [t, f, why] = STEP[n.op](n, I, o, P); o.conf = n.op === 'clean' ? f : o.conf * f; o.t = t; o.facts = [...o.facts, { id, n: n.n, op: n.op, t, conf: o.conf, f, why }];
      if (!o.rows.length && n.op !== 'gate' && n.op !== 'output') o.warn = 'No rows left';
    } catch (e) { o.err = e.message; o.rows = []; o.cols = I[0] ? I[0].cols : []; }
    busy.delete(id); return R[id] = o;
  };
  P.nodes.forEach(n => go(n.id)); return R;
}
/* Would connecting a into b make a loop? */
const loops = (P, a, b) => { const by = Object.fromEntries(P.nodes.map(n => [n.id, n])), up = i => i === b || (by[i]?.in || []).some(up); return up(a); };
/* Lines steps up left to right, four to a row, so long chains stay readable. */
const layout = P => {
  const by = Object.fromEntries(P.nodes.map(n => [n.id, n])), dp = {}, d = i => dp[i] ?? (dp[i] = 1 + Math.max(-1, ...by[i].in.filter(x => by[x]).map(d))), c = {}, tall = {};
  P.nodes.forEach(n => d(n.id)); P.nodes.forEach(n => { const u = P.nodes.filter(x => x.in.includes(n.id)).map(x => dp[x.id]); if (!n.in.length && u.length) dp[n.id] = Math.min(...u) - 1; }); // a table sits just before the step that uses it
  P.nodes.forEach(n => { const k = d(n.id); c[k] = (c[k] || 0) + 1; n.r = c[k] - 1; const b = k >> 2; tall[b] = Math.max(tall[b] || 1, c[k]); });
  P.nodes.forEach(n => { const k = d(n.id); let y = 40; for (let b = 0; b < k >> 2; b++) y += (tall[b] || 1) * 150 + 20; n.x = 40 + (k & 3) * 260; n.y = y + n.r * 150; delete n.r; }); return P;
};
SEED.forEach(layout);
/* Dates such as 2026-05-14, 14/05/2026 or 5/14/26 to months. Null if the column is not all dates. */
const months = v => {
  const w = v.filter(x => x != null); if (!w.length) return null; const M = w.map(x => /^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})(?:[T ].*)?$/.exec(x) || /^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4}|\d{2})(?:[T ].*)?$/.exec(x)); if (M.some(m => !m)) return null;
  const iso = M[0][1].length === 4; if (M.some(m => (m[1].length === 4) !== iso)) return null; const a = iso ? 0 : Math.max(...M.map(m => +m[1])), b = iso ? 0 : Math.max(...M.map(m => +m[2])), us = b > 12;
  const f = m => { const [y, mo, d] = iso ? [m[1], m[2], m[3]] : us ? [m[3], m[1], m[2]] : [m[3], m[2], m[1]]; return +mo < 1 || +mo > 12 || +d < 1 || +d > 31 ? null : `${y.length === 2 ? '20' + y : y}-${String(+mo).padStart(2, '0')}`; }; const out = M.map(f); if (out.includes(null)) return null; let i = 0;
  return { v: v.map(x => x == null ? null : out[i++]), how: iso ? '' : us ? ', read as month/day' : a > 12 ? ', read as day/month' : ', read as day/month (the file does not settle it)' };
};
/* CSV text to rows and columns. Handles quotes, comma/semicolon/tab, and 1.234,5 as well as 1,234.5. */
const parseCSV = txt => {
  txt = txt.replace(/^\uFEFF/, ''); const head = txt.split(/\r?\n/, 1)[0], sep = [',', ';', '\t'].map(c => [head.split(c).length, c]).sort((a, b) => b[0] - a[0])[0][1], L = []; let r = [], f = '', q = false;
  for (let i = 0; i < txt.length; i++) { const c = txt[i]; if (q) { if (c !== '"') f += c; else if (txt[i + 1] === '"') { f += c; i++; } else q = false; } else if (c === '"' && !f) q = true; else if (c === sep) { r.push(f); f = ''; } else if (c === '\n') { r.push(f); L.push(r); r = []; f = ''; } else if (c !== '\r') f += c; }
  if (q) throw Error('A quote mark is never closed'); if (f || r.length) { r.push(f); L.push(r); }
  const D = L.filter(x => x.some(v => v.trim())), h = D.shift() || []; if (h.length < 2 || !D.length) throw Error('Needs a header row, two columns and one row of data'); if (h.length > 40) throw Error('Up to 40 columns'); if (D.length > 5000) throw Error('Up to 5,000 rows'); const wide = D.findIndex(x => x.length > h.length); if (wide >= 0) throw Error(`Data row ${wide + 1} has more cells than the header`);
  const names = []; h.forEach((x, i) => { const b = x.trim().replace(/\W+/g, '_').replace(/^_+|_+$/g, '').replace(/^(\d)/, 'c$1') || 'column_' + (i + 1); let k = b, j = 2; while (names.includes(k)) k = b + '_' + j++; names.push(k); });
  const cols = names.map((c, i) => { const v = D.map(x => (x[i] || '').trim()), w = v.filter(Boolean), dot = w.some(x => x.includes(',')) ? /^-?(\d+|\d{1,3}(\.\d{3})+),\d+$|^-?\d{1,3}(\.\d{3})+$|^-?\d+$/ : null, us = sep === ';' ? /^-?\d+(\.\d+)?$/ : /^-?(\d+|\d{1,3}(,\d{3})+)(\.\d+)?$/, zero = w.some(x => /^-?0\d/.test(x)), num = !w.length || zero ? null : w.every(x => us.test(x)) ? x => +x.replace(/,/g, '') : dot && w.every(x => dot.test(x)) ? x => +x.replace(/\./g, '').replace(',', '.') : null; return { c, t: num ? 'number' : 'text', d: h[i].trim() || 'No heading', v: v.map(x => x === '' ? null : num ? num(x) : x) }; });
  [...cols].forEach(c => { const m = c.t === 'text' && months(c.v); if (!m) return; let k = c.c + '_month', j = 2; while (cols.some(x => x.c === k)) k = c.c + '_month_' + j++; cols.splice(cols.indexOf(c) + 1, 0, { c: k, t: 'text', d: `Month of ${c.d}${m.how}`, v: m.v }); }); // ready for Group and Forecast
  return { rows: D.map((_, j) => Object.fromEntries(cols.map(c => [c.c, c.v[j]]))), cols: cols.map(({ c, t, d }) => ({ c, t, d })) };
};
