// The Continuity Atlas inside The Atlas Series: the web atlas's business impact analysis
// register, its eight analyses, BIA report and incident recovery, one for one, in the atlas
// family's sheets, with the dependency map up front. Processes, applications, data, vendors,
// sites and key people are shared with the other atlases through the spine.
import { createContAtlas } from './engine';
import './atlas.generated.css';
import { MapSheet } from './Charts';
import { Dossier } from './Dossier';
import { AcceptForm, RecordForm } from './Forms';
import { ImportDialog } from './Import';
import { IncidentSheet } from './Incident';
import { ExportDialog } from './Report';
import { SettingsSheet } from './Settings';
import { analysisSheets, OverviewSheet, RegisterSheet, ReportSheet } from './Sheets';
import { DataSheet, RevisionsSheet } from './Store';
import { Shell, type AtlasConfig, type ShellProps } from '../kit/Shell';
import { SHEET_NO, TAB_NAME, useAA, type Any } from './ui';

function Filters({ set }: { set(k: string, v: Any): void }) {
  const { A, st } = useAA();
  return <>
    <label>Kind <select id="fkind" value={st.kind || 'process'} onChange={e => set('kind', e.target.value)}>{A.kinds.map((k: string) => <option key={k} value={k}>{A.labels[k]}</option>)}</select></label>
    <label>Tier <input id="ftier" list="ftiers" placeholder="All tiers" value={st.tier || ''} onChange={e => set('tier', e.target.value)} style={{ width: 90 }} /><datalist id="ftiers">{A.choices('tier').map((t: string) => <option key={t} value={t} />)}</datalist></label>
  </>;
}

export const contAtlas: AtlasConfig = {
  id: 'cont', dom: 'cont', create: (reg: unknown) => createContAtlas(reg), plateKey: 'contatlas.plate',
  views: ([['map', 'Map'], ['overview', 'Overview'], ['register', 'Register'], ...Object.keys(TAB_NAME).map(k => [k, TAB_NAME[k]]), ['report', 'BIA report'], ['incident', 'Incident'], ['revisions', 'Revisions']] as [string, string][])
    .map(v => [v[0], SHEET_NO[v[0]], v[1]] as [string, string, string]).concat([['settings', 'S', 'Settings'], ['data', 'A', 'Data']]),
  lbl: 'Client', sub: 'business impact and recovery',
  kpis: A => {
    const K = A.kpiData(), a = K.a;
    return [
      ['proc', 'Processes', K.P, a.critical.length + ' critical', false, 'Business processes in the register, and how many are critical'],
      ['conf', 'RTO conflicts', a.conflicts.length, K.conflictProcesses + ' processes', a.conflicts.length > 0, 'Dependencies, direct or further down, that cannot recover inside the process RTO'],
      ['test', 'Tested', K.testedPct, '%', K.testedPct < 100, a.tested + ' of ' + K.P + ' processes have a passed exercise with an achieved time'],
      ['exc', 'Over RTO in test', K.exceeded, 'processes', K.exceeded > 0, 'Processes whose best passed exercise took longer than the declared RTO'],
      ['plan', 'Plan coverage', K.planPct, '%', K.planPct < 100, a.covered + ' of ' + K.P + ' processes sit in a recovery plan\'s scope'],
      ['rev', 'Plans to review', K.review.length, 'of ' + a.plans.length, K.review.length > 0, 'Plans unreviewed, stale (over ' + A.DB.reviewDays + ' days) or never exercised'],
      ['kp', 'Key-person risks', a.keyPeople.length, 'roles', a.keyPeople.length > 0, 'Roles with no named backup that a critical process depends on']];
  },
  kpi: (A, k) => { if (k === 'proc') A.st.kind = 'process'; return ({ proc: 'register', conf: 'conflicts', test: 'tested', exc: 'tested', plan: 'tiers', rev: 'plans', kp: 'people' } as Record<string, string>)[k] || 'register'; },
  clearFilters: st => { st.q = ''; st.tier = ''; st.critical = false; st.flag = false; },
  Filters,
  count: A => { const k = A.st.kind || 'process', n = A.recs(k).length, v = A.visible(k).length; return (v === n ? n : v + ' of ' + n) + ' ' + A.labels[k].toLowerCase(); },
  addKinds: [['process', 'Business process'], ['application', 'Application'], ['data', 'Data asset'], ['vendor', 'Vendor'], ['site', 'Site'], ['network', 'Network link'], ['role', 'Key role or person'], ['plan', 'Recovery plan'], ['exercise', 'Exercise']],
  importLabel: 'Import', findHint: 'name, ID, owner or reference', flag: ['critical', 'Critical processes only'],
  noFilter: ['overview', 'conflicts', 'tested', 'plans', 'people', 'concentration', 'sequence', 'impact', 'tiers', 'report', 'incident', 'map'],
  sheets: { map: MapSheet, overview: OverviewSheet, register: RegisterSheet, ...analysisSheets, report: ReportSheet, incident: IncidentSheet, revisions: RevisionsSheet, settings: SettingsSheet, data: DataSheet },
  Dossier, RecordForm, AcceptForm, ImportDialog, ExportDialog
};

export function ContModule(p: ShellProps) { return <Shell cfg={contAtlas} {...p} />; }
