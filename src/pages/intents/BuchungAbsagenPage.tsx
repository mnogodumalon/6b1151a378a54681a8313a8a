/**
 * Buchung absagen — 2-Schritt-Wizard.
 * Steps: 1) Angefragte oder bestätigte Buchung wählen → 2) Absage bestätigen (Prüfen & absagen).
 * Reads: buchungen (raum, beginn, ende, vorname, nachname, verein, zahlungsstatus). Writes: buchungen (status = abgesagt, updateBuchungenEntry via Hook).
 * Composes: IntentWizardShell, EntitySelectStep, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldLookup, fieldDate } from '@/lib/journey';
import { useBuchungAbsagenFlow } from '@/lib/journey/flows/BuchungAbsagen';
import { tx } from '@/i18n';

function when(iso: string | null): string {
  if (!iso) return '—';
  try {
    return format(parseISO(iso), 'dd.MM.yyyy HH:mm');
  } catch {
    return iso;
  }
}

export default function BuchungAbsagenPage() {
  const [step, setStep] = useState(1);
  const flow = useBuchungAbsagenFlow({
    steps: { buchungen: 1 },
    where: {
      buchungen: r => fieldLookup(r, 'status')?.key !== 'abgesagt',
    },
    items: {
      buchungen: (b, ctx) => {
        const name = `${fieldText(b, 'vorname')} ${fieldText(b, 'nachname')}`.trim();
        const verein = fieldText(b, 'verein');
        const raum = ctx.ref('raum') ?? tx('Ohne Raum');
        const von = when(fieldDate(b, 'beginn'));
        const bis = when(fieldDate(b, 'ende'));
        const status = fieldLookup(b, 'status');
        return {
          id: b.id,
          title: verein ? `${name} · ${verein}` : name || tx('Ohne Namen'),
          subtitle: tx`${raum}: ${von} – ${bis}`,
          status: status ?? undefined,
        };
      },
    },
  });

  const pickedId = flow.pick('buchungen').selectedId;
  const picked = pickedId ? flow.picks.buchungen.recordOf(pickedId) : undefined;

  const items = picked
    ? [
        {
          key: 'frei',
          label: tx('Wird wieder frei'),
          value: tx`${flow.picks.buchungen.refLabel(picked, 'raum') ?? tx('Raum')}: ${when(fieldDate(picked, 'beginn'))} – ${when(fieldDate(picked, 'ende'))}`,
        },
        {
          key: 'neuer-status',
          label: tx('Neuer Status'),
          value: tx('Abgesagt'),
        },
      ]
    : [];

  return (
    <IntentWizardShell
      title={tx('Buchung absagen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Eine Buchung absagen und den Zeitraum für den Raum wieder freigeben.'),
        needs: [tx('Name oder Verein der buchenden Person')],
      }}
    >
      <WizardStep label={tx('Buchung')} description={tx('Welche angefragte oder bestätigte Buchung soll abgesagt werden?')}>
        <EntitySelectStep
          {...flow.picks.buchungen.select}
          {...flow.pick('buchungen')}
          avatar="initials"
          searchPlaceholder={tx('Name oder Verein …')}
          emptyText={tx('Es gibt keine angefragte oder bestätigte Buchung, die abgesagt werden kann.')}
        />
      </WizardStep>
      <WizardStep label={tx('Prüfen')} description={tx('Prüfe die Absage, bevor du sie bestätigst.')}>
        {!pickedId ? (
          <StepNav onBack={() => setStep(1)} nextDisabled>
            {tx('Dieser Schritt braucht die Auswahl aus Schritt 1.')}
          </StepNav>
        ) : (
          !flow.submit.done && (
            <SummaryStep
              forms={flow.formList}
              submit={flow.submit}
              items={items}
              confirmLabel={tx('Buchung absagen')}
              whatHappensNext={tx('Die Buchung wird als abgesagt markiert und der Zeitraum ist für den Raum wieder frei.')}
            />
          )
        )}
      </WizardStep>
      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          undo={flow.undo}
          title={tx('Buchung abgesagt')}
          restartLabel={tx('Weitere Buchung absagen')}
          whatHappensNext={tx('Der Zeitraum ist für den Raum wieder frei.')}
          next={[
            { label: tx('Buchung bestätigen'), href: '#/intents/buchung-bestaetigen' },
            { label: tx('Buchung erfassen'), href: '#/intents/buchung-erfassen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
