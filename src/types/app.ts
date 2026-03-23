// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Strassenschaeden {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    schadenskategorie?: string; // applookup -> URL zu 'Schadenskategorien' Record
    standort?: GeoLocation; // { lat, long, info }
    strassenname?: string;
    hausnummer?: string;
    postleitzahl?: string;
    stadt?: string;
    schadensbeschreibung?: string;
    schweregrad?: LookupValue;
    foto?: string;
    entdeckungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    melder_vorname?: string;
    melder_nachname?: string;
    melder_email?: string;
    melder_telefon?: string;
  };
}

export interface Schadenskategorien {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    kategorie_name?: string;
    beschreibung?: string;
    prioritaetsstufe?: LookupValue;
  };
}

export const APP_IDS = {
  STRASSENSCHAEDEN: '69a937e0eea89c6a19916856',
  SCHADENSKATEGORIEN: '69a937d40a3461cf2c2d5b71',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  straßenschaeden: {
    schweregrad: [{ key: "gering", label: "Gering" }, { key: "mittel", label: "Mittel" }, { key: "hoch", label: "Hoch" }, { key: "kritisch", label: "Kritisch" }],
  },
  schadenskategorien: {
    prioritaetsstufe: [{ key: "niedrig", label: "Niedrig" }, { key: "mittel", label: "Mittel" }, { key: "hoch", label: "Hoch" }, { key: "kritisch", label: "Kritisch" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'straßenschaeden': {
    'schadenskategorie': 'applookup/select',
    'standort': 'geo',
    'strassenname': 'string/text',
    'hausnummer': 'string/text',
    'postleitzahl': 'string/text',
    'stadt': 'string/text',
    'schadensbeschreibung': 'string/textarea',
    'schweregrad': 'lookup/radio',
    'foto': 'file',
    'entdeckungsdatum': 'date/datetimeminute',
    'melder_vorname': 'string/text',
    'melder_nachname': 'string/text',
    'melder_email': 'string/email',
    'melder_telefon': 'string/tel',
  },
  'schadenskategorien': {
    'kategorie_name': 'string/text',
    'beschreibung': 'string/textarea',
    'prioritaetsstufe': 'lookup/select',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateStrassenschaeden = StripLookup<Strassenschaeden['fields']>;
export type CreateSchadenskategorien = StripLookup<Schadenskategorien['fields']>;