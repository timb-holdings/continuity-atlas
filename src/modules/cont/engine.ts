// The Continuity Atlas engine. The register logic is the original's (model.ts): this file
// wraps it in the shape the shared shell and kit expect (A.DB, A.BASE, A.st, normalise,
// diffLines, isDirty, bust, kindOf), adds the register's settings block, and keeps the
// original's own commit rule: every save refreshes the reusable choices and marks the
// register as no longer the example.
/* eslint-disable @typescript-eslint/no-explicit-any */
import { type Analysis, analyse, blankRecord, dependenciesOf, dimensions, exportCsv, fieldLabels, fieldsByKind, hours, horizons, kinds, labels, nextId, numeric, prefixes, sequence, singular, validateRegister,
  type AtlasRecord, type Kind } from './model';

type Any = any;
export type ContAtlas = Record<string, Any>;

export const DEFAULT_META = { title: 'Continuity Atlas', org: '', preparedBy: '', updated: '', revision: 1, note: '' };
export const KIND_NAME: Record<string, [string, string]> = Object.fromEntries(kinds.map(k => [k, [singular[k], labels[k].toLowerCase()]]));
export const FIELDS: Record<string, string[]> = { ...fieldsByKind };
export const CHOICE_DEFAULTS: Record<string, string[]> = { tier: ['Tier 1', 'Tier 2', 'Tier 3', 'Tier 4'], type: ['Walkthrough', 'Tabletop', 'Simulation', 'Full'], result: ['Passed', 'Partial', 'Failed'], owner: [], backup: [], version: [] };
export const ANALYSES: [string, string, string][] = [
  ['conflicts', 'RTO chain conflicts', 'Direct and indirect dependencies · vendor recovery includes contracted SLA'],
  ['tested', 'Declared vs tested', 'Best passed exercise against declared RTO · missing tests remain visible'],
  ['plans', 'Plan assurance', 'Independent checks for exercise evidence and review currency'],
  ['people', 'Key-person risk', 'No named backup · dependencies of critical processes only'],
  ['concentration', 'Concentration', 'Shared sites and vendors · critical process dependencies'],
  ['sequence', 'Recovery sequence', 'Restore dependencies first · parallel branches are scheduled together'],
  ['impact', 'Impact escalation', 'Five impact dimensions · 1 hour through 1 week · MTPD marker'],
  ['tiers', 'Tier & coverage', 'Criticality tiers · plan and exercise coverage']];
const MON = ['Jan.', 'Feb.', 'March', 'April', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];
const strFields = ['name', 'owner', 'description', 'externalRefs', 'tier', 'mbco', 'backup', 'strategy', 'version', 'reviewed', 'date', 'type', 'result', 'findings'];

