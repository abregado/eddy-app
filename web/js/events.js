// Every event type is data. A new type needs a new entry here, not new screens.
//
// steps: one screen each, with a title, a short name for summaries, and its fields.
// Field kinds (drawn in widgets.js):
//   time      when it happened, stored as entry.at
//   one       pick one of the options. level: tapping again clears it, the summary shows the step's name
//   check     yes or no
//   duration  minutes and seconds, stored as seconds. averageBy: the field whose value picks the average
//   note      free text
// required: the last step can only be saved once this field is filled in
// Texts are [German, English].

const option = (value, icon, de, en) => ({ value, icon, name: [de, en] });

export const TYPES = {
  seizure: {
    icon: 'big',
    name: ['Anfall', 'Seizure'],
    steps: [
      {
        title: ['Wann begann der Anfall?', 'When did the seizure start?'],
        short: ['Uhrzeit', 'Time'],
        fields: [{ kind: 'time' }],
      },
      {
        title: ['Was für ein Anfall?', 'What kind of seizure?'],
        short: ['Art', 'Type'],
        fields: [
          { kind: 'one', id: 'size', options: [option('big', 'big', 'Groß', 'Big'), option('small', 'small', 'Klein', 'Small')] },
          { kind: 'one', id: 'state', options: [option('asleep', 'sleep', 'Schlafend', 'Sleeping'), option('awake', 'awake', 'Wach', 'Awake')] },
        ],
      },
      {
        title: ['Wie lange?', 'How long?'],
        short: ['Dauer', 'Duration'],
        fields: [{ kind: 'duration', id: 'duration', averageBy: 'size' }],
      },
      {
        title: ['Notizen', 'Notes'],
        short: ['Notizen', 'Notes'],
        fields: [{ kind: 'note', id: 'note' }],
      },
    ],
  },

  toilet: {
    icon: 'toilet',
    name: ['Toilette', 'Toilet'],
    steps: [
      {
        title: ['Uhrzeit', 'Time'],
        short: ['Uhrzeit', 'Time'],
        fields: [{ kind: 'time' }],
      },
      {
        title: ['Toilette oder Katheter?', 'Toilet or catheter?'],
        short: ['Toilette / Katheter', 'Toilet / catheter'],
        fields: [
          { kind: 'one', id: 'method', options: [option('toilet', 'toilet', 'Toilette', 'Toilet'), option('catheter', 'catheter', 'Katheter', 'Catheter')] },
          { kind: 'check', id: 'diaper', icon: 'diaper', name: ['Windel benutzt', 'Diaper was used'] },
        ],
      },
      {
        title: ['Urinverlust', 'Urine leakage'],
        short: ['Urinverlust', 'Urine leakage'],
        fields: [
          { kind: 'one', id: 'urine', level: true, options: [option(1, 'urine1', '1', '1'), option(2, 'urine2', '2', '2'), option(3, 'urine3', '3', '3')] },
          { kind: 'note', id: 'urineNote', label: true },
        ],
      },
      {
        // The five levels are consistency. Their names and their order are a guess, to be checked with the parents.
        title: ['Stuhlgang', 'Bowel movement'],
        short: ['Stuhlgang', 'Bowel movement'],
        fields: [
          {
            kind: 'one', id: 'stool', level: true, numbered: true,
            options: [
              option(1, 'stool1', 'Hart', 'Hard'),
              option(2, 'stool2', 'Fest', 'Firm'),
              option(3, 'stool3', 'Normal', 'Normal'),
              option(4, 'stool4', 'Breiig', 'Mushy'),
              option(5, 'stool5', 'Flüssig', 'Liquid'),
            ],
          },
          { kind: 'note', id: 'stoolNote', label: true },
        ],
      },
      {
        title: ['Stehend oder im Bett?', 'Standing or in bed?'],
        short: ['Stehend / Bett', 'Standing / bed'],
        fields: [
          { kind: 'one', id: 'position', options: [option('standing', 'stand', 'Stehend', 'Standing'), option('dry', 'dry', 'Bett trocken', 'Bed dry'), option('wet', 'wet', 'Bett nass', 'Bed wet')] },
        ],
      },
      {
        title: ['Weitere Notizen', 'More notes'],
        short: ['Weitere Notizen', 'More notes'],
        fields: [{ kind: 'note', id: 'note' }],
      },
    ],
  },

  note: {
    icon: 'note',
    name: ['Notiz', 'Note'],
    steps: [
      {
        title: ['Wann war das?', 'When was it?'],
        short: ['Uhrzeit', 'Time'],
        fields: [{ kind: 'time' }],
      },
      {
        title: ['Notiz', 'Note'],
        short: ['Notiz', 'Note'],
        fields: [{ kind: 'note', id: 'note', required: true }],
      },
    ],
  },
};

// Invented entries for trying the app out. [type, hours ago, values, German note, English note]
export const EXAMPLES = [
  ['toilet', 2.2, { method: 'toilet', stool: 3 }],
  ['seizure', 9, { size: 'small', state: 'asleep', duration: 95 }, 'Kurz nach dem Einschlafen', 'Shortly after falling asleep'],
  ['toilet', 11, { method: 'catheter', diaper: true, urine: 2, position: 'wet' }],
  ['note', 26, {}, 'Neues Medikament begonnen, am Abend etwas unruhig', 'Started the new medication, a little restless in the evening'],
  ['seizure', 30, { size: 'big', state: 'awake', duration: 160 }],
  ['seizure', 74, { size: 'small', state: 'awake', duration: 75 }],
  ['seizure', 148, { size: 'big', state: 'asleep', duration: 130 }],
];
