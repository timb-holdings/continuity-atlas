// Sheet A, register data, and Sheet 14, revisions: the kit's, with this atlas's schema.
// A register saved by the web atlas has no settings block; it takes this one's.
import { DataSheet as KitData, RevisionsSheet as KitRevisions } from '../app/Store';
import { useAA } from './ui';

function Schema() {
  const { A } = useAA();
  return (
    <dl>
      <dt>meta</dt><dd><code>title</code>, <code>org</code>, <code>preparedBy</code>, <code>note</code>. The web atlas's own files have none; this one is kept when one is loaded.</dd>
      <dt>schemaVersion</dt><dd>Always <code>1</code>.</dd>
      <dt>records[]</dt><dd><code>id</code> (a kind's prefix and a number: {A.kinds.map((k: string) => A.prefixes[k] + '001').join(', ')}), <code>kind</code> ({A.kinds.join(', ')}), <code>name</code>, <code>owner</code>, <code>description</code>, <code>externalRefs</code>, <code>dependencies[]</code> and <code>scope[]</code> (record IDs).</dd>
      <dt className="sub">Business processes</dt><dd><code>tier</code>, <code>critical</code>, <code>rto</code>, <code>rpo</code>, <code>mtpd</code> (hours), <code>mbco</code>, <code>impacts</code> {'{dimension: [1h, 4h, 24h, 72h, 1 week]}'}, each 0 to 5, for {A.dimensions.join(', ')}.</dd>
      <dt className="sub">Dependencies</dt><dd><code>recovery</code> (achievable hours); a vendor's <code>sla</code> (contracted hours); a role's <code>backup</code>.</dd>
      <dt className="sub">Plans and exercises</dt><dd>A plan's <code>strategy</code>, <code>version</code>, <code>reviewed</code> (YYYY-MM-DD) and process <code>scope</code>; an exercise's <code>date</code>, <code>type</code>, <code>result</code>, <code>findings</code>, <code>actual</code> (achieved hours) and <code>scope</code>.</dd>
      <dt>vocabulary, reviewDays, sample, updatedAt</dt><dd>The reusable choices each field offers, the plan review threshold in days, whether this is the example register, and when it last changed.</dd>
      <dt>Links</dt><dd>Every dependency and scope entry must name a record the register holds.</dd>
    </dl>);
}

export function DataSheet() {
  const { A } = useAA();
  const decode = async (t: string) => { const o = JSON.parse(t); if (o && typeof o === 'object' && !o.meta) o.meta = A.clone(A.DB.meta); return JSON.stringify(o); };
  return <KitData schema={<Schema />} title="Choose a Continuity Atlas register" decode={decode}
    summary={D => A.plural(D.records.filter((r: { kind: string }) => r.kind === 'process').length, 'business process', 'business processes') + ', ' + A.plural(D.records.length, 'record') + ' in all'} />;
}
export const RevisionsSheet = () => <KitRevisions n="14" />;
