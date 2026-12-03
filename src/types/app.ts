import { lookupLabel } from '@/i18n';

// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
/** A raw record URL (applookup reference). NEVER render this directly
 *  in JSX — it is a URL, not a display value. Show the enriched `*Name`
 *  field or resolve it via the entity map instead. Assignable to/from
 *  string everywhere; the `& {}` keeps the alias NAME visible in tsc
 *  error messages (a plain primitive alias gets normalized away). */
export type RecordUrl = string & {};
export type GeoLocation = { lat: number; long: number; info?: string };
/** A geo value as the REST API takes it on WRITE: `info` is required there
 *  (400 illegal_field_value "must contain the key 'info'" without it). A point
 *  nobody named — the device's position, a map click — is named by its
 *  coordinates. Every write path calls this (service, public client); anything
 *  that is not a point passes through untouched. */
export function geoForWire(v: unknown): unknown {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
  const g = v as { lat?: unknown; long?: unknown; info?: unknown };
  if (typeof g.lat !== 'number' || typeof g.long !== 'number') return v;
  if (typeof g.info === 'string' && g.info.trim()) return v;
  return { ...g, info: `${g.lat.toFixed(5)}, ${g.long.toFixed(5)}` };
}

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface Raeume {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    bezeichnung?: LookupValue;
    foto?: string;
    groesse_qm?: number;
    bestuhlung?: LookupValue;
    ausstattung?: LookupValue[];
    veranstaltungsarten?: LookupValue[];
    lageplan?: string;
    letzte_reinigung?: string; // Format: YYYY-MM-DD oder ISO String
    hausmeister_vorname?: string;
    hausmeister_nachname?: string;
    hausmeister_telefon?: string;
    hausmeister_email?: string;
    hausverwaltung_webseite?: string;
    stundensatz?: number;
  };
}

export interface Buchungen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    raum?: RecordUrl; // applookup -> URL zu 'Raeume' Record
    beginn?: string; // Format: YYYY-MM-DD oder ISO String
    ende?: string; // Format: YYYY-MM-DD oder ISO String
    mietdauer_stunden?: number;
    mietpreis?: number;
    vorname?: string;
    nachname?: string;
    verein?: string;
    vereins_webseite?: string;
    email?: string;
    telefon?: string;
    anlass?: string;
    status?: LookupValue;
    zahlungsstatus?: LookupValue;
  };
}

