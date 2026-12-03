/**
 * pages — the plan's DESIGNED public pages as data: ONE spec per page (`orchestrator/pagespec.py`), generated
 * from plan + structure. Its parts are in the plural (sources with their role, creates, selections,
 * counters, previews, extras); `src/config/entries.ts` and `src/config/lists.ts` are VIEWS of it.
 */
import type { PageSpec } from '@/lib/journey/pageSpec';

/** slug → the page's spec. Empty when the plan has no designed page shape. */
export const PAGES: Record<string, PageSpec> = {
  "raum-buchen": {
    "slug": "raum-buchen",
    "shape": "entry",
    "frame": {
      "link": null
    },
    "sources": [
      {
        "role": "subject",
        "entity": "raeume",
        "parentRef": null,
        "mode": "all",
        "conditions": [],
        "maxRecords": null,
        "title": "bezeichnung",
        "body": [
          "groesse_qm",
          "bestuhlung",
          "letzte_reinigung",
          "hausmeister_vorname",
          "hausmeister_nachname",
          "hausmeister_telefon",
          "hausmeister_email",
          "hausverwaltung_webseite",
          "stundensatz"
        ],
        "scopedByDoor": false
      }
    ],
    "creates": [
      {
        "role": "main",
        "entity": "buchungen",
        "fields": [
          {
            "key": "beginn",
            "required": true
          },
          {
            "key": "ende",
            "required": true
          },
          {
            "key": "mietdauer_stunden",
            "required": true
          },
          {
            "key": "vorname",
            "required": true
          },
          {
            "key": "nachname",
            "required": true
          },
          {
            "key": "verein",
            "required": false
          },
          {
            "key": "vereins_webseite",
            "required": false
          },
          {
            "key": "email",
            "required": true
          },
          {
            "key": "telefon",
            "required": true
          },
          {
            "key": "anlass",
            "required": true
          }
        ],
        "systemFields": [],
        "deviceFields": [],
        "keyField": null,
        "linkRef": null,
        "shownRef": "raum"
      }
    ],
    "selections": [
      {
        "kind": "one",
        "field": "raum",
        "source": "raeume"
      }
    ],
    "counters": [
      {
        "kind": "booking",
        "from": "beginn",
        "to": "ende",
        "resource": "raum",
        "statusField": "status",
        "freeKeys": [
          "abgesagt"
        ],
        "unit": "time",
        "listed": true
      }
    ],
    "previews": [
      {
        "field": "mietpreis",
        "tree": {
          "op": "mul",
          "left": {
            "kind": "applookup",
            "ownKey": "raum",
            "lookupKey": "stundensatz"
          },
          "right": {
            "kind": "field",
            "key": "mietdauer_stunden"
          }
        }
      }
    ],
    "extras": [],
    "reads": {
      "raeume": [
        "stundensatz"
      ]
    }
  }
};
