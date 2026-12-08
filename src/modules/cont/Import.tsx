// Import, as the original's: a CSV or JSON list for one kind of record, each field mapped to
// a column (matched by name to start with), every row checked and shown before anything is
// saved, and only the valid rows taken. A prefixed ID updates its record; any other ID is
// kept as an external reference, so a retried import does not make duplicates.
import { useMemo, useRef, useState } from 'react';
import { Modal } from '../app/Forms';
import { applyImport, dimensions, horizons, parseImport, previewImport } from './model';
import { useAA } from './ui';

export function ImportDialog({ close }: { close(): void }) {
  const { A, st, changed, flash, openText, desktop, go } = useAA();
  const [kind, setKind] = useState<string>(st.kind || 'process');
  const [grid, setGrid] = useState<string[][]>([]), [mapping, setMapping] = useState<Record<string, number>>({});
  const [name, setName] = useState(''), [err, setErr] = useState(''), [paste, setPaste] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const fields = ['id', ...A.fieldsByKind[kind], ...(kind === 'process' ? ['critical', 'impacts', ...dimensions.flatMap(d => horizons.map(h => `${d.toLowerCase()}_${h}h`))] : [])];
  const preview = useMemo(() => previewImport(grid, mapping, kind as never, A.DB.records), [A.DB.records, grid, mapping, kind]);
  const valid = preview.filter(r => !r.errors.length), headers = grid[0] ?? [];
  const take = (text: string, fname: string) => {
    try {
      if (text.length > 5 * 1024 * 1024) throw new Error('The maximum upload size is 5 MB. Split this file into smaller batches.');
      const json = fname.toLowerCase().endsWith('.json') || /^\s*\[/.test(text);
      const next = parseImport(text, json);
      if (next.length > 10001) throw new Error('The maximum import is 10,000 rows. Split this file into smaller batches.');
      const h = next[0] ?? [];
      setGrid(next); setName(fname); setErr('');
      setMapping(Object.fromEntries(fields.map(f => [f, h.findIndex(c => c.toLowerCase().replace(/[\s-]+/g, '') === f.toLowerCase().replace(/[\s-]+/g, ''))])));
    } catch (e) { setErr(e instanceof Error ? e.message : 'Unable to read this file.'); }
  };
  const choose = async () => {
    if (desktop) { const t = await openText('Choose a CSV or JSON list of ' + A.labels[kind].toLowerCase(), '*.csv;*.tsv;*.json'); if (t != null) take(t, 'chosen file'); return; }
    file.current?.click();
  };
  const run = () => {
    const r = applyImport(A.DB, kind as never, preview);
    A.DB.records = r.register.records; A.commit(); close(); changed(); st.kind = kind; go('register');
    flash(r.saved + ' ' + A.labels[kind].toLowerCase() + ' saved; ' + r.skipped + ' rows skipped. Save a revision to keep them.');
  };
  return (
    <Modal>
      <div className="mhd"><span className="sn">REGISTER IMPORT / {A.labels[kind].toUpperCase()}</span><h3>{grid.length ? 'Map fields and review' : 'Import records'}</h3></div>
      <div className="subtabs" id="ikinds">{A.kinds.map((k: string) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => { setKind(k); setGrid([]); setMapping({}); setErr(''); }}>{A.labels[k]}</button>)}</div>
      <input ref={file} type="file" accept=".csv,.tsv,.json" hidden onChange={async e => { const f = e.target.files?.[0]; if (f) take(await f.text(), f.name); e.target.value = ''; }} />
      {!grid.length ? <>
        <p className="mono-muted">CSV or JSON list · maximum 5 MB / 10,000 rows. Columns are matched to fields by name; you can change any mapping before importing.</p>
        <div className="acts"><button className="btn pri" type="button" onClick={choose}>Choose file</button></div>
        <label className="fl wide"><span>Or paste CSV or a JSON list</span><textarea id="ipaste" rows={7} spellCheck={false} value={paste} onChange={e => setPaste(e.target.value)} /></label>
        <div className="acts"><button className="btn" type="button" id="iread" disabled={!paste.trim()} onClick={() => take(paste, 'pasted text')}>Read pasted text</button></div>
      </> : <>
        <p className="mono-muted">{name}</p>
        <div className="mapg">{fields.map(f => <label key={f} className="fl"><span>{A.fieldLabels[f] ?? f}{f === 'name' ? ' *' : ''}</span>
          <select data-f={f} value={mapping[f] ?? -1} onChange={e => setMapping(m => ({ ...m, [f]: Number(e.target.value) }))}><option value={-1}>Not mapped</option>{headers.map((h, i) => <option key={i} value={i}>{i + 1} · {h}</option>)}</select></label>)}</div>
        <p className="icounts"><span>{preview.length} total rows</span> <span className="good">{valid.length} valid</span> <span className="bad">{preview.length - valid.length} invalid</span></p>
        <p className="notice">Prefixed IDs update matching records. Other IDs are kept as external refs. Linked record IDs use semicolons.</p>
        <table className="t"><thead><tr><th>Row</th><th>Name</th><th>Owner</th><th>Validation</th></tr></thead>
          <tbody>{preview.slice(0, 20).map(r => <tr key={r.row}><td>{r.row}</td><td>{r.values['name'] || '·'}</td><td>{r.values['owner'] || '·'}</td><td>{r.errors.length ? <span className="bad">{r.errors.join('; ')}</span> : <span className="good">Valid</span>}</td></tr>)}</tbody></table>
        <p className="mono-muted">Preview: first {Math.min(20, preview.length)} of {preview.length} rows. All valid rows will be saved.</p>
      </>}
      <div className="ferr" id="ferr">{err}</div>
      <div className="macts">{grid.length ? <button className="btn" type="button" onClick={() => { setGrid([]); setPaste(''); }}>Choose another file</button> : null}<span className="tabsp" />
        <button className="btn" type="button" onClick={close}>Cancel</button><button className="btn pri" type="button" id="irun" disabled={!valid.length} onClick={run}>Import {valid.length} records</button></div>
    </Modal>);
}
