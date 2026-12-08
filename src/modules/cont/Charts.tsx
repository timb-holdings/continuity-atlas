// The Continuity Atlas's drawings: the original's impact curve, focused dependency graph,
// recovery timeline and tier chart, and Fig. 1.1, the string diagram of every process and
// everything it depends on, which the atlas opens on.
import { FitText } from '../kit/FitText';
import { Fragment, useEffect } from 'react';
import { MapFind } from '../kit/MapFind';
import { Btn, Page, Progress, SHEET_NO, useAA, type Any } from './ui';

/* ---------- the impact curve: five dimensions over five horizons, MTPD marked ---------- */
export function ImpactCurve({ p, compact = false }: { p: Any; compact?: boolean }) {
  const { A } = useAA();
  const width = 680, height = compact ? 180 : 260, left = 36, right = 22, top = 25, bottom = 30;
  const x = (h: number) => left + (Math.log2(h + 1) / Math.log2(169)) * (width - left - right);
  const y = (v: number) => height - bottom - v / 5 * (height - top - bottom);
  return <div className="curve"><svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Impact escalation for ${p.name}; MTPD ${A.hoursText(p.mtpd)}`}>
    {[0, 1, 2, 3, 4, 5].map(v => <g key={v}><line className="cgrid" x1={left} x2={width - right} y1={y(v)} y2={y(v)} /><text className="clab" x={left - 14} y={y(v) + 3}>{v}</text></g>)}
    {A.horizons.map((h: number) => <text key={h} className="clab" textAnchor="middle" x={x(h)} y={height - 8}>{h === 168 ? '1 week' : A.hoursText(h)}</text>)}
    {p.mtpd <= 168 ? <g><line className="mtpd" x1={x(p.mtpd)} x2={x(p.mtpd)} y1={top - 5} y2={height - bottom} /><text className="mtpdl" x={Math.min(x(p.mtpd) + 6, width - 100)} y={15}>MTPD · {A.hoursText(p.mtpd)}</text></g> : null}
    {p.rto <= 168 ? <g><line className="rtol" x1={x(p.rto)} x2={x(p.rto)} y1={top - 5} y2={height - bottom} /><text className="rtot" x={Math.min(x(p.rto) + 6, width - 100)} y={top + 6}>RTO · {A.hoursText(p.rto)}</text></g> : null}
    {A.dimensions.map((d: string, i: number) => <g key={d} className={'iser s' + i}><polyline points={A.horizons.map((h: number, j: number) => `${x(h)},${y(p.impacts[d]?.[j] ?? 0)}`).join(' ')} fill="none" strokeWidth={1.7} />
      {A.horizons.map((h: number, j: number) => <circle key={h} cx={x(h)} cy={y(p.impacts[d]?.[j] ?? 0)} r={3}><title>{`${d}: ${p.impacts[d]?.[j] ?? 0} at ${A.hoursText(h)}`}</title></circle>)}</g>)}
  </svg><div className="clegend">{A.dimensions.map((d: string, i: number) => <span key={d}><i className={'ll s' + i} />{d}</span>)}</div>
    {p.mtpd > 168 ? <p className="mono-muted">MTPD {A.hoursText(p.mtpd)} is beyond the assessed 1-week horizon.</p> : null}</div>;
}

/* ---------- the original's focused graph: one process, its direct and indirect dependencies ---------- */
export function FocusGraph({ focus, compact = false }: { focus: Any; compact?: boolean }) {
  const { A, st, select, print } = useAA();
  if (!focus) return <p className="mono-muted">No processes in the register.</p>;
  const zoom = compact || print ? 1 : zoomOf(A);
  const deps = A.deps(focus), direct = deps.filter((d: Any) => focus.dependencies.includes(d.id)), indirect = deps.filter((d: Any) => !focus.dependencies.includes(d.id));
  const width = Math.max(760, Math.max(direct.length, indirect.length) * 155), height = compact ? 240 : 410;
  const nodes = [focus, ...direct, ...indirect], pos = new Map<string, { x: number; y: number }>();
  pos.set(focus.id, { x: width / 2, y: 38 });
  direct.forEach((r: Any, i: number) => pos.set(r.id, { x: (i + 0.5) * width / Math.max(direct.length, 1), y: compact ? 110 : 150 }));
  indirect.forEach((r: Any, i: number) => pos.set(r.id, { x: (i + 0.5) * width / Math.max(indirect.length, 1), y: compact ? 193 : 300 }));
  const mk = 'arrow-' + (compact ? 'sm' : 'lg');
  return <div className={'fgraph' + (compact ? ' compact' : '')}>
    <svg viewBox={`${(width - width / zoom) / 2} ${(height - height / zoom) / 2} ${width / zoom} ${height / zoom}`} role="img" aria-label={`Dependencies of ${focus.name}`} style={{ width: '100%', height: 'auto' }}>
      <defs><marker id={mk} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path className="arrowh" d="M0 0L8 4L0 8Z" /></marker></defs>
      {nodes.flatMap((r: Any) => r.dependencies.map((id: string) => { const a = pos.get(r.id), b = pos.get(id); if (!a || !b) return null;
        return <path key={r.id + '-' + id} className="gedge" d={`M${a.x} ${a.y + 20} C${a.x} ${(a.y + b.y) / 2} ${b.x} ${(a.y + b.y) / 2} ${b.x} ${b.y - 20}`} markerEnd={`url(#${mk})`} />; }))}
      {nodes.map((r: Any) => { const p = pos.get(r.id)!; const w = r.id === focus.id ? 180 : 144;
        return <g key={r.id} transform={`translate(${p.x},${p.y})`} className={'gnode k-' + r.kind + (st.sel === r.id ? ' sel' : '')} data-sel={r.id} onClick={print ? undefined : e => { e.stopPropagation(); select(r.id); }} style={print ? undefined : { cursor: 'pointer' }}>
          <rect x={-w / 2} y={-20} width={w} height={40} rx={3} /><text className="gid" textAnchor="middle" y={-4}>{r.id} {r.kind !== 'process' ? '· ' + A.hoursText(r.kind === 'vendor' ? Math.max(r.recovery, r.sla) : r.recovery) : ''}</text>
          <FitText className="gname" textAnchor="middle" y={10} w={w - 12} text={r.name} /><title>{`${r.name} · ${r.owner}`}</title></g>; })}
    </svg>
    <div className="glegend"><span><i className="dot p" />Process</span><span><i className="dot a" />Application / data</span><span><i className="dot d" />Supporting dependency</span></div></div>;
}

/* ---------- Fig. 1.1: every process and what it depends on, left to right ---------- */
const MAPK: Record<string, string> = { application: 'APPLICATION', data: 'DATA', vendor: 'VENDOR', site: 'SITE', network: 'NETWORK', role: 'KEY PERSON' };
const P = 36, NW = 196, NH = 42, GAP = 92, ROW = 54, TOP = 70;
const ORDER: Record<string, number> = { process: 0, application: 1, data: 2, role: 3, vendor: 4, network: 5, site: 6 };
export function mapLayout(A: Any) {
  const recs = A.DB.records.filter((r: Any) => r.kind !== 'plan' && r.kind !== 'exercise');
  const byId: Record<string, Any> = {}; recs.forEach((r: Any) => { byId[r.id] = r; });
  // a column per depth from the processes: whatever something depends on sits to its right
  const depth: Record<string, number> = {};
  recs.filter((r: Any) => r.kind === 'process').forEach((r: Any) => { depth[r.id] = 0; });
  for (let pass = 0; pass < recs.length + 1; pass++) {
    let changed = false;
    recs.forEach((r: Any) => { if (depth[r.id] == null) return; r.dependencies.forEach((d: string) => { if (byId[d] && byId[d].kind !== 'process' && (depth[d] == null || depth[d] < depth[r.id] + 1) && depth[r.id] + 1 <= recs.length) { depth[d] = depth[r.id] + 1; changed = true; } }); });
    if (!changed) break;
  }
  recs.forEach((r: Any) => { if (depth[r.id] == null) depth[r.id] = r.kind === 'process' ? 0 : 1; });
  const ncol = Math.max(1, ...Object.values(depth).map(v => v + 1));
  const cols: Any[][] = Array.from({ length: ncol }, () => []);
  recs.forEach((r: Any) => cols[depth[r.id]].push(r));
  const at: Record<string, { x: number; y: number }> = {};
  const crit = (r: Any) => (r.critical ? 0 : 1) * 10 + (parseInt(String(r.tier).replace(/\D/g, ''), 10) || 9);
  cols.forEach((list, c) => {
    if (c === 0) list.sort((a, b) => crit(a) - crit(b) || (a.id < b.id ? -1 : 1));
    else { // under the records that depend on them, to keep the lines short
      const bary = (r: Any) => { const ys = recs.filter((s: Any) => s.dependencies.includes(r.id) && at[s.id]).map((s: Any) => at[s.id].y); return ys.length ? ys.reduce((a: number, b: number) => a + b, 0) / ys.length : 1e6; };
      list.sort((a, b) => (ORDER[a.kind] - ORDER[b.kind]) * 1e7 + bary(a) - bary(b) || (a.id < b.id ? -1 : 1));
    }
    list.forEach((r, i) => { at[r.id] = { x: P + c * (NW + GAP), y: TOP + i * ROW }; });
  });
  const rows = Math.max(1, ...cols.map(l => l.length));
  return { recs, cols, at, W: P * 2 + ncol * NW + (ncol - 1) * GAP, H: TOP + rows * ROW + 64 };
}

/** the zoom that fits the map to the sheet; the map opens fitted */
/** the zoom a map opens at, and Fit returns to: 100%, so its text stays at the 10px standard; a
 *  map wider than the sheet scrolls rather than shrinks (you can still zoom out by hand) */
export function fitZoom(_A?: Any) { return 1; }
export const zoomOf = (A: Any) => A.st.gz == null ? (A.st.focus ? 1 : fitZoom(A)) : A.st.gz;

export function StringMap() {
  const { A, st, select, print } = useAA();
  const L = mapLayout(A), an = A.an();
  if (!L.recs.length) return <p className="mono-muted">No records yet. Add a business process with + Add, or load the example register from Settings.</p>;
  const z = print ? 1 : zoomOf(A);
  const conflictPair = new Set(an.conflicts.map((c: Any) => c.process.id + '>' + c.dependency.id));
  const shortfall = new Set(an.conflicts.map((c: Any) => c.dependency.id));
  // a pick lights the chain: everything it needs, and everything that needs it
  const lit = new Set<string>();
  if (st.sel && A.obj(st.sel) && L.at[st.sel]) {
    lit.add(st.sel); A.deps(A.obj(st.sel)).forEach((d: Any) => lit.add(d.id));
    const up = (id: string) => L.recs.forEach((r: Any) => { if (r.dependencies.includes(id) && !lit.has(r.id)) { lit.add(r.id); up(r.id); } }); up(st.sel);
  }
  const kp = new Set(an.keyPeople.map((k: Any) => k.role.id));
  const edges: Any[] = [];
  L.recs.forEach((r: Any) => r.dependencies.forEach((d: string, k: number) => { if (L.at[d]) edges.push({ a: r, b: A.obj(d), k }); }));
  const heads = L.cols.map((l: Any[], c: number) => ({ c, label: c === 0 ? 'BUSINESS PROCESSES' : c === 1 ? 'FIRST-LINE DEPENDENCIES' : 'DEPENDENCIES, ' + c + ' STEPS DOWN', n: l.length }));
  return (
    <svg xmlns="http://www.w3.org/2000/svg" id="ctmap" className={'cmap' + (lit.size ? ' focus' : '')} viewBox={`0 0 ${L.W} ${L.H}`} width={L.W * z} height={L.H * z} style={print ? { maxWidth: '100%', height: 'auto' } : undefined}
      onClick={() => { if (!print && st.sel) select(null); }}>
      <rect className="bg" x={0} y={0} width={L.W} height={L.H} />
      <FitText className="figcap" x={P} y={22} w={L.W - 2 * P} text={'FIG. 1.1 · DEPENDENCY MAP · ' + String(A.DB.meta.org || '').toUpperCase() + ' · ' + A.plural(an.processes.length, 'PROCESS', 'PROCESSES') + ' · REV. ' + A.DB.meta.revision} />
      <FitText className="figcap t" x={P} y={38} w={L.W - 2 * P} text="Each line runs from what depends to what it depends on; red where the dependency cannot recover inside the process RTO" />
      {heads.map((h: Any) => <Fragment key={h.c}><text className="ghd" x={P + h.c * (NW + GAP)} y={TOP - 16}>{h.label} · {h.n}</text><line className="colrule" x1={P + h.c * (NW + GAP)} y1={TOP - 10} x2={P + h.c * (NW + GAP) + NW} y2={TOP - 10} /></Fragment>)}
      {edges.map((e: Any, i: number) => { const a = L.at[e.a.id], b = L.at[e.b.id]; const sx = a.x + NW, sy = a.y + NH / 2, tx = b.x, ty = b.y + NH / 2;
        const back = tx <= sx, mx = back ? sx + 16 + (e.k % 4) * 4 : tx - GAP / 2 + (e.k % 5) * 4 - 8;
        const d = back ? `M${sx} ${sy}H${mx}V${b.y - 6}H${tx + NW / 2}V${b.y}` : `M${sx} ${sy}C${mx} ${sy} ${mx} ${ty} ${tx} ${ty}`;
        const bad = conflictPair.has(e.a.id + '>' + e.b.id), on = lit.has(e.a.id) && lit.has(e.b.id);
        return <path key={i} className={'medge' + (bad ? ' bad' : '') + (on ? ' on' : '')} d={d} />; })}
      {L.recs.map((r: Any) => { const p = L.at[r.id]; const achievable = r.kind === 'vendor' ? Math.max(r.recovery, r.sla) : r.recovery;
        const flag = r.kind === 'process' ? (!A.hasPlan(r.id) ? 'NO PLAN' : '') : kp.has(r.id) ? 'NO BACKUP' : shortfall.has(r.id) ? 'TOO SLOW' : '';
        return <g key={r.id} className={'mnode k-' + r.kind + (r.critical ? ' crit' : '') + (st.sel === r.id ? ' sel' : '') + (lit.has(r.id) ? ' lit' : '')} data-sel={r.id}
          onClick={print ? undefined : e => { e.stopPropagation(); select(r.id); }} style={print ? undefined : { cursor: 'pointer' }}
          data-tip={A.esc('<b>' + A.esc(r.id + ' ' + r.name) + '</b><br>' + A.esc(A.singular[r.kind]) + (r.owner ? ' · ' + A.esc(r.owner) : '') + '<br>' + (r.kind === 'process' ? 'RTO ' + A.hoursText(r.rto) + ', MTPD ' + A.hoursText(r.mtpd) + ', ' + A.esc(r.tier) : 'Recovers in ' + A.hoursText(achievable) + (r.kind === 'vendor' ? ' (SLA ' + A.hoursText(r.sla) + ')' : '')))}>
          <rect className="nb" x={p.x} y={p.y} width={NW} height={NH} />
          {r.kind === 'process' && r.critical ? <rect className="cbar" x={p.x} y={p.y} width={4} height={NH} /> : null}
          <FitText className="nid" x={p.x + 10} y={p.y + 15} w={NW - 18 - 62} text={r.id + ' · ' + (r.kind === 'process' ? String(r.tier || '').toUpperCase() : MAPK[r.kind])} />
          <FitText className="nname" x={p.x + 10} y={p.y + 31} w={NW - 18 - (flag ? flag.length * 6.6 + 8 : 0)} text={r.name} />
          <text className="nh" x={p.x + NW - 8} y={p.y + 15} textAnchor="end">{r.kind === 'process' ? 'RTO ' + A.hoursText(r.rto) : A.hoursText(achievable)}</text>
          {flag ? <text className="nflag" x={p.x + NW - 8} y={p.y + 31} textAnchor="end">{flag}</text> : null}
        </g>; })}
      <g className="mlegend" transform={`translate(${P} ${L.H - 34})`}>
        <rect className="cbar" x={0} y={0} width={4} height={12} /><text x={10} y={10}>critical process</text>
        <path className="medge" d="M120 6h28" /><text x={156} y={10}>depends on</text>
        <path className="medge bad" d="M240 6h28" /><text x={276} y={10}>recovery slower than the process RTO</text>
        <text className="nflag" x={520} y={10}>NO PLAN</text><text x={572} y={10}>no recovery plan covers it</text>
        <text className="nflag" x={760} y={10}>NO BACKUP</text><text x={822} y={10}>a key person with no named backup</text>
        <text className="nflag" x={1040} y={10}>TOO SLOW</text><text x={1096} y={10}>cannot meet a process RTO</text>
      </g>
    </svg>);
}

export function MapSheet() {
  const { A, st, redraw, openForm, print } = useAA();
  const procs = A.recs('process'), focus = st.focus ? A.obj(st.focus) : null;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the focus changes; A and redraw are the same throughout
  useEffect(() => { if (st.focus && !A.obj(st.focus)) { st.focus = ''; redraw(); } }, [st.focus]);
  // the first draw has no sheet to measure; fit again once it has
  // eslint-disable-next-line react-hooks/exhaustive-deps -- fits once, when the sheet first has a size
  useEffect(() => { if (st.gz == null) redraw(); }, []);
  const zoom = (f: number | null) => { st.gz = f == null ? null : Math.max(0.4, Math.min(1.7, Math.round(zoomOf(A) * f * 100) / 100)); redraw(); };
  return (
    <Page n={SHEET_NO.map} title="Dependency map" wide lede={focus ? <>{focus.name}: {A.plural(focus.dependencies.length, 'direct dependency', 'direct dependencies')} and {A.deps(focus).length - focus.dependencies.length} further down the chain. {focus.owner || 'Unassigned'}.</>
      : <>Every business process and everything it depends on, directly and further down the chain: applications, data, key people, vendors, network links and sites. A red line is a dependency that cannot recover inside the process RTO (with a vendor, the slower of its recovery and its contracted SLA). Pick a record to light up its chain and open its file.</>}>
      {print ? null : <div className="mapbar bar">
        <label className="fl inl"><span>View</span><select id="cmview" value={st.focus || ''} onChange={e => { st.focus = e.target.value; st.gz = null; redraw(); }}><option value="">Every process</option>{procs.map((p: Any) => <option key={p.id} value={p.id}>{p.id} · {p.name}</option>)}</select></label>
        <MapFind records={A.DB.records.filter((r: Any) => r.kind !== 'plan' && r.kind !== 'exercise')} /><span className="tabsp" /><Btn cls="sm" tip="Zoom out" onClick={() => zoom(1 / 1.15)}>−</Btn><span className="mono-muted" id="cmzoom">{Math.round(zoomOf(A) * 100)}%</span><Btn cls="sm" tip="Zoom in" onClick={() => zoom(1.15)}>+</Btn><Btn cls="sm" tip="Back to 100%, where text is at its standard size" onClick={() => zoom(null)}>100%</Btn>
        <Btn cls="sm pri" onClick={() => openForm('process', null)}>+ Process</Btn></div>}
      <div className="fig"><div className="ndwrap">{focus ? <FocusGraph focus={focus} /> : <StringMap />}</div></div>
    </Page>);
}

/* ---------- the dependency-ordered recovery timeline ---------- */
export function RecoveryTimeline() {
  const { A, select, print } = useAA();
  const { rows, cycles } = A.seq(); const max = Math.max(1, ...rows.map((r: Any) => r.end));
  return <>
    <p className="notice">Dependency-ordered restoration · supporting assets run in parallel · process milestones follow dependency recovery</p>
    {cycles.length ? <p className="warn-strip">Circular dependencies: {cycles.join(', ')}. Resolve these before relying on this sequence.</p> : null}
    <div className="tline">
      <div className="tlhead"><span>RESTORE ORDER</span><div>{[0, 0.25, 0.5, 0.75, 1].map(f => <span key={f}>{A.hoursText(max * f)}</span>)}</div></div>
      {rows.map(({ record, start, end }: Any, i: number) => <div key={record.id} className="tlrow">
        <button type="button" className="tlname" onClick={print ? undefined : () => select(record.id)}><span className="mono-muted">{String(i + 1).padStart(2, '0')}</span> {record.name}</button>
        <div className="tltrack"><svg viewBox="0 0 600 28" preserveAspectRatio="none" aria-label={`${record.name}: ${A.hoursText(start)} to ${A.hoursText(end)}`}><line className="tlgrid" x1={0} y1={14} x2={600} y2={14} />
          <rect className={record.kind === 'process' ? 'tlmile' : 'tlbar'} x={start / max * 580} y={7} width={Math.max(4, (end - start) / max * 580)} height={14} rx={2} /></svg><span className="tlval">{A.hoursText(end)}</span></div></div>)}
    </div></>;
}

/* ---------- the criticality tiers and coverage ---------- */
export function TierChart() {
  const { A } = useAA();
  const a = A.an(), tiers: string[] = [...new Set<string>(a.processes.map((p: Any) => p.tier))].sort();
  const max = Math.max(1, ...tiers.map(t => a.processes.filter((p: Any) => p.tier === t).length)), P0 = a.processes.length;
  return <div className="tierc">
    <div className="tbars">{tiers.map((tier, i) => { const n = a.processes.filter((p: Any) => p.tier === tier).length;
      return <div className="tcol" key={tier}><b>{n}</b><svg viewBox="0 0 40 100" preserveAspectRatio="none" role="img" aria-label={`${tier}: ${n} processes`}><rect className={'tf' + (i % 4)} x={0} y={100 - n / max * 100} width={40} height={n / max * 100} rx={2} /></svg><span>{tier}</span></div>; })}</div>
    <div className="covrow"><span>Recovery plan coverage</span><span className="mono-muted">{a.covered}/{P0}</span></div><Progress value={P0 ? a.covered / P0 * 100 : 0} />
    <div className="covrow"><span>Exercise coverage</span><span className="mono-muted">{a.tested}/{P0}</span></div><Progress value={P0 ? a.tested / P0 * 100 : 0} />
  </div>;
}
