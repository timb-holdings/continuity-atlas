// The Continuity Atlas's file panel. With nothing picked, what needs attention; otherwise
// the record: its fields, what it depends on and what depends on it, and for a process
// its objectives, impact curve, plans, exercises and the analyses' findings on it.
import type { ReactNode } from 'react';
import { ImpactCurve } from './Charts';
import { Btn, Go, Kv, Lnk, Recs, Tone, useAA, type Any } from './ui';

const Sec = ({ n, title, children }: { n: string; title: string; children: ReactNode }) => <section><h4><i>{n}</i>{title}</h4>{children}</section>;
const muted = (t: ReactNode) => <span className="mono-muted">{t}</span>;

export function Dossier() {
  const { A, st } = useAA();
  const r = st.sel ? A.obj(st.sel) : null;
  return <div className="dz">{r ? <RecordFile r={r} /> : <Overview />}</div>;
}

function Overview() {
  const { A } = useAA();
  const K = A.kpiData(), a = K.a;
  const top = a.conflicts.slice().sort((x: Any, y: Any) => y.gap - x.gap).slice(0, 6);
  return <>
    <div className="hd"><div className="kind"><span>FILE</span></div><h3>Nothing picked</h3></div>
    <p className="mono-muted">Pick a record on any sheet to open its file, or add one with + Add. On the map, a pick lights up everything the record needs and everything that needs it.</p>
    <Sec n="§" title="Largest RTO gaps">{top.length ? <div>{top.map((c: Any) => <div key={c.process.id + c.dependency.id} className="fx"><Lnk id={c.process.id} text={c.process.name} /> <span className="mono-muted">needs</span> <Lnk id={c.dependency.id} text={c.dependency.name} />
      <div className="mono-muted">RTO {A.hoursText(c.process.rto)}, recovery {A.hoursText(c.achievable)}: <span className="bad">+{A.hoursText(c.gap)}</span></div></div>)}<p><Go view="conflicts">Every conflict</Go></p></div> : <p className="good">No RTO chain conflicts.</p>}</Sec>
    <Sec n="§" title="Assurance">
      <Kv rows={[['Plan coverage', K.planPct + '% (' + a.covered + ' of ' + K.P + ')'], ['Exercise coverage', K.testedPct + '% (' + a.tested + ' of ' + K.P + ')'], ['Objectives exceeded in test', String(K.exceeded)],
        ['Plans to review', String(K.review.length)], ['Key-person risks', String(a.keyPeople.length)], ['Review threshold', A.DB.reviewDays + ' days']]} /></Sec>
    <Sec n="§" title="Register"><p className="mono-muted">{A.plural(A.DB.records.length, 'record')} · {A.DB.sample ? 'Example register' : 'Single-client register'}. ISO 22301 and ISO 22317 terminology.</p></Sec>
  </>;
}

