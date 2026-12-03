// layout-opt-out: none — composed via DashboardGrid (variant wide: Raum×Zeit-Board braucht die volle Breite)
import { useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { IconCalendarPlus, IconDoor, IconPresentation, IconRulerMeasure, IconArmchair } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { flowActionFor, countOf, viewHref } from '@/config/plan';
import type { Buchungen } from '@/types/app';
import { formatCurrency, lookupKey, displayMultiLookup, displayLookup } from '@/lib/formatters';
import { useClock, gruss, namen } from '@/lib/polish';
import { tx, appLabel, dateFnsLocale } from '@/i18n';
import { extractRecordId } from '@/services/livingAppsService';
import { Button } from '@/components/ui/button';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { ResourceTimeline, type ResourceEvent, type ResourceGroup } from '@/components/widgets/ResourceTimeline';

type Filter = 'anfragen' | 'zahlung' | 'kommend';

function span(b: Buchungen): string {
  const loc = { locale: dateFnsLocale() };
  if (!b.fields.beginn) return '—';
  const s = parseISO(b.fields.beginn);
  const day = format(s, 'EEE d. MMM', loc);
  const from = format(s, 'HH:mm');
  const to = b.fields.ende ? format(parseISO(b.fields.ende), 'HH:mm') : '';
  return to ? `${day}, ${from}–${to}` : `${day}, ${from}`;
}

function who(b: Buchungen): string {
  return b.fields.verein || [b.fields.vorname, b.fields.nachname].filter(Boolean).join(' ') || '—';
}

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { raeume, buchungen } = data;
  const clock = useClock();
  const crud = useEntityCrud(data, {
    footer: (top) => {
      if (top.type !== 'buchungen') return undefined;
      const st = lookupKey(top.record.fields.status);
      const id = top.record.record_id;
      const go = st === 'angefragt'
        ? flowActionFor('buchungen', 'status', id, 'bestaetigt')
        : st === 'bestaetigt' ? flowActionFor('buchungen', 'status', id, 'abgesagt') : null;
      if (!go) return undefined;
      return { label: st === 'angefragt' ? tx('Buchung bestätigen') : tx('Buchung absagen'), onClick: go };
    },
  });
  const enrichedBuchungen = crud.enriched.buchungen;
  const [filter, setFilter] = useState<Filter>('anfragen');

  const nowKey = format(clock, "yyyy-MM-dd'T'HH:mm");

  const active = useMemo(() => buchungen.filter(b => lookupKey(b.fields.status) !== 'abgesagt'), [buchungen]);
  const byBeginn = (a: Buchungen, b: Buchungen) => (a.fields.beginn ?? '').localeCompare(b.fields.beginn ?? '');
  const anfragen = useMemo(() => buchungen.filter(b => lookupKey(b.fields.status) === 'angefragt').sort(byBeginn), [buchungen]);
  const zahlung = useMemo(() => active.filter(b => {
    const z = lookupKey(b.fields.zahlungsstatus);
    return z === 'offen' || z === 'fehlgeschlagen';
  }).sort(byBeginn), [active]);
  const kommend = useMemo(() => buchungen
    .filter(b => lookupKey(b.fields.status) === 'bestaetigt' && (b.fields.ende ?? b.fields.beginn ?? '') >= nowKey)
    .sort(byBeginn), [buchungen, nowKey]);
  const failed = zahlung.filter(b => lookupKey(b.fields.zahlungsstatus) === 'fehlgeschlagen').length;
  const offenSumme = zahlung.reduce((s, b) => s + (b.fields.mietpreis ?? 0), 0);

  const groups = useMemo<ResourceGroup[]>(
    () => raeume.map(r => ({ key: r.record_id, label: r.fields.bezeichnung?.label ?? r.record_id })),
    [raeume],
  );
  const events = useMemo<ResourceEvent[]>(() => active.filter(b => b.fields.beginn).map(b => ({
    id: `buchung:${b.record_id}`,
    start: b.fields.beginn!.slice(0, 16),
    end: b.fields.ende?.slice(0, 16),
    title: who(b),
    subtitle: span(b),
    tone: lookupKey(b.fields.status) === 'angefragt' ? 'warning' : 'primary',
    group: extractRecordId(b.fields.raum) ?? '',
  })), [active]);

  const openBuchung = (id: string) => {
    const r = buchungen.find(x => x.record_id === id);
    if (r) crud.buchungen.openDetail(r);
  };

  const listed = filter === 'anfragen' ? anfragen : filter === 'zahlung' ? zahlung : kommend;
  const raumName = (b: Buchungen) => enrichedBuchungen.find(e => e.record_id === b.record_id)?.raumName
    || raeume.find(r => r.record_id === extractRecordId(b.fields.raum))?.fields.bezeichnung?.label || '';
  const listTitle = filter === 'anfragen' ? tx('Neue Anfragen prüfen') : filter === 'zahlung' ? tx('Zahlung offen oder fehlgeschlagen') : tx('Kommende bestätigte Buchungen');

  const nextAnfrage = anfragen[0];
  const context = anfragen.length > 0
    ? tx`${namen(anfragen.map(b => who(b)))} warten auf deine Bestätigung — ${countOf('buchungen', anfragen.length, appLabel('buchungen'))} angefragt.`
    : kommend.length > 0
      ? tx`Keine offenen Anfragen. Als Nächstes kommt ${who(kommend[0])} — ${span(kommend[0])}.`
      : tx`Keine offenen Anfragen und keine kommenden Buchungen.`;

  const upcomingFor = (roomId: string) => active
    .filter(b => extractRecordId(b.fields.raum) === roomId && (b.fields.ende ?? b.fields.beginn ?? '') >= nowKey)
    .sort(byBeginn).slice(0, 3);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{context}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <a href={viewHref('praesentation')}><IconPresentation size={16} className="shrink-0" />{tx('Raumanzeige öffnen')}</a>
          </Button>
          {crud.raeume.canWrite && (
            <Button variant="outline" size="sm" onClick={() => crud.raeume.openCreate({})}>
              <IconDoor size={16} className="shrink-0" />{tx('Raum anlegen')}
            </Button>
          )}
          <Button asChild size="sm">
            <a href="#/intents/buchung-erfassen"><IconCalendarPlus size={16} className="shrink-0" />{tx('Buchung erfassen')}</a>
          </Button>
        </div>
      </div>

      <DashboardGrid
        variant="wide"
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Neue Anfragen')} value={anfragen.length}
              tone={anfragen.length > 0 ? 'warning' : 'default'}
              onClick={() => setFilter('anfragen')} active={filter === 'anfragen'}
            />
            <StatStripItem
              title={tx('Zahlung offen')} value={zahlung.length > 0 ? `${zahlung.length} · ${formatCurrency(offenSumme)}` : tx('Alles bezahlt')}
              tone={failed > 0 ? 'destructive' : 'default'}
              onClick={() => setFilter('zahlung')} active={filter === 'zahlung'}
            />
            <StatStripItem
              title={tx('Kommend bestätigt')} value={kommend.length}
              tone="primary"
              onClick={() => setFilter('kommend')} active={filter === 'kommend'}
            />
          </StatStrip>
        }
        primary={
          <ResourceTimeline
            events={events}
            groups={groups}
            axis="day"
            defaultRange="week"
            locale={dateFnsLocale()}
            onEventClick={ev => openBuchung(ev.id.split(':')[1] ?? '')}
            onEmptyClick={crud.buchungen.canWrite ? (date, group) => {
              crud.buchungen.openCreate({
                raum: group,
                beginn: format(date, "yyyy-MM-dd'T'HH:mm"),
                status: 'angefragt',
                zahlungsstatus: 'offen',
              });
            } : undefined}
          />
        }
        aside={
          <>
            <WorkList
              title={listTitle}
              max={6}
              items={listed.map(b => {
                const st = lookupKey(b.fields.status);
                const pay = lookupKey(b.fields.zahlungsstatus);
                const go = filter === 'anfragen' ? flowActionFor('buchungen', 'status', b.record_id, 'bestaetigt') : null;
                return {
                  id: b.record_id,
                  title: who(b),
                  secondLine: (
                    <>
                      <span className={pay === 'fehlgeschlagen' ? 'font-medium text-destructive' : st === 'angefragt' ? 'font-medium text-amber-600' : 'font-medium text-foreground'}>
                        {filter === 'zahlung' ? displayLookup(b.fields.zahlungsstatus) : displayLookup(b.fields.status)}
                      </span>
                      <span className="text-muted-foreground"> · {raumName(b)} · {span(b)}{b.fields.mietpreis != null ? ` · ${formatCurrency(b.fields.mietpreis)}` : ''}</span>
                    </>
                  ),
                  action: go ? { label: tx('✓ Bestätigen'), onClick: go } : undefined,
                };
              })}
              onItemClick={openBuchung}
              empty={{
                text: filter === 'anfragen'
                  ? (kommend[0] ? tx`Keine offenen Anfragen — nächste Buchung: ${who(kommend[0])}, ${span(kommend[0])}` : tx('Keine offenen Anfragen'))
                  : filter === 'zahlung' ? tx('Alle Zahlungen sind beglichen') : tx('Keine kommenden bestätigten Buchungen'),
              }}
            />
            <div className="overflow-hidden rounded-[27px] bg-card p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold">{tx('Raumanzeige')}</h2>
                <span className="text-xs text-muted-foreground">{tx('Belegung ohne Namen')}</span>
              </div>
              {raeume.length === 0 && <p className="text-sm text-muted-foreground">{tx('Noch kein Raum angelegt.')}</p>}
              <div className="space-y-3">
                {raeume.map(r => {
                  const next = upcomingFor(r.record_id);
                  return (
                    <button
                      key={r.record_id} type="button" onClick={() => crud.raeume.openDetail(r)}
                      className="flex w-full min-w-0 gap-3 rounded-xl border border-border p-2 text-left hover:bg-muted"
                    >
                      {r.fields.foto
                        ? <img src={r.fields.foto} alt="" className="h-16 w-20 shrink-0 rounded-lg object-cover" />
                        : <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-lg bg-muted"><IconDoor size={24} className="text-muted-foreground" /></div>}
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="truncate text-sm font-medium">{r.fields.bezeichnung?.label}</div>
                        <div className="flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                          {r.fields.groesse_qm != null && <span className="inline-flex items-center gap-1"><IconRulerMeasure size={12} />{r.fields.groesse_qm} m²</span>}
                          {r.fields.bestuhlung && <span className="inline-flex items-center gap-1"><IconArmchair size={12} />{r.fields.bestuhlung.label}</span>}
                        </div>
                        <div className="truncate text-xs text-muted-foreground">{displayMultiLookup(r.fields.ausstattung)}</div>
                        <div className="truncate text-xs">
                          {next.length === 0
                            ? <span className="text-emerald-600">{tx('Frei')}</span>
                            : <span>{tx('Belegt')}: {next.map(b => span(b)).join(' · ')}</span>}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        }
      />
      {crud.surfaces}
    </div>
  );
}
