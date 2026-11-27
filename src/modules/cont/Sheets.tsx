// Sheets 02 to 12: the continuity overview, the register, the eight analyses and the BIA
// report, each as the original draws it, in the atlas family's sheets.
import type { ReactNode } from 'react';
import { FocusGraph, ImpactCurve, RecoveryTimeline, TierChart } from './Charts';
import { Btn, Go, H, Lnk, Page, Progress, Rec, Recs, SHEET_NO, SortTable, Tab, Tone, useAA, type Any, type Col } from './ui';

const s = (v: Any) => String(v ?? '').toLowerCase();

/** the original's RTO chain conflict table */
export function ConflictTable({ rows }: { rows: Any[] }) {
  const { A } = useAA();
  const cols: Col[] = [['p', 'Business process', '', r => s(r.process.name), r => <Rec id={r.process.id} />], ['d', 'Dependency', '', r => s(r.dependency.name), r => <Rec id={r.dependency.id} />],
    ['rto', 'RTO', 'r', r => r.process.rto, r => <H n={r.process.rto} />], ['ach', 'Recovery / SLA', 'r', r => r.achievable, r => <H n={r.achievable} />],
    ['gap', 'Gap', 'r', r => r.gap, r => <Tone tone="warning" text={'+' + A.hoursText(r.gap)} />]];
  return rows.length ? <SortTable k="conflicts" cols={cols} rows={rows} def={{ k: 'gap', d: -1 }} /> : <p className="good">No RTO chain conflicts.</p>;
}

export function OverviewSheet() {
  const { A, go, openForm, print } = useAA();
  const K = A.kpiData(), a = K.a, P0 = K.P;
  const ex = A.recs('exercise').slice().sort((x: Any, y: Any) => y.date.localeCompare(x.date)).slice(0, 3);
  return (
    <Page n={SHEET_NO.overview} title="Continuity overview" wide lede="Business impact, recovery objectives and assurance across your register.">
      {print ? null : <div className="abar"><span className="tabsp" /><Btn cls="sm" onClick={() => go('incident')}>Incident recovery</Btn><Btn cls="sm" onClick={() => go('report')}>BIA report</Btn><Btn cls="sm pri" onClick={() => openForm('process', null)}>+ Add process</Btn></div>}
      <div className="metrics">{[
        ['Business processes', P0, a.critical.length + ' critical processes', 'In register', 'success', 'tiers'],
        ['RTO chain conflicts', a.conflicts.length, K.conflictProcesses + ' processes affected', a.conflicts.length ? 'Action required' : 'No conflicts', a.conflicts.length ? 'warning' : 'success', 'conflicts'],
        ['Exercise coverage', K.testedPct + '%', a.tested + ' of ' + P0 + ' processes tested', P0 - a.tested ? (P0 - a.tested) + ' untested' : 'All tested', P0 - a.tested ? 'warning' : 'success', 'tested'],
        ['Plans requiring review', K.review.length, a.plans.length + ' recovery plans total', K.review.length ? 'Review pending' : 'Up to date', K.review.length ? 'warning' : 'success', 'plans']].map((m: Any) =>
        <button key={m[0]} type="button" className="metric" onClick={() => go(m[5])}><span className="lbl">{m[0]}</span><span className="mval">{m[1]}</span><span className="mfoot"><span className="mono-muted">{m[2]}</span><Tone tone={m[4]} text={m[3]} /></span></button>)}</div>
      <div className="ready"><b>Recovery assurance</b><span>{A.plural(K.exceeded, 'tested recovery gap')} · {A.plural(a.keyPeople.length, 'key-person risk')} · {A.plural(P0 - a.covered, 'process', 'processes')} without a plan</span><Progress value={K.planPct} /><span className="good">{K.planPct}% plan coverage</span></div>
      <div className="ovgrid">
        <div className="fig"><Tab n="2.1" title="RTO chain conflicts" cap={<>Declared objectives that exceed dependency capability, indirect dependencies included. <Go view="conflicts">View all {a.conflicts.length}</Go></>} /><ConflictTable rows={a.conflicts.slice(0, 5)} /></div>
        <div className="fig"><Tab n="2.2" title="Criticality and coverage" cap={<>Process distribution by impact tier. <Go view="tiers">Open the tier analysis</Go></>} /><TierChart /></div>
        <div className="fig"><Tab n="2.3" title="Dependency map" cap={<>{a.processes[0]?.name || 'Process dependencies'}. <Go view="map">Explore the map</Go></>} /><FocusGraph focus={a.processes[0]} compact /></div>
        <div className="fig"><Tab n="2.4" title="Attention required" cap="Exceptions in the recovery register." />
          <div className="attn">
            <div><Go view="people"><b>{A.plural(a.keyPeople.length, 'role')} without a backup</b></Go><p className="mono-muted">Critical processes depend on a single person.</p><Tone tone="warning" text="People" /></div>
            <div><Go view="plans"><b>{A.plural(a.plans.filter((p: Any) => p.stale).length, 'stale recovery plan')}</b></Go><p className="mono-muted">Last reviewed more than {A.DB.reviewDays} days ago.</p><Tone tone="warning" text="Review" /></div>
            <div><Go view="tested"><b>{A.plural(P0 - a.tested, 'process', 'processes')} not exercised</b></Go><p className="mono-muted">No passed exercise with an achieved recovery time.</p><Tone text="Testing" /></div></div></div>
        <div className="fig"><Tab n="2.5" title="Impact escalation" cap={<>{a.processes[0] ? a.processes[0].name + ' · five impact dimensions. ' : 'No assessments. '}<Go view="impact">View the curves</Go></>} />{a.processes[0] ? <ImpactCurve p={a.processes[0]} compact /> : <p className="mono-muted">No impact assessments.</p>}</div>
        <div className="fig"><Tab n="2.6" title="Recent exercises" cap={<>Latest recovery validation in the register. <a className="lnk" onClick={() => { A.st.kind = 'exercise'; go('register'); }}>View all</a></>} />
          {ex.length ? <div className="lst">{ex.map((e: Any) => <div key={e.id} className="exrow"><div><Lnk id={e.id} text={e.name} /><div className="mono-muted">{e.type} · {A.hoursText(e.actual)} achieved <Tone tone={e.result === 'Passed' ? 'success' : 'warning'} text={e.result} /></div></div><time className="mono-muted">{e.date ? A.fmtD(e.date) : 'Undated'}</time></div>)}</div> : <p className="mono-muted">No exercises recorded.</p>}</div>
      </div>
    </Page>);
}