export const APP_IDS = {
  RAEUME: '6b1151917e2e0cc0dd17d082',
  BUCHUNGEN: '6b115194430aeba2098018a0',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'raeume': {
    bezeichnung: [{ key: "grosser_saal", get label() { return lookupLabel('raeume', 'bezeichnung', "grosser_saal") ?? "Großer Saal"; } }, { key: "seminarraum", get label() { return lookupLabel('raeume', 'bezeichnung', "seminarraum") ?? "Seminarraum"; } }, { key: "kueche", get label() { return lookupLabel('raeume', 'bezeichnung', "kueche") ?? "Küche"; } }],
    bestuhlung: [{ key: "reihen", get label() { return lookupLabel('raeume', 'bestuhlung', "reihen") ?? "Reihenbestuhlung"; } }, { key: "tische", get label() { return lookupLabel('raeume', 'bestuhlung', "tische") ?? "Tischbestuhlung"; } }, { key: "parlament", get label() { return lookupLabel('raeume', 'bestuhlung', "parlament") ?? "Parlamentsbestuhlung"; } }, { key: "u_form", get label() { return lookupLabel('raeume', 'bestuhlung', "u_form") ?? "U-Form"; } }, { key: "frei", get label() { return lookupLabel('raeume', 'bestuhlung', "frei") ?? "Freie Bestuhlung"; } }, { key: "keine", get label() { return lookupLabel('raeume', 'bestuhlung', "keine") ?? "Keine Bestuhlung"; } }],
    ausstattung: [{ key: "beamer", get label() { return lookupLabel('raeume', 'ausstattung', "beamer") ?? "Beamer"; } }, { key: "buehne", get label() { return lookupLabel('raeume', 'ausstattung', "buehne") ?? "Bühne"; } }, { key: "kueche", get label() { return lookupLabel('raeume', 'ausstattung', "kueche") ?? "Küche"; } }, { key: "tontechnik", get label() { return lookupLabel('raeume', 'ausstattung', "tontechnik") ?? "Tontechnik"; } }, { key: "wlan", get label() { return lookupLabel('raeume', 'ausstattung', "wlan") ?? "WLAN"; } }, { key: "garderobe", get label() { return lookupLabel('raeume', 'ausstattung', "garderobe") ?? "Garderobe"; } }, { key: "barrierefrei", get label() { return lookupLabel('raeume', 'ausstattung', "barrierefrei") ?? "Barrierefreier Zugang"; } }],
    veranstaltungsarten: [{ key: "vereinsfeier", get label() { return lookupLabel('raeume', 'veranstaltungsarten', "vereinsfeier") ?? "Vereinsfeier"; } }, { key: "private_feier", get label() { return lookupLabel('raeume', 'veranstaltungsarten', "private_feier") ?? "Private Feier"; } }, { key: "versammlung", get label() { return lookupLabel('raeume', 'veranstaltungsarten', "versammlung") ?? "Versammlung"; } }, { key: "seminar", get label() { return lookupLabel('raeume', 'veranstaltungsarten', "seminar") ?? "Seminar oder Workshop"; } }, { key: "konzert", get label() { return lookupLabel('raeume', 'veranstaltungsarten', "konzert") ?? "Konzert oder Aufführung"; } }, { key: "kochkurs", get label() { return lookupLabel('raeume', 'veranstaltungsarten', "kochkurs") ?? "Kochkurs"; } }],
  },
  'buchungen': {
    status: [{ key: "angefragt", get label() { return lookupLabel('buchungen', 'status', "angefragt") ?? "Angefragt"; } }, { key: "bestaetigt", get label() { return lookupLabel('buchungen', 'status', "bestaetigt") ?? "Bestätigt"; } }, { key: "abgesagt", get label() { return lookupLabel('buchungen', 'status', "abgesagt") ?? "Abgesagt"; } }],
    zahlungsstatus: [{ key: "offen", get label() { return lookupLabel('buchungen', 'zahlungsstatus', "offen") ?? "Offen"; } }, { key: "bezahlt", get label() { return lookupLabel('buchungen', 'zahlungsstatus', "bezahlt") ?? "Bezahlt"; } }, { key: "fehlgeschlagen", get label() { return lookupLabel('buchungen', 'zahlungsstatus', "fehlgeschlagen") ?? "Fehlgeschlagen"; } }, { key: "erstattet", get label() { return lookupLabel('buchungen', 'zahlungsstatus', "erstattet") ?? "Erstattet"; } }],
  },
};

// Optimistic LookupValue writes: never re-type a label — resolve the schema
// option instead (its label is a locale-aware getter; falls back to the key).
// WRONG: status: { key: 'offen', label: 'Offen' }   (frozen in one language)
// RIGHT: status: lookupOption('<appKey>', 'status', 'offen')
export function lookupOption(app: string, field: string, key: string): LookupValue {
  return LOOKUP_OPTIONS[app]?.[field]?.find(o => o.key === key) ?? { key, label: key };
}

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'raeume': {
    'bezeichnung': 'lookup/radio',
    'foto': 'file',
    'groesse_qm': 'number',
    'bestuhlung': 'lookup/select',
    'ausstattung': 'multiplelookup/checkbox',
    'veranstaltungsarten': 'multiplelookup/checkbox',
    'lageplan': 'file',
    'letzte_reinigung': 'date/datetimeminute',
    'hausmeister_vorname': 'string/text',
    'hausmeister_nachname': 'string/text',
    'hausmeister_telefon': 'string/tel',
    'hausmeister_email': 'string/email',
    'hausverwaltung_webseite': 'string/url',
    'stundensatz': 'number',
  },
  'buchungen': {
    'raum': 'applookup/select',
    'beginn': 'date/datetimeminute',
    'ende': 'date/datetimeminute',
    'mietdauer_stunden': 'number',
    'mietpreis': 'number',
    'vorname': 'string/text',
    'nachname': 'string/text',
    'verein': 'string/text',
    'vereins_webseite': 'string/url',
    'email': 'string/email',
    'telefon': 'string/tel',
    'anlass': 'string/textarea',
    'status': 'lookup/select',
    'zahlungsstatus': 'lookup/select',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateRaeume = StripLookup<Raeume['fields']>;
export type CreateBuchungen = StripLookup<Buchungen['fields']>;