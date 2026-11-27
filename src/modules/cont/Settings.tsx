// Sheet S, the Continuity Atlas's settings: the title block, the plan review threshold,
// the reusable choices the forms offer, starting over, and the AI endpoint Sheet 13 asks.
import { Fragment, useRef, useState } from 'react';
import { Fld, Modal } from '../app/Forms';
import { AISettings } from '../net/Assistant';
import { emptyRegister, sampleRegister } from './model';
import { Tab, useAA } from './ui';

export function SettingsSheet() {
  const { A, st, changed, flash } = useAA();
  const m = A.DB.meta;
  const form = useRef<HTMLFormElement>(null);
  const [gen, setGen] = useState(0), [err, setErr] = useState('');
  const [ask, setAsk] = useState<{ title: string; body: string; ok: string; run(): void } | null>(null);
  const reset = () => { setGen(g => g + 1); setErr(''); };
  const apply = (e: React.FormEvent) => {
    e.preventDefault();
    const f = new FormData(form.current!), days = Number(f.get('reviewDays'));
    if (!Number.isFinite(days) || days < 1) { setErr('The review threshold must be at least one day.'); return; }
    Object.assign(A.DB.meta, { title: String(f.get('title') || '').trim() || 'Continuity Atlas', org: String(f.get('org') || '').trim(), preparedBy: String(f.get('preparedBy') || '').trim(), note: String(f.get('note') || '').trim() });
    if (days !== A.DB.reviewDays) A.setReviewDays(days);
    changed(); reset(); flash('Settings applied. Save a revision to keep them.');
  };
  const voc = A.DB.vocabulary || {};
  return (
    <div className="page">
      <div className="sheethd"><div className="sn">SHEET S</div><h1>Settings</h1><p>Register-wide settings. Apply writes them as unsaved changes, so they show on Sheet 14 and are kept when you save a revision.</p></div>
      <form id="setf" noValidate ref={form} onSubmit={apply} key={gen}>
        <div className="fig"><Tab n="S.1" title="Identification" cap="Printed in the title block and on every report." /><div className="fg sfg">
          <Fld label="Register title"><input name="title" type="text" defaultValue={m.title} /></Fld><Fld label="Organisation or client"><input name="org" type="text" defaultValue={m.org} /></Fld>
          <Fld label="Prepared by"><input name="preparedBy" type="text" defaultValue={m.preparedBy} /></Fld><Fld label="Note" wide={4}><input name="note" type="text" defaultValue={m.note} /></Fld></div></div>
        <div className="fig"><Tab n="S.2" title="Plan review" cap="A recovery plan last reviewed longer ago than this is stale on Sheet 06." /><div className="fg sfg">
          <Fld label="Review threshold (days)"><input name="reviewDays" id="sreview" type="number" min={1} defaultValue={A.DB.reviewDays} /></Fld></div></div>
        <div className="ferr">{err}</div><div className="acts"><button className="btn pri" type="submit">Apply settings</button><button className="btn" type="button" onClick={reset}>Reset form</button></div>
      </form>
      <div className="fig" style={{ marginTop: 22 }}><Tab n="S.3" title="Reusable choices" cap="The values the forms offer, kept as the original keeps them: each save adds the owners, tiers, exercise types, results, backups and versions in use." />
        <dl className="kv">{['owner', 'tier', 'type', 'result', 'backup', 'version'].map(k => <Fragment key={k}><dt>{A.fieldLabels[k]}</dt><dd>{(voc[k] || []).join(', ') || <span className="mono-muted">None yet</span>}</dd></Fragment>)}</dl></div>
      <div className="fig" style={{ marginTop: 22 }}><Tab n="S.4" title="Start over" cap="Replace the register contents as unsaved changes. Nothing is lost until you save, and every saved revision stays in the history." />
        <div className="acts"><button className="btn danger" type="button" id="goBlank" onClick={() => setAsk({ title: 'Start a new register?', body: 'Every record is removed, as unsaved changes. Settings stay.', ok: 'Create empty register', run: () => {
          A.DB = A.normalise({ ...emptyRegister(), meta: A.clone(A.DB.meta), reviewDays: A.DB.reviewDays }); A.bust(); st.sel = null; st.kind = 'process'; changed(); reset(); flash('New register created. Save a revision to keep it.'); } })}>Start a new register</button>
          <button className="btn" type="button" id="goSample" onClick={() => setAsk({ title: 'Load the example register?', body: 'The current contents are replaced by the illustrative example the web atlas opens with, as unsaved changes.', ok: 'Load example', run: () => {
            A.DB = A.normalise({ ...sampleRegister(), meta: A.clone(A.DB.meta) }); A.bust(); st.sel = null; changed(); reset(); flash('Example register loaded as unsaved changes.'); } })}>Load the example register</button></div></div>
      <AISettings n="S.5" cap="Off by default. These settings belong to this copy of the app, not to the client register. While the assistant is off, nothing is sent anywhere. When it is on, only an incident you send from Sheet 13 goes, with the register's recovery data (external references left out), and only to the endpoint named here. The key is kept in the Keychain (Credential Manager on Windows)." />
      {ask ? <Modal sm><div className="mhd"><h3>{ask.title}</h3></div><p>{ask.body}</p><div className="macts"><span className="tabsp" /><button className="btn" type="button" onClick={() => setAsk(null)}>Cancel</button><button className="btn pri" type="button" id="cbOk" onClick={() => { const r = ask.run; setAsk(null); r(); }}>{ask.ok}</button></div></Modal> : null}
    </div>);
}