/** the register: one kind at a time, as the original's entity views */
export function RegisterSheet() {
  const { A, st, redraw, openForm, importCSV, exportDialog, print } = useAA();
  const kind = st.kind || 'process', an = A.an();
  const rows = A.visible(kind), all = A.recs(kind);
  const links = (ids: string[]) => ids.length ? <span className="recs">{ids.map((id, k) => A.obj(id) ? <span key={id}>{k ? ' ' : ''}<Lnk id={id} text={id} /></span> : null)}</span> : <span className="mono-muted">·</span>;
  const C: Record<string, Col> = {
    id: ['id', 'Record ID', 'nw mono-muted', r => r.id, r => r.id], name: ['name', 'Name', '', r => s(r.name), r => <Lnk id={r.id} text={r.name} />],
    owner: ['owner', 'Owner', '', r => s(r.owner), r => r.owner || <span className="mono-muted">Unassigned</span>],
    tier: ['tier', 'Criticality tier', 'nw', r => s(r.tier), r => <Tone tone={r.critical ? 'success' : ''} text={r.tier + (r.critical ? ' · critical' : '')} />],
    dependencies: ['dependencies', 'Dependencies', '', r => r.dependencies.length, r => links(r.dependencies)], scope: ['scope', 'Process scope', '', r => r.scope.length, r => links(r.scope)],
    coverage: ['coverage', 'Coverage', 'nw', r => A.hasPlan(r.id) ? 1 : 0, r => <Tone tone={A.hasPlan(r.id) ? 'success' : 'warning'} text={A.hasPlan(r.id) ? 'Plan linked' : 'No plan'} />],
    status: ['status', 'Status', 'nw', r => { const p = an.plans.find((x: Any) => x.plan.id === r.id); return p ? (p.unreviewed ? 0 : p.stale ? 1 : p.untested ? 2 : 3) : 9; }, r => { const p = an.plans.find((x: Any) => x.plan.id === r.id); if (!p) return null;
      return <span className="tones">{p.unreviewed ? <Tone tone="warning" text="Unreviewed" /> : null}{p.stale ? <Tone tone="warning" text="Stale" /> : null}{p.untested ? <Tone text="Untested" /> : null}{!p.unreviewed && !p.stale && !p.untested ? <Tone tone="success" text="Current" /> : null}</span>; }],
    result: ['result', 'Result', 'nw', r => r.result, r => <Tone tone={r.result === 'Passed' ? 'success' : 'warning'} text={r.result} />],
    reviewed: ['reviewed', 'Last reviewed', 'nw', r => r.reviewed || '', r => r.reviewed ? A.fmtD(r.reviewed) : <span className="mono-muted">·</span>],
    date: ['date', 'Exercise date', 'nw', r => r.date || '', r => r.date ? A.fmtD(r.date) : <span className="mono-muted">·</span>],
    externalRefs: ['externalRefs', 'External refs', '', r => r.externalRefs, r => r.externalRefs || <span className="mono-muted">·</span>],
    backup: ['backup', 'Backup person / role', '', r => r.backup, r => r.backup || <span className="bad">None</span>]
  };
  const num = (f: string): Col => [f, A.fieldLabels[f].replace(' (hours)', ''), 'r', r => r[f], r => <H n={r[f]} />];
  const txt = (f: string): Col => [f, A.fieldLabels[f], '', r => s(r[f]), r => r[f] || <span className="mono-muted">·</span>];
  const cols: Col[] = kind === 'process' ? [C.id, C.name, C.owner, C.tier, num('rto'), num('rpo'), num('mtpd'), C.dependencies, C.coverage]
    : kind === 'plan' ? [C.id, C.name, C.owner, txt('version'), C.reviewed, C.scope, C.status]
    : kind === 'exercise' ? [C.id, C.name, C.date, txt('type'), C.result, num('actual'), C.scope]
    : [C.id, C.name, C.owner, num('recovery'), ...(kind === 'vendor' ? [num('sla')] : []), ...(kind === 'role' ? [C.backup] : []), C.dependencies, C.externalRefs];
  return (
    <Page n={SHEET_NO.register} title={A.labels[kind]} wide lede={({ process: 'Process ownership, impact assessments and recovery objectives.', application: 'Application recovery capabilities and upstream dependencies.', data: 'Data recovery capabilities and supporting dependencies.', vendor: 'Vendor recovery capability and contracted service levels.', site: 'Operational sites, recovery capability and dependencies.', network: 'Network links and achievable recovery times.', role: 'Key roles, people, recovery availability and named backups.', plan: 'Recovery strategies, ownership, versions and review dates.', exercise: 'Exercise scope, results, findings and achieved recovery times.' } as Record<string, string>)[kind]}>
      {print ? null : <><div className="subtabs">{A.kinds.map((k: string) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => { st.kind = k; redraw(); }}>{A.labels[k]} <span className="mono-muted">{A.recs(k).length}</span></button>)}</div>
        <div className="subtabs">{kind === 'process' ? <><label className="fl inl"><span>Tier</span><input id="ctier" list="ctiers" placeholder="All tiers" value={st.tier || ''} onChange={e => { st.tier = e.target.value; redraw(); }} /><datalist id="ctiers">{[...new Set(A.recs('process').map((p: Any) => p.tier))].map(t => <option key={String(t)} value={String(t)} />)}</datalist></label>
          <label className="chk"><input type="checkbox" id="ccrit" checked={!!st.critical} onChange={e => { st.critical = e.target.checked; redraw(); }} /> Critical only</label></> : null}
          <span className="tabsp" /><Btn cls="sm" onClick={importCSV}>Import</Btn><Btn cls="sm" onClick={() => exportDialog('csv:' + kind)}>Export CSV</Btn><Btn cls="sm pri" onClick={() => openForm(kind, null)}>+ Add record</Btn></div></>}
      <div className="fig"><SortTable k={'reg-' + kind} cols={cols} rows={rows} rowAttrs={r => ({ id: r.id })} />
        <p className="mono-muted">{rows.length} of {all.length} records · stable IDs · external references retained</p></div>
    </Page>);
}