export function createContAtlas(register: unknown, today?: string): ContAtlas {
  const A: ContAtlas = {};
  const NOW = today ? new Date(today + 'T12:00:00Z') : new Date();
  const clone = <T,>(o: T): T => JSON.parse(JSON.stringify(o));
  const uniq = <T,>(l: T[]): T[] => Array.from(new Set(l));
  const plural = (n: number, w: string, p?: string) => n + ' ' + (n === 1 ? w : (p || w + 's'));
  const esc = (s: Any) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as Record<string, string>)[c]);
  const pad = (n: number) => String(n).padStart(2, '0');
  const isoToday = () => NOW.getUTCFullYear() + '-' + pad(NOW.getUTCMonth() + 1) + '-' + pad(NOW.getUTCDate());
  const parseD = (s: Any) => { if (!s) return null; const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  const fmtDate = (d: Date | null) => d ? MON[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear() : 'Not recorded';
  const fmtD = (s: Any) => fmtDate(parseD(s));
  const trunc = (s: Any, n: number) => { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, Math.max(1, n - 1)) + '…' : s; };
  Object.assign(A, { clone, uniq, plural, esc, parseD, fmtDate, fmtD, isoToday, trunc, NOW, TODAY: NOW, KIND_NAME, FIELDS, CHOICE_DEFAULTS, ANALYSES, kinds, labels, singular, prefixes, fieldsByKind, fieldLabels,
    dimensions, horizons, numeric, hours, APP_NAME: 'Continuity Atlas' });

  A.st = { view: 'map', sel: null, q: '', kind: 'process', tier: '', critical: false, flag: false, plate: 'paper', draft: null, msg: null, sort: {}, focus: '', gz: null, aq: '',
    inc: { incident: '', elapsed: 0, affected: [], consent: false, filter: '', state: 'idle', answer: '', error: '', snapshot: null, submitted: '', seq: 0 } };

  /* register */
  A.normalise = (o: Any) => {
    o = o && typeof o === 'object' ? o : {};
    o.meta = Object.assign(clone(DEFAULT_META), o.meta && typeof o.meta === 'object' ? o.meta : {});
    o.schemaVersion = 1;
    if (!Array.isArray(o.records)) o.records = [];
    o.records = o.records.filter((r: Any) => r && typeof r === 'object' && kinds.includes(r.kind)).map((r: Any) => {
      const m: Any = { ...blankRecord(r.kind, String(r.id || '')), ...r };
      numeric.forEach(f => { const n = Number(m[f]); m[f] = Number.isFinite(n) && n >= 0 ? n : 0; });
      strFields.forEach(f => { if (typeof m[f] !== 'string') m[f] = m[f] == null ? '' : String(m[f]); });
      ['dependencies', 'scope'].forEach(f => { if (!Array.isArray(m[f])) m[f] = []; });
      m.critical = !!m.critical;
      const imp: Any = m.impacts && typeof m.impacts === 'object' ? m.impacts : {};
      m.impacts = Object.assign({}, imp, Object.fromEntries(dimensions.map(d => [d, Array.isArray(imp[d]) && imp[d].length === 5 ? imp[d].map((x: Any) => Math.max(0, Math.min(5, Number(x) || 0))) : [0, 0, 0, 0, 0]])));
      return m;
    });
    if (!o.vocabulary || typeof o.vocabulary !== 'object' || Array.isArray(o.vocabulary)) o.vocabulary = {};
    if (typeof o.updatedAt !== 'string') o.updatedAt = '';
    o.reviewDays = typeof o.reviewDays === 'number' && o.reviewDays > 0 ? o.reviewDays : 365;
    o.sample = o.sample === true;
    if (!Array.isArray(o.acceptances)) o.acceptances = [];
    return o;
  };
  A.DB = A.normalise(clone(register));
  A.BASE = A.normalise(clone(register));
  const sig = (o: Any) => JSON.stringify(Object.assign({}, o, { history: [], updatedAt: '' }));
  A.isDirty = () => sig(A.BASE) !== sig(A.DB);

  let C: Any = null;
  A.bust = () => { C = null; };
  const cache = () => {
    if (C) return C;
    const ix: Record<string, AtlasRecord> = {};
    A.DB.records.forEach((r: AtlasRecord) => { ix[r.id] = r; });
    C = { ix, an: analyse(A.DB, NOW), seq: null, dependents: null };
    return C;
  };
  A.kindOf = (id: string) => { const r = cache().ix[id]; return r ? r.kind : null; };
  A.obj = (id: string) => cache().ix[id] || null;
  A.anyObj = A.obj;
  A.item = A.obj;
  A.label = (id: string) => { const r = cache().ix[id]; return r ? r.name : id; };
  A.nameOf = A.label;
  A.recs = (kind?: string): AtlasRecord[] => kind ? A.DB.records.filter((r: AtlasRecord) => r.kind === kind) : A.DB.records;
  const an = (): Analysis => cache().an;
  A.an = an;
  A.seq = () => { const c = cache(); return c.seq || (c.seq = sequence(A.DB.records)); };
  A.deps = (r: AtlasRecord, transitive = true) => dependenciesOf(r, A.DB.records, transitive);
  /** what depends on a record, directly */
  A.dependents = (id: string) => A.DB.records.filter((r: AtlasRecord) => r.dependencies.includes(id) || r.scope.includes(id));
  A.plansFor = (id: string) => A.recs('plan').filter((p: AtlasRecord) => p.scope.includes(id));
  A.exercisesFor = (id: string) => A.recs('exercise').filter((e: AtlasRecord) => e.scope.includes(id));
  A.choices = (field: string) => uniq([...(CHOICE_DEFAULTS[field] ?? []), ...(A.DB.vocabulary[field] ?? []), ...A.DB.records.map((r: Any) => String(r[field] ?? '')).filter(Boolean)]);
  A.hasPlan = (id: string) => A.DB.records.some((p: AtlasRecord) => p.kind === 'plan' && p.scope.includes(id));
  /** the counts in the title block and the overview */
  A.kpiData = () => {
    const a = an(), P = a.processes.length;
    const review = a.plans.filter(p => p.stale || p.unreviewed || p.untested);
    return { a, P, conflictProcesses: new Set(a.conflicts.map(c => c.process.id)).size, review, testedPct: P ? Math.round(a.tested / P * 100) : 0, planPct: P ? Math.round(a.covered / P * 100) : 0,
      exceeded: a.gaps.filter(g => g.gap !== null && g.gap > 0).length };
  };
  /** the register sheet's rows: the kind picked, the search, the tier and critical filters */
  A.visible = (kind: string) => {
    const st = A.st, q = String(st.q || '').toLowerCase();
    return A.recs(kind).filter((r: AtlasRecord) => `${r.name} ${r.id} ${r.owner} ${r.externalRefs}`.toLowerCase().includes(q)
      && (kind !== 'process' || ((!st.critical || r.critical) && (!st.tier || r.tier.toLowerCase().includes(String(st.tier).toLowerCase())))));
  };
  A.filtersOn = () => !!(A.st.q || A.st.tier || A.st.critical);

  /* editing: the original's commit, which refreshes the reusable choices */
  A.commit = () => {
    const vocabulary = { ...A.DB.vocabulary };
    for (const field of ['owner', 'tier', 'type', 'result', 'backup', 'version']) vocabulary[field] = uniq([...(vocabulary[field] ?? []), ...A.DB.records.map((r: Any) => String(r[field] ?? '')).filter(Boolean)]);
    A.DB.vocabulary = vocabulary; A.DB.updatedAt = new Date().toISOString(); A.DB.sample = false; A.bust();
  };
  A.newRecord = (kind: Kind) => blankRecord(kind, nextId(kind, A.DB.records));
  /** the record form's checks, then save; returns an error or null */
  A.saveRecord = (rec: AtlasRecord) => {
    if (!rec.name.trim()) return 'A name is required.';
    if (numeric.some(f => { const v = (rec as Any)[f]; return typeof v !== 'number' || !Number.isFinite(v) || v < 0; })) return 'Recovery values must be non-negative numbers.';
    if (!rec.id.startsWith(prefixes[rec.kind])) return 'The record ID must start ' + prefixes[rec.kind];
    const r = { ...rec, name: rec.name.trim() };
    const i = A.DB.records.findIndex((x: AtlasRecord) => x.id === r.id);
    if (i >= 0) A.DB.records[i] = r; else A.DB.records.push(r);
    A.commit(); return null;
  };
  A.remove = (id: string) => {
    A.DB.records = A.DB.records.filter((r: AtlasRecord) => r.id !== id).map((r: AtlasRecord) => ({ ...r, dependencies: r.dependencies.filter(x => x !== id), scope: r.scope.filter(x => x !== id) }));
    if (A.st.sel === id) A.st.sel = null;
    A.commit();
  };
  A.setReviewDays = (n: number) => { if (Number.isFinite(n) && n > 0) { A.DB.reviewDays = n; A.commit(); } };

  /* validation, for the Data sheet: the original's own reader */
  A.validate = (o: Any) => {
    if (!o || typeof o !== 'object') return ['Top level must be an object.'];
    try { const c = Object.assign({}, o); delete c.meta; delete c.acceptances; delete c.history; if (c.schemaVersion == null) c.schemaVersion = 1; if (c.vocabulary == null) c.vocabulary = {}; validateRegister(c); return []; }
    catch (e) { return [(e as Error).message]; }
  };

  /* change list, for the save bar and revisions */
  const short = (v: Any) => { let s = typeof v === 'string' ? v : JSON.stringify(v); if (s === undefined) s = '(none)'; return s.length > 60 ? s.slice(0, 59) + '…' : s; };
  A.diffLines = (a: Any, b: Any) => {
    const out: Any[] = [];
    const X: Record<string, Any> = {}, Y: Record<string, Any> = {};
    (a.records || []).forEach((x: Any) => { X[x.id] = x; }); (b.records || []).forEach((x: Any) => { Y[x.id] = x; });
    Object.keys(Y).forEach(id => {
      const y = Y[id], x = X[id];
      if (!x) { out.push({ t: 'add', text: (singular as Any)[y.kind] + ' ' + id + ' added: ' + y.name }); return; }
      uniq(Object.keys(x).concat(Object.keys(y))).forEach(f => { if (JSON.stringify(x[f]) !== JSON.stringify(y[f])) out.push({ t: 'chg', text: id + ' ' + (fieldLabels[f] || f) + ': ' + short(x[f] ?? '(none)') + ' → ' + short(y[f] ?? '(none)') }); });
    });
    Object.keys(X).forEach(id => { if (!Y[id]) out.push({ t: 'del', text: (singular as Any)[X[id].kind] + ' ' + id + ' removed: ' + X[id].name }); });
    if (a.reviewDays !== b.reviewDays) out.push({ t: 'chg', text: 'Plan review threshold: ' + a.reviewDays + ' → ' + b.reviewDays + ' days' });
    if (JSON.stringify(a.vocabulary || {}) !== JSON.stringify(b.vocabulary || {}) && !out.length) out.push({ t: 'chg', text: 'Reusable choices changed' });
    if (!!a.sample !== !!b.sample) out.push({ t: 'chg', text: b.sample ? 'Example register loaded' : 'Now a single-client register' });
    const ma = a.meta || {}, mb = b.meta || {};
    uniq(Object.keys(ma).concat(Object.keys(mb))).forEach(k => { if (k === 'revision' || k === 'updated') return; if (JSON.stringify(ma[k]) !== JSON.stringify(mb[k])) out.push({ t: 'chg', text: 'Settings ' + k + ': ' + short(ma[k]) + ' → ' + short(mb[k]) }); });
    return out;
  };
  A.fileStem = () => (String(A.DB.meta.org || 'continuity').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'continuity') + '-continuity-atlas-rev' + A.DB.meta.revision + (A.isDirty() ? '-draft' : '') + '-' + isoToday();
  A.kindCSV = (kind: Kind) => exportCsv(A.DB.records, kind);
  /** the register as the web atlas reads it: no settings block */
  A.webRegister = () => { const o = clone(A.DB); delete o.meta; delete o.acceptances; delete o.history; return o; };
  A.hoursText = hours;
  return A;
}
