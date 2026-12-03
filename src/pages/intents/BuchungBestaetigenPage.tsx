/**
 * Buchung bestätigen — 3-Schritt-Wizard.
 * Steps: 1) Angefragte Buchung auswählen → 2) Raum, Zeitraum, Mieter und Zahlungsstatus prüfen → 3) Bestätigen.
 * Reads: buchungen (nur Status „angefragt"), Raumname über die Referenz. Writes: buchungen (status = bestaetigt, Update).
 * Composes: IntentWizardShell, EntitySelectStep, StepNav, SummaryStep, SuccessStep, StatusBadge.
 */
import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { IconAlertTriangle } from '@tabler/icons-react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { StatusBadge } from '@/components/blocks/StatusBadge';
import { fieldText, fieldDate, fieldNumber, fieldLookup } from '@/lib/journey';
import { useBuchungBestaetigenFlow } from '@/lib/journey/flows/BuchungBestaetigen';
import { formatCurrency } from '@/lib/formatters';
import { tx } from '@/i18n';

function fmtDateTime(iso: string | null): string {
  if (!iso) return '—';
  try {
    return format(parseISO(iso), 'dd.MM.yyyy HH:mm');
  } catch {
    return iso;
  }
}

function personOf(r: Parameters<typeof fieldText>[0]): string {
  return `${fieldText(r, 'vorname')} ${fieldText(r, 'nachname')}`.trim();
}

export default function BuchungBestaetigenPage() {
  const [step, setStep] = useState(1);
  const flow = useBuchungBestaetigenFlow({
    steps: { buchungen: 1 },
    items: {
      buchungen: (r, ctx) => ({
        id: r.id,
        title: personOf(r) || tx('Ohne Namen'),
        subtitle: [ctx.ref('raum'), fmtDateTime(fieldDate(r, 'beginn')), fieldText(r, 'verein')]
          .filter(Boolean)
          .join(' · '),
      }),
    },
  });

  const pick = flow.pick('buchungen');
  const selectedId = pick.selectedId as string | null | undefined;
  const record = selectedId ? flow.picks.buchungen.recordOf(selectedId) : undefined;
  const zahlung = record ? fieldLookup(record, 'zahlungsstatus') : null;
  const zahlungOffen = !!record && zahlung?.key !== 'bezahlt';
  const preis = record ? fieldNumber(record, 'mietpreis') : null;

  const rows: Array<{ label: string; value: string }> = record
    ? [
        { label: tx('Raum'), value: flow.picks.buchungen.refLabel(record, 'raum') ?? '—' },
        { label: tx('Beginn'), value: fmtDateTime(fieldDate(record, 'beginn')) },
        { label: tx('Ende'), value: fmtDateTime(fieldDate(record, 'ende')) },
        { label: tx('Mieter'), value: personOf(record) || '—' },
        { label: tx('Verein'), value: fieldText(record, 'verein') || '—' },
        { label: tx('Mietpreis'), value: preis != null ? formatCurrency(preis) : '—' },
      ]
    : [];

  return (
    <IntentWizardShell
      title={tx('Buchung bestätigen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Eine angefragte Buchung prüfen und verbindlich bestätigen.'),
        needs: [tx('Die angefragte Buchung')],
      }}
    >
      <WizardStep label={tx('Buchung')} description={tx('Welche angefragte Buchung möchtest du bestätigen?')}>
        <EntitySelectStep
          {...flow.picks.buchungen.select}
          {...pick}
          searchPlaceholder={tx('Name oder Verein suchen …')}
          emptyText={tx('Es gibt aktuell keine angefragten Buchungen.')}
        />
      </WizardStep>

      <WizardStep
        label={tx('Prüfen')}
        heading={tx('Angaben prüfen')}
        description={tx('Raum, Zeitraum, Mieter und Zahlungsstatus auf einen Blick.')}
      >
        {record ? (
          <div className="space-y-4">
            <dl className="grid grid-cols-1 gap-3 overflow-hidden rounded-2xl border border-border bg-card p-4 sm:grid-cols-2">
              {rows.map(r => (
                <div key={r.label} className="min-w-0">
                  <dt className="text-xs text-muted-foreground">{r.label}</dt>
                  <dd className="truncate text-sm font-medium text-foreground">{r.value}</dd>
                </div>
              ))}
              <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">{tx('Zahlungsstatus')}</dt>
                <dd className="mt-0.5">
                  <StatusBadge statusKey={zahlung?.key} label={zahlung?.label ?? tx('Unbekannt')} />
                </dd>
              </div>
            </dl>
            {zahlungOffen && (
              <div className="flex items-start gap-2 rounded-xl bg-amber-100 p-3 text-sm text-amber-800">
                <IconAlertTriangle size={18} className="mt-0.5 shrink-0" />
                <span>{tx('Die Zahlung ist noch nicht als bezahlt verbucht. Du kannst trotzdem bestätigen.')}</span>
              </div>
            )}
            <StepNav onBack={() => setStep(1)} onNext={() => flow.validateStep(2)} nextStepLabel={tx('Bestätigen')} />
          </div>
        ) : (
          <StepNav onBack={() => setStep(1)} nextDisabled>
            {tx('Dieser Schritt braucht die Auswahl aus Schritt 1.')}
          </StepNav>
        )}
      </WizardStep>

      <WizardStep label={tx('Bestätigen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[{ key: 'neuer_status', label: tx('Neuer Status'), value: tx('Bestätigt') }]}
            whatHappensNext={tx('Die Buchung gilt danach als bestätigt und der Raum ist im Zeitraum belegt.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          undo={flow.undo}
          actions={{ copy: false, print: false }}
          next={[
            { label: tx('Weitere Buchung bestätigen'), onClick: () => { flow.reset(); setStep(1); } },
            { label: tx('Buchung absagen'), href: '#/intents/buchung-absagen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