/** one analysis, as the original's analysis tab */
export function AnalysisSheet({ id }: { id: string }) {
  const { A, st, redraw, go, changed, print } = useAA();
  const a = A.an(), K = A.kpiData();
  const i = A.ANALYSES.findIndex((x: string[]) => x[0] === id), [, name, detail] = A.ANALYSES[i];
  const q = String(st.aq || '').toLowerCase(), match = (r: Any) => !q || `${r.name} ${r.id}`.toLowerCase().includes(q);
  const counts: Record<string, number> = { conflicts: a.conflicts.length, tested: a.gaps.filter((g: Any) => g.best === null || (g.gap ?? 0) > 0).length, plans: K.review.length, people: a.keyPeople.length,
    concentration: a.concentration.length, sequence: A.DB.records.filter((r: Any) => !['plan', 'exercise'].includes(r.kind)).length, impact: a.processes.length, tiers: a.processes.length };
  let body: ReactNode = null;
  if (id === 'conflicts') body = <div className="fig"><Tab n={SHEET_NO[id] + '.1'} title="Recovery objective exceptions" /><ConflictTable rows={a.conflicts.filter((c: Any) => match(c.process) || match(c.dependency))} /></div>;
  if (id === 'tested') body = <div className="fig"><Tab n={SHEET_NO[id] + '.1'} title="Declared vs tested recovery" /><SortTable k="tested" rowAttrs={r => ({ id: r.process.id })} def={{ k: 'gap', d: -1 }} rows={a.gaps.filter((g: Any) => match(g.process))} cols={[
    ['p', 'Business process', '', r => s(r.process.name), r => <Rec id={r.process.id} />], ['rto', 'Declared RTO', 'r', r => r.process.rto, r => <H n={r.process.rto} />], ['best', 'Best achieved', 'r', r => r.best ?? 1e9, r => <H n={r.best} />],
    ['gap', 'Gap', 'r', r => r.gap ?? -1e9, r => r.gap === null ? <span className="mono-muted">·</span> : <span className={r.gap > 0 ? 'bad' : 'good'}>{r.gap > 0 ? '+' : ''}{A.hoursText(r.gap)}</span>],
    ['as', 'Assurance', 'nw', r => r.best === null ? 1 : (r.gap ?? 0) > 0 ? 0 : 2, r => <Tone tone={r.best === null ? '' : (r.gap ?? 0) > 0 ? 'warning' : 'success'} text={r.best === null ? 'Untested' : (r.gap ?? 0) > 0 ? 'Objective exceeded' : 'Within objective'} />]]} /></div>;
  if (id === 'plans') body = <div className="fig"><Tab n={SHEET_NO[id] + '.1'} title="Recovery plan assurance" /><SortTable k="plans" rowAttrs={r => ({ id: r.plan.id })} rows={a.plans.filter((p: Any) => match(p.plan))} cols={[
    ['p', 'Plan', '', r => s(r.plan.name), r => <Rec id={r.plan.id} />], ['o', 'Owner', '', r => s(r.plan.owner), r => r.plan.owner || <span className="mono-muted">Unassigned</span>],
    ['rv', 'Last reviewed', 'nw', r => r.plan.reviewed || '', r => r.plan.reviewed ? A.fmtD(r.plan.reviewed) : <span className="mono-muted">·</span>],
    ['r', 'Review', 'nw', r => r.unreviewed ? 0 : r.stale ? 1 : 2, r => <Tone tone={r.unreviewed || r.stale ? 'warning' : 'success'} text={r.unreviewed ? 'Unreviewed' : r.stale ? 'Stale' : 'Current'} />],
    ['t', 'Test evidence', 'nw', r => r.untested ? 0 : 1, r => <Tone tone={r.untested ? 'warning' : 'success'} text={r.untested ? 'Untested' : 'Exercise recorded'} />], ['sc', 'Process scope', '', r => r.plan.scope.length, r => <Recs ids={r.plan.scope} />]]} /></div>;
  if (id === 'people') body = <div className="fig"><Tab n={SHEET_NO[id] + '.1'} title="Single-person dependencies" /><SortTable k="people" rowAttrs={r => ({ id: r.role.id })} rows={a.keyPeople.filter((p: Any) => match(p.role) || p.processes.some(match))} cols={[
    ['r', 'Key role / person', '', r => s(r.role.name), r => <Rec id={r.role.id} />], ['o', 'Owner', '', r => s(r.role.owner), r => r.role.owner || <span className="mono-muted">Unassigned</span>],
    ['b', 'Backup', 'nw', () => 0, () => <Tone tone="warning" text="No backup" />], ['p', 'Critical processes', '', r => r.processes.length, r => <Recs ids={r.processes.map((x: Any) => x.id)} />]]} /></div>;
  if (id === 'concentration') body = <div className="fig"><Tab n={SHEET_NO[id] + '.1'} title="Site and vendor concentration" /><SortTable k="conc" rowAttrs={r => ({ id: r.dependency.id })} def={{ k: 'n', d: -1 }} rows={a.concentration.filter((c: Any) => match(c.dependency) || c.processes.some(match))} cols={[
    ['d', 'Dependency', '', r => s(r.dependency.name), r => <Rec id={r.dependency.id} />], ['k', 'Type', 'nw', r => r.dependency.kind, r => r.dependency.kind === 'site' ? 'Site' : 'Vendor'],
    ['n', 'Critical processes', 'r', r => r.processes.length, r => r.processes.length + '/' + a.critical.length],
    ['c', 'Concentration', '', r => r.processes.length, r => <span className="cellp"><Progress value={a.critical.length ? r.processes.length / a.critical.length * 100 : 0} /><span className="mono-muted">{a.critical.length ? Math.round(r.processes.length / a.critical.length * 100) : 0}%</span></span>],
    ['p', 'Dependent processes', '', r => r.processes.length, r => <Recs ids={r.processes.map((x: Any) => x.id)} />]]} /></div>;
  if (id === 'sequence') body = <div className="fig"><Tab n={SHEET_NO[id] + '.1'} title="Dependency-ordered recovery timeline" /><RecoveryTimeline /></div>;
  if (id === 'impact') body = <div className="curves">{a.processes.filter(match).map((p: Any) => <div className="fig" key={p.id}><Tab n={p.id} title={p.name} cap={'RTO ' + A.hoursText(p.rto) + ' · MTPD ' + A.hoursText(p.mtpd)} /><ImpactCurve p={p} /></div>)}</div>;
  if (id === 'tiers') { const tiers: string[] = [...new Set<string>(a.processes.map((p: Any) => p.tier))].sort().filter(t => !q || t.toLowerCase().includes(q) || a.processes.some((p: Any) => p.tier === t && match(p)));
    body = <div className="fig"><Tab n={SHEET_NO[id] + '.1'} title="Tier distribution and coverage" /><SortTable k="tiers" rows={tiers.map(t => { const ps = a.processes.filter((p: Any) => p.tier === t); const covered = ps.filter((p: Any) => A.hasPlan(p.id)).length; return { t, ps, covered, tested: a.gaps.filter((g: Any) => g.process.tier === t && g.best !== null).length }; })} cols={[
      ['t', 'Criticality tier', '', r => r.t, r => <a className="lnk" onClick={() => { st.kind = 'process'; st.tier = r.t; go('register'); }}>{r.t}</a>], ['n', 'Processes', 'r', r => r.ps.length, r => r.ps.length],
      ['c', 'Critical', 'r', r => r.ps.filter((p: Any) => p.critical).length, r => r.ps.filter((p: Any) => p.critical).length], ['pl', 'Plans linked', 'r', r => r.covered, r => r.covered], ['ts', 'Tested', 'r', r => r.tested, r => r.tested],
      ['cv', 'Coverage', '', r => r.covered / r.ps.length, r => <span className="cellp"><Progress value={r.covered / r.ps.length * 100} /><span className="mono-muted">{Math.round(r.covered / r.ps.length * 100)}% plan coverage</span></span>]]} /></div>; }
  return (
    <Page n={SHEET_NO[id]} title={name} wide lede="Recovery exceptions, assurance gaps and dependency-led restoration.">
      <div className="asum"><b>{counts[id]}</b><div><b>{name}</b><p className="mono-muted">{detail}</p></div></div>
      {print || id === 'sequence' ? null : <div className="subtabs"><label className="fl inl"><span>Filter</span><input id="caq" placeholder="Filter processes or records…" value={st.aq || ''} onChange={e => { st.aq = e.target.value; redraw(); }} /></label>
        {id === 'plans' ? <label className="fl inl"><span>Review threshold</span><input id="creview" type="number" min={1} defaultValue={A.DB.reviewDays} key={A.DB.reviewDays} onBlur={e => { const n = Number(e.target.value); if (Number.isFinite(n) && n > 0 && n !== A.DB.reviewDays) { A.setReviewDays(n); changed(); } }} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} /><span className="mono-muted">days</span></label> : null}
        <span className="tabsp" /><Btn cls="sm" onClick={() => go('report')}>BIA report</Btn></div>}
      {body}
    </Page>);
}
export const analysisSheets = Object.fromEntries(['conflicts', 'tested', 'plans', 'people', 'concentration', 'sequence', 'impact', 'tiers'].map(id => [id, () => <AnalysisSheet id={id} />]));

