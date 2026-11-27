// Export, as the original's: the register as JSON the web atlas loads, CSV for each kind of
// record, and the printable BIA report, here as PDF or print-ready HTML with the map.
import { useState, type ReactElement } from 'react';
import { fonts, renderOff } from '../app/Report';
import { Fld, Modal } from '../app/Forms';
import { REPORT_CSS } from '../net/report.css';
import { ATLAS_CSS } from './atlas.css.generated';
import { MapSheet } from './Charts';
import { AnalysisSheet, ReportSheet } from './Sheets';
import { type Any, type Ctx, useAA } from './ui';

export const REPORT_SECTIONS: [string, string, boolean][] = [['map', 'Fig. 1 Dependency map', true], ['bia', 'The BIA report', true], ['analyses', 'The eight analyses', true], ['history', 'Revision history', false]];

export async function buildReport(ctx: Ctx, opts: Any) {
  const { A, st } = ctx;
  const keep = { q: st.q, tier: st.tier, critical: st.critical, sel: st.sel, sort: st.sort, focus: st.focus, aq: st.aq, gz: st.gz };
  Object.assign(st, { q: '', tier: '', critical: false, sel: null, sort: {}, focus: '', aq: '', gz: null });
  const body: string[] = [], draft = A.isDirty(), esc = A.esc, m = A.DB.meta;
  const sec = (el: ReactElement) => body.push('<section class="rsec">' + renderOff(ctx, el) + '</section>');
  A.bust();
  try {
    body.push('<section class="rcover"><div class="page"><div class="rtb"><div class="rt"><div class="lbl">Report · ' + esc(opts.forOrg || m.org) + '</div><div class="ttl">' + esc(m.title || 'Continuity Atlas') + ' <i>business impact analysis</i></div><div>ISO 22301 / ISO 22317 terminology · ' + A.plural(A.DB.records.length, 'record') + '</div></div>' +
      '<div><div class="lbl">Revision</div><div class="v">' + esc(m.revision) + (draft ? ' draft' : '') + '</div></div><div><div class="lbl">Dated</div><div class="v">' + esc(A.fmtD(m.updated || A.isoToday())) + '</div></div><div><div class="lbl">Prepared by</div><div class="v">' + esc(m.preparedBy) + '</div></div><div><div class="lbl">Marking</div><div class="v">' + esc(opts.mark || 'None') + '</div></div></div></div></section>');
    if (opts.sections.indexOf('map') >= 0) sec(<MapSheet />);
    if (opts.sections.indexOf('bia') >= 0) sec(<ReportSheet />);
    if (opts.sections.indexOf('analyses') >= 0) A.ANALYSES.forEach((x: string[]) => sec(<AnalysisSheet id={x[0]} />));
    if (opts.sections.indexOf('history') >= 0) {
      const H = (ctx.history || []).slice(0, 25);
      body.push('<section class="rsec"><div class="page"><div class="sheethd"><div class="sn">APPENDIX A</div><h1>Revision history</h1></div>' + (H.length ? H.map((r: Any) => '<div class="rev"><div class="revh"><b>Rev. ' + esc(r.rev) + '</b> · ' + esc(A.fmtD(String(r.date).slice(0, 10))) + (r.by ? ' · ' + esc(r.by) : '') + (r.note ? ' · <i>' + esc(r.note) + '</i>' : '') + '</div>' +
        ((r.changes || []).length ? '<ul class="chg">' + r.changes.slice(0, 30).map((c: string) => '<li>' + esc(c) + '</li>').join('') + '</ul>' : '') + '</div>').join('') : '<p class="mono-muted">No revisions recorded.</p>') + '</div></section>');
    }
  } finally { Object.assign(st, keep); A.bust(); }
  const title = esc((opts.forOrg || m.org) + ' · Continuity Atlas · Rev. ' + m.revision + (draft ? ' draft' : '')), mark = esc(opts.mark || '');
  return '<!DOCTYPE html>\n<html lang="en-GB" data-plate="paper">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + title + '</title>\n' + (await fonts()) + '\n<style>' + ATLAS_CSS + REPORT_CSS + '</style>\n</head>\n<body class="report">\n' +
    '<div class="screen-note">Print or save as PDF from your browser (Cmd+P or Ctrl+P). Landscape and background graphics are set for you.</div>' +
    body.map(b => b.replace(/^<section class="(rsec|rcover[^"]*)">/, x => x + '<div class="rfoot"><span>' + title + '</span><span>' + mark + '</span><span>Generated ' + esc(A.fmtD(A.isoToday())) + '</span></div>')).join('\n') + '\n</body>\n</html>\n';
}

