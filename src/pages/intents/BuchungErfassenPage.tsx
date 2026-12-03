/**
 * Buchung erfassen — 5-Schritt-Wizard für telefonisch oder persönlich eingegangene Raumbuchungen.
 * Steps: 1) Raum wählen → 2) Beginn & Ende → 3) Mietdauer → 4) Kontaktdaten & Anlass → 5) Überschneidung prüfen & speichern.
 * Reads: raeume (Auswahl), buchungen (Belegung des Raums). Writes: buchungen (status/zahlungsstatus vom Plan gesetzt).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useEffect, useState } from 'react';
import { differenceInMinutes, parseISO } from 'date-fns';
import { IconAlertTriangle, IconCircleCheck } from '@tabler/icons-react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import {
  fieldLookup,
  fieldNumber,
  fieldText,
  occupancyFor,
  periodIsFree,
  useOccupancy,
} from '@/lib/journey';
import { useBuchungErfassenFlow } from '@/lib/journey/flows/BuchungErfassen';
import { tx } from '@/i18n';

export default function BuchungErfassenPage() {
  const [step, setStep] = useState(1);
  const flow = useBuchungErfassenFlow({
    steps: {
      raum: 1,
      beginn: 2,
      ende: 2,
      mietdauer_stunden: 3,
      vorname: 4,
      nachname: 4,
      verein: 4,
      vereins_webseite: 4,
      email: 4,
      telefon: 4,
      anlass: 4,
    },
    items: {
      raum: r => ({
        id: r.id,
        title: fieldLookup(r, 'bezeichnung')?.label ?? tx('Raum'),
        subtitle: [
          fieldNumber(r, 'groesse_qm') != null ? `${fieldNumber(r, 'groesse_qm')} m²` : '',
          fieldLookup(r, 'bestuhlung')?.label ?? '',
        ].filter(Boolean).join(' · '),
        stats: [{ label: tx('Stundensatz'), value: `${fieldNumber(r, 'stundensatz') ?? '—'} €` }],
      }),
    },
  });
  const f = flow.forms.buchungen;

  const raumId = (f.get('raum') as string | undefined) || null;
  const beginn = (f.get('beginn') as string | undefined) || null;
  const ende = (f.get('ende') as string | undefined) || null;

  const belegung = useOccupancy(flow.port, 'buchungen', { resource: raumId });
  const taken = occupancyFor('buchungen', belegung.records, { resource: raumId, times: true });
  const rangeKnown = Boolean(raumId && beginn && ende && ende > beginn);
  const free = rangeKnown ? periodIsFree(beginn, ende, taken) : null;

  const minutes = beginn && ende ? differenceInMinutes(parseISO(ende), parseISO(beginn)) : 0;
  const hours = minutes > 0 ? Math.round((minutes / 60) * 100) / 100 : null;

  useEffect(() => {
    if (hours != null) f.prefill('mietdauer_stunden', String(hours));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hours]);

  const raumRecord = raumId ? flow.picks.raum.recordOf(raumId) : undefined;
  const rate = raumRecord ? fieldNumber(raumRecord, 'stundensatz') : null;
  const dauer = Number(String(f.get('mietdauer_stunden') ?? '').replace(',', '.'));
  const preis = rate != null && dauer > 0 ? rate * dauer : null;

  const overlapMessage = tx('Der Raum ist in diesem Zeitraum schon belegt.');

  return (
    <IntentWizardShell
      title={tx('Buchung erfassen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Eine eingegangene Raumbuchung erfassen und auf Überschneidungen prüfen.'),
        needs: [tx('Gewünschter Raum und Zeitraum'), tx('Name und Kontaktdaten'), tx('Anlass der Buchung')],
      }}
    >
      <WizardStep label={tx('Raum')} description={tx('Für welchen Raum ist die Buchung?')}>
        <EntitySelectStep
          {...flow.picks.raum.select}
          {...flow.pick('raum')}
          avatar="none"
          searchPlaceholder={tx('Raum suchen …')}
        />
      </WizardStep>

      <WizardStep label={tx('Zeitraum')} description={tx('Wann beginnt und endet die Nutzung?')} needs={['raum']}>
        <div className="space-y-4">
          <Bound form={f} name="beginn" />
          <Bound form={f} name="ende" />
          {rangeKnown && free === false && (
            <p className="flex items-start gap-2 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
              <IconAlertTriangle size={18} className="mt-0.5 shrink-0" />
              <span>{overlapMessage}</span>
            </p>
          )}
          {rangeKnown && free === true && (
            <p className="flex items-start gap-2 rounded-xl bg-emerald-100 p-3 text-sm text-emerald-700">
              <IconCircleCheck size={18} className="mt-0.5 shrink-0" />
              <span>{tx('Der Raum ist in diesem Zeitraum frei.')}</span>
            </p>
          )}
          {beginn && ende && ende <= beginn && (
            <p className="text-sm text-destructive">{tx('Das Ende muss nach dem Beginn liegen.')}</p>
          )}
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => {
              if (!f.validate(['beginn', 'ende'])) return false;
              if (beginn && ende && ende <= beginn) return tx('Das Ende muss nach dem Beginn liegen.');
              if (free === false) return overlapMessage;
              return true;
            }}
            nextStepLabel={tx('Mietdauer')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Mietdauer')} description={tx('Wie viele Stunden wird der Raum gemietet?')} needs={['raum']}>
        <div className="space-y-4">
          <Bound
            form={f}
            name="mietdauer_stunden"
            hint={hours != null ? tx`Aus dem Zeitraum berechnet: ${hours} Stunden` : undefined}
          />
          {preis != null && (
            <div className="rounded-xl bg-muted p-3 text-sm text-foreground">
              {tx`Voraussichtlicher Mietpreis: ${preis.toFixed(2)} € (${rate ?? 0} € pro Stunde)`}
            </div>
          )}
          <StepNav
            onBack={() => setStep(2)}
            onNext={() => flow.validateStep(3)}
            nextStepLabel={tx('Kontaktdaten')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Kontakt')} description={tx('Wer bucht den Raum und wofür?')}>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Bound form={f} name="vorname" />
            <Bound form={f} name="nachname" />
          </div>
          <Bound form={f} name="verein" />
          <Bound form={f} name="vereins_webseite" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Bound form={f} name="email" />
            <Bound form={f} name="telefon" />
          </div>
          <Bound form={f} name="anlass" rows={3} />
          <StepNav
            onBack={() => setStep(3)}
            onNext={() => flow.validateStep(4)}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            variants={flow.actions}
            items={
              preis != null
                ? [{ key: 'preis-schaetzung', label: tx('Voraussichtlicher Mietpreis'), value: `${preis.toFixed(2)} €` }]
                : undefined
            }
            whatHappensNext={tx('Vor dem Speichern wird geprüft, dass sich der Zeitraum nicht mit einer anderen Buchung des Raums überschneidet.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          whatHappensNext={tx('Der Mietpreis wird vom System berechnet. Eine Anfrage kannst du später bestätigen.')}
          next={[
            { label: tx('Buchung bestätigen'), href: '#/intents/buchung-bestaetigen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
