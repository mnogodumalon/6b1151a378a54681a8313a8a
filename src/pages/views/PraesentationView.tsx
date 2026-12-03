/**
 * src/pages/views/PraesentationView.tsx — „Raumanzeige“ for the screen in the house.
 * ROUTE #/ansicht/praesentation (bare, no sign-in chrome). LIVE: re-reads every 60 s via useLiveRecords.
 * Shows per room: photo, m², Bestuhlung, Ausstattung, Veranstaltungsarten and the next bookings WITHOUT names.
 */
import { format, parseISO } from 'date-fns';
import { IconDoor } from '@tabler/icons-react';
import { useLiveRecords } from '@/hooks/useLiveRecords';
import { useClock } from '@/lib/polish';
import { tx, dateFnsLocale } from '@/i18n';
import { countOf } from '@/config/plan';
import { lookupKey, displayMultiLookup } from '@/lib/formatters';
import { extractRecordId } from '@/services/livingAppsService';
import { RaumBuchenQr } from '@/components/widgets/JoinQr';

export default function PraesentationView() {
  const raeume = useLiveRecords('raeume', { intervalMs: 60000 });
  const buchungen = useLiveRecords('buchungen', { intervalMs: 60000 });
  const clock = useClock();
  const nowKey = format(clock, "yyyy-MM-dd'T'HH:mm");
  const loc = { locale: dateFnsLocale() };
  const failed = (raeume.error && raeume.records.length === 0) || (buchungen.error && buchungen.records.length === 0);
  const stale = raeume.stale || buchungen.stale;

  const slot = (s?: string, e?: string) => {
    if (!s) return '—';
    const a = parseISO(s);
    return `${format(a, 'EEE d. MMM', loc)}, ${format(a, 'HH:mm')}${e ? `–${format(parseISO(e), 'HH:mm')}` : ''}`;
  };

  return (
    <main className="min-h-dvh bg-background p-[3vh] text-foreground">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-semibold" style={{ fontSize: 'clamp(2rem, 4.5vh, 4.5rem)' }}>{tx('Räume im Bürgerhaus')}</h1>
        <div className="flex items-center gap-6" style={{ fontSize: 'clamp(1.25rem, 2.2vh, 2.25rem)' }}>
          <span className={stale ? 'text-destructive' : 'text-emerald-600'}>● {stale ? tx('Verbindung unterbrochen') : tx('Live')}</span>
          <span className="text-muted-foreground">{countOf('raeume', raeume.records.length, tx('Räume'))}</span>
          <span className="tabular-nums">{format(clock, 'HH:mm')}</span>
        </div>
      </header>

      {failed && (
        <p role="alert" data-live-error className="mt-6 text-destructive" style={{ fontSize: 'clamp(1.5rem, 2.8vh, 3rem)' }}>
          {raeume.unauthorized || buchungen.unauthorized ?tx('Bitte melde dich an, um diese Ansicht zu sehen.') : tx('Die Daten konnten nicht geladen werden.')}
        </p>
      )}

      <div className="mt-[3vh] grid gap-[2.5vh] md:grid-cols-2 xl:grid-cols-3">
        {raeume.records.map(r => {
          const next = buchungen.records
            .filter(b => extractRecordId(b.fields.raum) === r.record_id
              && lookupKey(b.fields.status) !== 'abgesagt'
              && (b.fields.ende ?? b.fields.beginn ?? '') >= nowKey)
            .sort((a, b) => (a.fields.beginn ?? '').localeCompare(b.fields.beginn ?? ''))
            .slice(0, 4);
          return (
            <section key={r.record_id} className="flex flex-col overflow-hidden rounded-[27px] bg-card shadow-lg">
              {r.fields.foto
                ? <img src={r.fields.foto} alt="" className="h-[22vh] w-full object-cover" />
                : <div className="flex h-[22vh] items-center justify-center bg-muted"><IconDoor size={64} className="text-muted-foreground" /></div>}
              <div className="space-y-2 p-5">
                <h2 className="font-semibold" style={{ fontSize: 'clamp(1.75rem, 3.4vh, 3.5rem)' }}>{r.fields.bezeichnung?.label}</h2>
                <p style={{ fontSize: 'clamp(1.25rem, 2.2vh, 2.25rem)' }}>
                  {r.fields.groesse_qm != null && <span>{r.fields.groesse_qm} m²</span>}
                  {r.fields.bestuhlung && <span className="text-muted-foreground"> · {r.fields.bestuhlung.label}</span>}
                </p>
                <p className="text-muted-foreground" style={{ fontSize: 'clamp(1.25rem, 2.2vh, 2.25rem)' }}>{displayMultiLookup(r.fields.ausstattung)}</p>
                <p style={{ fontSize: 'clamp(1.25rem, 2.2vh, 2.25rem)' }}>{displayMultiLookup(r.fields.veranstaltungsarten)}</p>
                <div className="border-t border-border pt-3" style={{ fontSize: 'clamp(1.25rem, 2.2vh, 2.25rem)' }}>
                  <div className="font-medium">{tx('Nächste Belegungen')}</div>
                  {next.length === 0
                    ? <div className="text-emerald-600">{tx('Frei')}</div>
                    : next.map(b => <div key={b.record_id} className="tabular-nums text-muted-foreground">{slot(b.fields.beginn, b.fields.ende)}</div>)}
                </div>
              </div>
            </section>
          );
        })}
      </div>

      <footer className="mt-[3vh] flex items-center gap-6" style={{ fontSize: 'clamp(1.25rem, 2.2vh, 2.25rem)' }}>
        <RaumBuchenQr />
        <span className="text-muted-foreground">{tx('Raum online buchen')}</span>
      </footer>
    </main>
  );
}
