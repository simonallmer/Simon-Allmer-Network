// Allmer Network — projects (shown in the "Projects" view).
//
// studio:  the medium, which sets the title color: "comics", "films", "music", "games", "journals"
// format:  e.g. "Short film", "Feature film", "Album", "Board game"
// brand:   the Allmer brand the project belongs to, e.g. "Scaretales"
// link:    a page about the project
// shoot:   { from, to, backup, note } — dates as "2027-02-01" (a day) or "2027-01" (a month only)
// steps:   what still needs doing: { task, contact | name, done }
// credits: one entry per role
//   role:      the job, e.g. "Director", "Leading Actor"
//   character: for acting roles, the character's name
//   note:      casting or other note, e.g. "female"
//   contact:   id of a contact in contacts.js (links to their profile)
//   name:      a person who is not in contacts.js — shown in grey as a temporary colleague
//   Leave out both contact and name for a role that is still open.
//
// Projects added or edited in the app are kept in the browser until you press
// "Export" and replace this file with the downloaded projects.js.

window.PROJECTS = [
  {
    "id": "long-ears",
    "title": "Long Ears",
    "studio": "films",
    "format": "Short film",
    "brand": "Scaretales",
    "link": "",
    "shoot": {
      "from": "2027-01",
      "to": "",
      "backup": "",
      "note": "Exact date not set yet"
    },
    "steps": [
      {
        "task": "Finish script",
        "contact": "simon-allmer",
        "done": false
      }
    ],
    "credits": [
      {
        "role": "Leading Actor",
        "character": "Terry",
        "contact": "hussein"
      },
      {
        "role": "Actor",
        "character": "Long Ears",
        "note": "female"
      },
      {
        "role": "Writer",
        "contact": "simon-allmer"
      },
      {
        "role": "Director"
      },
      {
        "role": "Producer"
      },
      {
        "role": "Camera"
      },
      {
        "role": "Sound Recordist",
        "contact": "fabio"
      }
    ]
  },
  {
    "id": "dont-look-the-onlooker",
    "title": "Don't Look: The Onlooker",
    "studio": "films",
    "format": "Short film",
    "brand": "",
    "link": "https://claude.ai/artifact/KsXUChj58kRqVUhqSJ8tcR",
    "shoot": {
      "from": "2027-02-01",
      "to": "2027-02-03",
      "backup": "2027-02-04",
      "note": ""
    },
    "steps": [],
    "credits": [
      {
        "role": "Director",
        "contact": "philip-hain"
      },
      {
        "role": "Leading Actor",
        "contact": "simon-allmer"
      },
      {
        "role": "Actor",
        "name": "Mira Häfele"
      },
      {
        "role": "Actor",
        "name": "Fiona Tschuwan"
      },
      {
        "role": "Actor",
        "name": "Clemens Lüer"
      },
      {
        "role": "Actor",
        "name": "Arilena Abazi"
      },
      {
        "role": "Actor",
        "name": "Alexander Röhrnbacher"
      },
      {
        "role": "Actor",
        "name": "Christopher Ritsch",
        "note": "Also on the X for X Mas music video shoot (Dec 2026)"
      },
      {
        "role": "Crew",
        "name": "Michael Strauch"
      },
      {
        "role": "Crew",
        "name": "Alexander Pujkilovic"
      },
      {
        "role": "Crew",
        "name": "Fabio Merstallinger"
      },
      {
        "role": "Crew",
        "name": "Ingrid Adamiker",
        "note": "Also on the X for X Mas music video shoot (Dec 2026)"
      },
      {
        "role": "Crew",
        "name": "Amy Tindl"
      },
      {
        "role": "Crew",
        "name": "Manue Gaggle"
      },
      {
        "role": "Crew",
        "name": "Romy Marian"
      },
      {
        "role": "Crew",
        "name": "Elif Koca"
      }
    ]
  }
];
