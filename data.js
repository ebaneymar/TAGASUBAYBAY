import { VERSION, READING_SIZES } from './core.js';

export const ENGLISH_LINE_LESSON = {
  "id": "eng-school-lines",
  "title": "Our Class Garden",
  "language": "English",
  "level": "Pangungusap",
  "skill": "Reading a sentence aloud",
  "color": "mint",
  "text": "Mia brings a small pot to class.\nBen fills it with soft soil.\nAna makes a hole for the seed.\nLeo gives the seed some water.\nSoon a green leaf peeks out.",
  "questions": []
};

export const LESSONS = [
  ENGLISH_LINE_LESSON,
  {
    id: 'fil-bahay', title: 'Mga Salita sa Bahay', language: 'Filipino', level: 'Salita', skill: 'Pagkilala sa mga salita', color: 'mint',
    text: 'bata\nbahay\nmesa\npinto\nbintana\nkusina\nhigaan\nsilya\nlaruan\naklat', questions: []
  },
  {
    id: 'fil-pantig', title: 'Buo ang Salita', language: 'Filipino', level: 'Pantig', skill: 'Pagsasama ng mga pantig', color: 'peach',
    text: 'ba\nbe\nbi\nbo\nbu\nba-ta\nba-so\npu-no\nma-ta\nla-ro', questions: []
  },
  {
    id: 'fil-gulay', title: 'Ang Munting Hardin', language: 'Filipino', level: 'Kuwento', skill: 'Pagbasa at pag-unawa', color: 'mint',
    text: 'May munting hardin si Lolo Ben sa likod ng bahay. Tuwing umaga, tinutulungan siya ni Mila sa pagdidilig.\n\nIsang araw, may nakita silang maliit na bunga sa halaman. Kamatis pala ito! Natuwa si Mila at tinawag ang kanyang kapatid.\n\nHindi muna nila pinitas ang berdeng kamatis. Hinintay nila itong mamula. Pagkalipas ng ilang araw, inani nila ang bunga at ibinahagi sa kapitbahay.',
    questions: [
      { question: 'Saan matatagpuan ang hardin ni Lolo Ben?', answer: 'Sa likod ng bahay.' },
      { question: 'Ano ang ginagawa ni Mila upang tumulong?', answer: 'Tumutulong siya sa pagdidilig.' },
      { question: 'Bakit hindi agad pinitas ang kamatis?', answer: 'Berde pa ito; hinintay nilang mamula o mahinog.' }
    ]
  },
  {
    id: 'fil-ulan', title: 'Magkakaibigan sa Ulan', language: 'Filipino', level: 'Kuwento', skill: 'Pagkakasunod-sunod at paghihinuha', color: 'sky',
    text: 'Umuulan nang umalis si Shantal papuntang paaralan. May dala siyang malaking payong. Sa daan, nakita niya sina Ayanna Mae at Enrique na nakasilong sa tindahan.\n\nNilapitan sila ni Shantal. Pinagsalo niya ang dalawa sa kanyang payong. Dahan-dahan silang naglakad upang hindi madulas.\n\nDumating silang ligtas sa paaralan. Nagpasalamat sina Ayanna Mae at Enrique. Masaya silang pumasok sa silid at naghanda ng kanilang aklat.',
    questions: [
      { question: 'Sino ang may dalang payong?', answer: 'Si Shantal.' },
      { question: 'Saan nakasilong sina Ayanna Mae at Enrique?', answer: 'Sa tindahan.' },
      { question: 'Bakit dahan-dahan silang naglakad?', answer: 'Upang hindi madulas at makarating nang ligtas.' }
    ]
  },
  {
    id: 'fil-pangungusap', title: 'Isang Araw sa Paaralan', language: 'Filipino', level: 'Pangungusap', skill: 'Malinaw na pagbasa ng pangungusap', color: 'lemon',
    text: 'Maagang pumasok si Ana sa paaralan.\nInayos niya ang mga aklat sa mesa.\nBinati niya ang guro at mga kaklase.\nSabay-sabay silang nagbasa ng kuwento.\nMasayang umuwi si Ana pagkatapos ng klase.', questions: []
  },
  {
    id: 'eng-cat', title: 'A Home for a Kitten', language: 'English', level: 'Kuwento', skill: 'Fluency and comprehension', color: 'peach',
    text: 'Ben heard a soft sound beside the gate. A small kitten was hiding under a box. Its fur was wet from the rain.\n\nBen called his mother. Together, they gave the kitten a dry towel and a safe place to rest. They asked their neighbors if anyone was looking for it.\n\nThat afternoon, a girl came to the gate. The kitten was hers! She thanked Ben and carried her kitten home.',
    questions: [
      { question: 'Where did Ben find the kitten?', answer: 'Under a box beside the gate.' },
      { question: 'Who helped Ben take care of the kitten?', answer: 'His mother.' },
      { question: 'Why did they ask their neighbors about the kitten?', answer: 'To find its owner.' }
    ]
  },
  {
    id: 'eng-words', title: 'Little Everyday Words', language: 'English', level: 'Salita', skill: 'Word recognition', color: 'sky',
    text: 'sun\nbag\ncat\nred\nbook\ntree\nfish\nrain\nchair\nschool', questions: []
  }
];

export function initialData() {
  return {
    schema: 1, appVersion: VERSION,
    school: 'San Pablo Suha Elementary School', teacher: '',
    classes: [{ id: 'sample-class', name: 'Grade 2 · Halimbawang klase', grade: '2', section: '', students: [
      { id: 'sample-maria', name: 'Maria Santos', avatar: 'owl' },
      { id: 'sample-juan', name: 'Juan Dela Cruz', avatar: 'fox' },
      { id: 'sample-ana', name: 'Ana Reyes', avatar: 'rabbit' }
    ] }],
    lessons: structuredClone(LESSONS), attempts: [], active: null, pausedSessions: [],
    settings: { classId: 'sample-class', fontSize: READING_SIZES.passage.initial, wordFontSize: READING_SIZES.word.initial, showProjectorTimer: false, sound: true, reducedMotion: false }
  };
}
