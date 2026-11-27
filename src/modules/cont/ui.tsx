// The Continuity Atlas's small renderers, with the kit's shared ones.
import type { ReactNode } from 'react';
import { Lnk, useAA, type Any } from '../kit/ui';
export * from '../kit/ui';

/** sheet numbers: the dependency map first, as every atlas opens on its map */
export const SHEET_NO: Record<string, string> = { map: '01', overview: '02', register: '03', conflicts: '04', tested: '05', plans: '06', people: '07', concentration: '08', sequence: '09',
  impact: '10', tiers: '11', report: '12', incident: '13', revisions: '14' };
export const TAB_NAME: Record<string, string> = { conflicts: 'RTO chains', tested: 'Tested', plans: 'Plans', people: 'Key people', concentration: 'Concentration', sequence: 'Sequence', impact: 'Impact', tiers: 'Tiers' };

export function Page({ n, title, lede, wide, children }: { n: string; title: string; lede?: ReactNode; wide?: boolean; children: ReactNode }) {
  return <div className="page" style={wide ? { maxWidth: 'none' } : undefined}><div className="sheethd"><div className="sn">SHEET {n}</div><h1>{title}</h1>{lede ? <p>{lede}</p> : null}</div>{children}</div>;
}
/** the original's pill: success, warning or plain */
export function Tone({ text, tone }: { text: ReactNode; tone?: string }) {
  return <span className={'tone' + (tone ? ' t-' + tone : '')}>{text}</span>;
}
/** a record by name, its ID muted below, as the original's record cell */
export function Rec({ id }: { id: string }) {
  const { A } = useAA();
  const r = A.obj(id);
  if (!r) return <span className="bad">{id} (missing)</span>;
  return <span className="reccell"><Lnk id={id} text={r.name} /><span className="mono-muted">{id}</span></span>;
}
export function Recs({ ids, none }: { ids: string[]; none?: ReactNode }) {
  const { A } = useAA();
  if (!ids.length) return <span className="mono-muted">{none ?? '·'}</span>;
  return <span className="recs">{ids.map((id, k) => <span key={id}>{k ? ', ' : ''}<Lnk id={id} text={A.obj(id) ? A.obj(id).name : id} /></span>)}</span>;
}
/** the original's coverage bar */
export function Progress({ value, label }: { value: number; label?: string }) {
  const v = Math.max(0, Math.min(100, value || 0));
  return <span className="prog" data-tip={label}><i style={{ width: v + '%' }} /></span>;
}
export const H = ({ n }: { n: number | null }) => { const { A } = useAA(); return <span className="nw">{A.hoursText(n)}</span>; };
export type { Any };