/** Sheet 12: the original's BIA report, on screen and in print */
export function ReportSheet() {
  const { A, exportDialog, print } = useAA();
  const a = A.an();
  const tbl = (head: string[], rows: ReactNode[][]) => <table className="t"><thead><tr>{head.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}{rows.length ? null : <tr><td colSpan={head.length} className="mono-muted">No records match this analysis.</td></tr>}</tbody></table>;
  return (
    <Page n={SHEET_NO.report} title="Business impact analysis report" lede={<>ISO 22301 / ISO 22317 terminology · {A.plural(A.DB.records.length, 'record')} · {A.DB.sample ? 'Example register' : 'Single-client register'} · last updated {A.DB.updatedAt ? A.fmtD(A.DB.updatedAt.slice(0, 10)) : 'not yet'}</>}>
      {print ? null : <div className="abar"><span className="tabsp" /><Btn cls="sm pri" onClick={() => exportDialog('report')}>Print or export the report</Btn></div>}
      <div className="fig"><Tab n="12.1" title="Register summary" />{tbl(['Processes', 'Critical', 'Chain conflicts', 'Plan coverage', 'Tested'], [[a.processes.length, a.critical.length, a.conflicts.length, `${a.covered}/${a.processes.length}`, `${a.tested}/${a.processes.length}`]])}</div>
      {a.processes.map((p: Any) => <div className="fig bia" key={p.id}>
        <Tab n={p.id} title={p.name} cap={<>Owner: {p.owner || 'Unassigned'} · {p.tier} · {p.critical ? 'Critical' : 'Non-critical'}</>} />
        {p.description ? <p>{p.description}</p> : null}
        {tbl(['MTPD', 'RTO', 'RPO', 'MBCO', 'External refs'], [[A.hoursText(p.mtpd), A.hoursText(p.rto), A.hoursText(p.rpo), p.mbco || '·', p.externalRefs || '·']])}
        <h5>Impact assessment</h5>
        {tbl(['Dimension', ...A.horizons.map((h: number) => h === 168 ? '1 week' : A.hoursText(h))], A.dimensions.map((d: string) => [d, ...(p.impacts[d] ?? [])]))}
        <ImpactCurve p={p} compact />
        <h5>Dependencies</h5>
        {tbl(['ID', 'Dependency', 'Type', 'Achievable', 'Vendor SLA', 'Backup'], A.deps(p).map((d: Any) => [d.id, d.name, A.singular[d.kind], A.hoursText(d.recovery), d.kind === 'vendor' ? A.hoursText(d.sla) : '·', d.kind === 'role' ? d.backup || 'None' : '·']))}
        <h5>Recovery plans and exercise evidence</h5>
        {A.plansFor(p.id).map((plan: Any) => <div key={plan.id} className="evi"><b>{plan.id} · {plan.name}</b><p>{plan.owner} · version {plan.version} · reviewed {plan.reviewed ? A.fmtD(plan.reviewed) : 'never'}</p><p>Strategy: {plan.strategy || 'Not documented'}</p><p>External refs: {plan.externalRefs || '·'}</p></div>)}
        {A.exercisesFor(p.id).map((e: Any) => <div key={e.id} className="evi"><b>{e.id} · {e.name}</b><p>{e.date ? A.fmtD(e.date) : 'Undated'} · {e.type} · {e.result} · {A.hoursText(e.actual)} achieved</p><p>Findings: {e.findings || 'None recorded'}</p></div>)}
        {!A.plansFor(p.id).length && !A.exercisesFor(p.id).length ? <p className="bad">No recovery plan and no exercise evidence.</p> : null}
      </div>)}
      <div className="fig"><Tab n="12.2" title="RTO chain conflicts" />{tbl(['Process', 'Dependency', 'RTO', 'Capability / SLA', 'Gap'], a.conflicts.map((c: Any) => [c.process.name, c.dependency.name, A.hoursText(c.process.rto), A.hoursText(c.achievable), A.hoursText(c.gap)]))}</div>
      <div className="fig"><Tab n="12.3" title="Key-person risks" />{tbl(['Role', 'Dependent critical processes'], a.keyPeople.map((k: Any) => [k.role.name, k.processes.map((x: Any) => x.name).join(', ')]))}</div>
    </Page>);
}
