// The Continuity Atlas's record form, as the original's: the kind's own fields with their
// reusable choices, the critical flag and the five-by-five impact assessment for a process
// (with the RTO beyond MTPD warning), and the dependencies or process scope as a filtered
// checklist. A delete takes the record's links out of every other record.
import { useState } from 'react';
import { Fld, Modal } from '../app/Forms';
import { useAA, type Any } from './ui';
export { AcceptForm } from '../app/Forms';

const LONG = ['description', 'mbco', 'strategy', 'findings', 'externalRefs'];

export function RecordForm({ kind, id, close }: { kind: string; id: string | null; pre?: string; close(): void }) {
  const { A, changed, select } = useAA();
  const old = id ? A.obj(id) : null;
  const [draft, setDraft] = useState<Any>(() => old ? A.clone(old) : A.newRecord(kind));
  const [err, setErr] = useState(''), [armed, setArmed] = useState(false), [q, setQ] = useState('');
  const set = (k: string, v: Any) => setDraft((d: Any) => ({ ...d, [k]: v }));
  const linksField = A.fieldsByKind[kind].includes('scope') ? 'scope' : 'dependencies';
  const linkable = A.DB.records.filter((r: Any) => r.id !== draft.id && (linksField === 'scope' ? r.kind === 'process' : !['plan', 'exercise'].includes(r.kind)) && `${r.name} ${r.id}`.toLowerCase().includes(q.toLowerCase()));
  const submit = (e: React.FormEvent) => { e.preventDefault(); const er = A.saveRecord(draft); if (er) { setErr(er); return; } close(); changed(); select(draft.id); };
  const remove = () => { if (!armed) { setArmed(true); return; } A.remove(id); close(); select(null); changed(); };
  return (
    <Modal>
      <div className="mhd"><span className="sn">{old ? 'REGISTER RECORD' : 'NEW RECORD'} / {draft.id}</span><h3>{old ? old.name : 'Add ' + A.singular[kind].toLowerCase()}</h3></div>
      <form id="frm" onSubmit={submit} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } }}>
        <p className="mono-muted">{A.labels[kind]} · stable ID {draft.id}</p>
        <div className="fg">{A.fieldsByKind[kind].filter((f: string) => f !== 'dependencies' && f !== 'scope').map((f: string) => {
          const v = draft[f], isNum = A.numeric.includes(f), isChoice = f in A.CHOICE_DEFAULTS;
          return <Fld key={f} label={A.fieldLabels[f] + (f === 'name' ? ' *' : '')} wide={LONG.includes(f) || f === 'name' ? 4 : 2}>
            {LONG.includes(f) ? <textarea id={'cf-' + f} rows={2} value={String(v ?? '')} onChange={e => set(f, e.target.value)} />
              : <><input id={'cf-' + f} type={isNum ? 'number' : f === 'reviewed' || f === 'date' ? 'date' : 'text'} min={isNum ? 0 : undefined} step={isNum ? 'any' : undefined} required={f === 'name'} autoFocus={f === 'name' && !old}
                value={String(v ?? '')} list={isChoice ? 'cc-' + f : undefined} onChange={e => set(f, isNum ? (e.target.value === '' ? NaN : Number(e.target.value)) : e.target.value)} />
                {isChoice ? <datalist id={'cc-' + f}>{A.choices(f).map((c: string) => <option key={c} value={c} />)}</datalist> : null}</>}</Fld>; })}</div>
        {kind === 'process' ? <>
          <label className="ck"><input type="checkbox" id="cf-critical" checked={!!draft.critical} onChange={e => set('critical', e.target.checked)} /> <span>Critical process</span></label>
          {draft.rto > draft.mtpd ? <p className="warn-strip">RTO exceeds MTPD. The recovery objective is beyond the maximum tolerable period of disruption.</p> : null}
          <div className="fl wide"><span>Impact assessment <em>rating 0 to 5</em></span>
            <table className="t imp"><thead><tr><th>Impact dimension</th>{A.horizons.map((h: number) => <th key={h}>{h === 168 ? '1 WEEK' : h + 'H'}</th>)}</tr></thead>
              <tbody>{A.dimensions.map((d: string) => <tr key={d}><td>{d}</td>{A.horizons.map((h: number, i: number) => <td key={h}><input className="impin" type="number" aria-label={`${d} impact at ${h} hours`} min={0} max={5} step={1}
                value={draft.impacts[d]?.[i] ?? 0} onChange={e => { const n = Math.max(0, Math.min(5, Math.round(Number(e.target.value) || 0))); setDraft((p: Any) => ({ ...p, impacts: { ...p.impacts, [d]: (p.impacts[d] ?? [0, 0, 0, 0, 0]).map((x: number, j: number) => j === i ? n : x) } })); }} /></td>)}</tr>)}</tbody></table></div>
        </> : null}
        <div className="fl wide"><span>{A.fieldLabels[linksField]} <em>{draft[linksField].length} linked</em></span>
          <input id="cf-linkq" placeholder="Filter linked records…" value={q} onChange={e => setQ(e.target.value)} />
          <div className="pick">{linkable.map((r: Any) => <label key={r.id} className="ck"><input type="checkbox" checked={draft[linksField].includes(r.id)} onChange={e => set(linksField, e.target.checked ? [...draft[linksField], r.id] : draft[linksField].filter((x: string) => x !== r.id))} /> <span>{r.name}</span> <span className="mono-muted">{r.id}</span></label>)}
            {!linkable.length ? <p className="mono-muted">No matching records.</p> : null}</div></div>
        <div className="ferr" id="ferr">{err}</div>
        <div className="macts">{old ? <button className="btn danger" type="button" data-armed={armed ? '1' : undefined} onClick={remove}>{armed ? 'Delete this record and its links: click again' : 'Delete'}</button> : null}
          <span className="tabsp" /><button className="btn" type="button" id="fcan" onClick={close}>Cancel</button><button className="btn pri" type="submit">Save record</button></div>
      </form>
    </Modal>);
}