function RecordFile({ r }: { r: Any }) {
  const { A, openForm, go, print, spine, openSpine } = useAA();
  const a = A.an(), sp = spine(r.id), fields = A.fieldsByKind[r.kind].filter((f: string) => !['name', 'dependencies', 'scope'].includes(f));
  const val = (f: string) => { const v = r[f]; if (A.numeric.includes(f)) return A.hoursText(v); if (f === 'reviewed' || f === 'date') return v ? A.fmtD(v) : muted('Not recorded'); return v ? String(v) : muted('Not recorded'); };
  const deps = A.deps(r, false), deeper = A.deps(r).filter((d: Any) => !r.dependencies.includes(d.id)), users = A.dependents(r.id);
  const conflicts = a.conflicts.filter((c: Any) => c.process.id === r.id || c.dependency.id === r.id);
  const gap = a.gaps.find((g: Any) => g.process.id === r.id), plan = a.plans.find((p: Any) => p.plan.id === r.id), kp = a.keyPeople.find((k: Any) => k.role.id === r.id), conc = a.concentration.find((c: Any) => c.dependency.id === r.id);
  return <>
    <div className="hd"><div className="kind"><span>{A.singular[r.kind].toUpperCase()} · {r.id}</span><span>
      {print ? null : <>{sp ? <Btn cls="sm" tip="Open the record this maps to in the spine" onClick={() => openSpine(sp)}>Spine</Btn> : null}{' '}<Btn cls="sm" onClick={() => openForm(r.kind, r.id)}>Edit</Btn></>}</span></div>
      <h3>{r.name}</h3><div className="pills">{r.kind === 'process' ? <Tone tone={r.critical ? 'success' : ''} text={r.tier + (r.critical ? ' · critical' : '')} /> : null}
        {r.kind === 'process' ? <Tone tone={A.hasPlan(r.id) ? 'success' : 'warning'} text={A.hasPlan(r.id) ? 'Plan linked' : 'No plan'} /> : null}
        {kp ? <Tone tone="warning" text="No backup" /> : null}{plan ? <>{plan.unreviewed ? <Tone tone="warning" text="Unreviewed" /> : null}{plan.stale ? <Tone tone="warning" text="Stale" /> : null}{plan.untested ? <Tone text="Untested" /> : null}</> : null}
        <span className="pill">Owner: {r.owner || 'Unassigned'}</span></div></div>
    <Sec n="1" title="Record"><Kv rows={fields.map((f: string) => [A.fieldLabels[f], val(f)] as [string, ReactNode]).concat(r.kind === 'process' ? [['Critical', r.critical ? 'Yes' : 'No']] : [])} />
      {r.kind === 'process' && r.rto > r.mtpd ? <p className="warn-strip">RTO exceeds MTPD. The recovery objective is beyond the maximum tolerable period of disruption.</p> : null}</Sec>
    {r.kind === 'plan' || r.kind === 'exercise' ? <Sec n="2" title="Process scope"><Recs ids={r.scope} none="No processes in scope" /></Sec>
      : <Sec n="2" title="Dependencies"><Kv rows={[['Depends on', <Recs ids={deps.map((d: Any) => d.id)} none="Nothing" />], ['Further down', <Recs ids={deeper.map((d: Any) => d.id)} none="Nothing" />], ['Needed by', <Recs ids={users.map((d: Any) => d.id)} none="Nothing" />]]} /></Sec>}
    {conflicts.length ? <Sec n="!" title="RTO chain conflicts">{conflicts.map((c: Any) => <div key={c.process.id + c.dependency.id} className="fnd"><Tone tone="warning" text={'+' + A.hoursText(c.gap)} /> <Lnk id={c.process.id} text={c.process.name} /> needs <Lnk id={c.dependency.id} text={c.dependency.name} />
      <div className="mono-muted">RTO {A.hoursText(c.process.rto)} against recovery {A.hoursText(c.achievable)}{c.dependency.kind === 'vendor' ? ' (the slower of recovery and contracted SLA)' : ''}.</div></div>)}</Sec> : null}
    {kp ? <Sec n="!" title="Key-person risk"><p>No named backup, and {A.plural(kp.processes.length, 'critical process', 'critical processes')} depend on this role: <Recs ids={kp.processes.map((x: Any) => x.id)} />.</p></Sec> : null}
    {conc ? <Sec n="!" title="Concentration"><p>{conc.processes.length} of {a.critical.length} critical processes depend on this {r.kind}: <Recs ids={conc.processes.map((x: Any) => x.id)} />.</p></Sec> : null}
    {r.kind === 'process' ? <>
      <Sec n="3" title="Recovery evidence"><Kv rows={[['Plans', <Recs ids={A.plansFor(r.id).map((p: Any) => p.id)} none={<span className="bad">None</span>} />], ['Exercises', <Recs ids={A.exercisesFor(r.id).map((e: Any) => e.id)} none="None" />],
        ['Best tested', gap && gap.best !== null ? <>{A.hoursText(gap.best)}{gap.gap > 0 ? <span className="bad"> (+{A.hoursText(gap.gap)} over RTO)</span> : <span className="good"> (within RTO)</span>}</> : muted('Not tested')]]} /></Sec>
      <Sec n="4" title="Impact assessment"><table className="t imp"><thead><tr><th>Dimension</th>{A.horizons.map((h: number) => <th key={h} className="r">{h === 168 ? '1 wk' : h + 'h'}</th>)}</tr></thead>
        <tbody>{A.dimensions.map((d: string) => <tr key={d}><td>{d}</td>{(r.impacts[d] || []).map((v: number, j: number) => <td key={j} className={'r iv' + v}>{v}</td>)}</tr>)}</tbody></table>
        <ImpactCurve p={r} compact />{print ? null : <p><Go view="impact">Every impact curve</Go></p>}</Sec></> : null}
    {r.kind === 'plan' && r.strategy ? <Sec n="3" title="Strategy"><p>{r.strategy}</p></Sec> : null}
    {r.kind === 'exercise' && r.findings ? <Sec n="3" title="Findings"><p>{r.findings}</p></Sec> : null}
    {print ? null : <p className="mono-muted"><a className="lnk" onClick={() => { A.st.focus = r.kind === 'process' ? r.id : ''; go('map'); }}>Show on the map</a></p>}
  </>;
}