export function ExportDialog({ close, vendor }: { close(): void; vendor?: string }) {
  const ctx = useAA();
  const { A, desktop, saveFile, flash } = ctx;
  const [fmt, setFmt] = useState(() => { const v = vendor === 'report' ? (desktop ? 'pdf' : 'html') : vendor || (desktop ? 'pdf' : 'html'); return !desktop && v === 'pdf' ? 'html' : v; });
  const [secs, setSecs] = useState<string[]>(REPORT_SECTIONS.filter(s => s[2]).map(s => s[0]));
  const [mark, setMark] = useState('Confidential'), [forOrg, setFor] = useState(A.DB.meta.org || '');
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const EXPORTS: [string, [string, string, string?][]][] = [
    ['Report', [['pdf', 'BIA report: PDF', 'desk'], ['html', 'BIA report: print-ready HTML']]],
    ['Register', [['json', 'JSON register (the web atlas loads it)']]],
    ['CSV by kind', A.kinds.map((k: string) => ['csv:' + k, A.labels[k] + ': CSV'])]];
  const rep = fmt === 'pdf' || fmt === 'html';
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const stem = A.fileStem();
    let out: { name: string; text: string; pdf?: boolean; html?: boolean };
    try {
      if (fmt === 'json') out = { name: stem + '.json', text: JSON.stringify(A.webRegister(), null, 2) };
      else if (fmt.indexOf('csv:') === 0) { const k = fmt.slice(4); out = { name: stem + '-' + k + '-register.csv', text: A.kindCSV(k) }; }
      else { if (!secs.length) { setErr('Pick at least one section.'); return; } setBusy(true); out = { name: stem + '-bia-report.' + fmt, text: await buildReport(ctx, { sections: secs, mark: mark.trim(), forOrg: forOrg.trim() }), pdf: fmt === 'pdf', html: fmt !== 'pdf' }; }
    } catch (x) { setBusy(false); setErr('Could not build the export: ' + ((x as Error)?.message || x)); return; }
    try {
      if (out.pdf) flash('Building the PDF…');
      const p = await saveFile(out.name, out.text, { html: out.html, pdf: out.pdf });
      setBusy(false);
      if (!p) { setErr('Export cancelled.'); return; }
      close(); flash(desktop ? (out.pdf ? 'Saved ' + p + '.' : 'Exported to ' + p + (out.html ? '. Opened in your browser: print to save as PDF.' : '.')) : 'Exported ' + p + '.', 'ok');
    } catch (x) { setBusy(false); setErr(out.pdf ? 'PDF failed: ' + x + '. Choose the HTML report instead and print it from your browser.' : 'Export failed: ' + x); }
  };
  return (
    <Modal>
      <div className="mhd"><span className="sn">EXPORT</span><h3>Export, rev. {A.DB.meta.revision}</h3></div>
      <form id="exf" onSubmit={submit}>
        <div className="fg">
          <Fld label="Format" wide={2}><select name="fmt" value={fmt} onChange={e => setFmt(e.target.value)}>{EXPORTS.map(g => <optgroup key={g[0]} label={g[0]}>{g[1].filter(o => o[2] !== 'desk' || desktop).map(o => <option key={o[0]} value={o[0]}>{o[1]}</option>)}</optgroup>)}</select></Fld>
          {rep ? <div className="fl wide"><span>Report sections</span><div className="cks">{REPORT_SECTIONS.map(s => <label key={s[0]} className="ck"><input type="checkbox" checked={secs.indexOf(s[0]) >= 0} onChange={e => setSecs(x => e.target.checked ? x.concat(s[0]) : x.filter(y => y !== s[0]))} /> <span>{s[1]}</span></label>)}</div></div> : null}
          {rep ? <><Fld label="Classification marking" wide={2} hint="printed on every page"><input type="text" value={mark} onChange={e => setMark(e.target.value)} /></Fld>
            <Fld label="Prepared for" wide={2}><input type="text" value={forOrg} onChange={e => setFor(e.target.value)} /></Fld></> : null}
        </div>
        {fmt === 'json' ? <p className="mono-muted">The register in the web atlas's own format: records, reusable choices and the review threshold. The settings block stays here.</p> : null}
        {A.isDirty() ? <p className="bad">You have unsaved changes. The export includes them{rep ? ' and is labelled a draft' : ''}.</p> : null}
        <div className="ferr" id="ferr">{err}</div>
        <div className="macts"><span className="tabsp" /><button className="btn" type="button" onClick={close}>Cancel</button><button className="btn pri" type="submit" disabled={busy}>{busy ? 'Working…' : 'Export'}</button></div>
      </form>
    </Modal>);
}
