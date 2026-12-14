import type { QuestionItem } from "./questionTypes";

export type LearningChapter = { id: string; title: string; questions: QuestionItem[] };
type Definition = { id: string; ro: string; en: string; includes: (id: number) => boolean };

const range = (id: string, ro: string, en: string, first: number, last: number): Definition =>
  ({ id, ro, en, includes: (questionId) => questionId >= first && questionId <= last });

// Boundaries verified against local source PDFs and the stable question-bank IDs.
// ca_marfa.pdf: headings on pages 1, 17, 25, 32, 38. Source numbering is
// not continuous; use bank IDs, not sourceNo or the question's array position.
const cargo = [
  range("chapter-1", "Mecanică", "Mechanics", 1, 137),
  range("chapter-2", "Prevenire accidente", "Accident prevention", 138, 202),
  range("chapter-3", "Reglementări transport marfă", "Freight transport regulations", 203, 262),
  range("chapter-4", "Reglementări sociale", "Social regulations", 263, 309),
  range("chapter-5", "Reguli încărcare", "Loading rules", 310, 355),
];
// Chapter names follow the published learning taxonomy at:
// https://chestionareauto360.ro/teste-atestat-taxi
// https://chestionareauto360.ro/teste-atestat-transport-inchiriere
// https://chestionareauto360.ro/teste-manager-transport-taxi
// These are thematic labels, not official names for the Roman-numeral PDF
// sections. Assignments below were reviewed against OUR local question texts;
// that site's bank and counts differ. Use stable IDs, never remote positions.
const titles = {
  "taxi-legislation": ["Legislație taxi și închiriere", "Taxi and private hire legislation"],
  "passenger-transport": ["Transport de persoane", "Passenger transport"],
  "defensive-driving": ["Conducere preventivă", "Defensive driving"],
  "mechanics": ["Mecanică auto", "Vehicle mechanics"],
  "transport-management": ["Management în transporturi", "Transport management"],
  "freight-transport": ["Transport de mărfuri", "Freight transport"],
  "road-transport-legislation": ["Legislație transport rutier", "Road transport legislation"],
} as const;
const idsBetween = (first: number, last: number) => Array.from({ length: last - first + 1 }, (_, index) => first + index);
function topic(id: keyof typeof titles, ids: number[]): Definition {
  const members = new Set(ids);
  return { id, ro: titles[id][0], en: titles[id][1], includes: questionId => members.has(questionId) };
}
const excluding = (ids: number[], ...groups: number[][]) => {
  const assigned = new Set(groups.flat());
  return ids.filter(id => !assigned.has(id));
};

// Manager: company organisation, finance, contracts and manager eligibility;
// passenger service types; generic vehicle homologation / technical inspection;
// accident prevention; remaining taxi-specific authorisations and obligations.
const managerManagement = [...idsBetween(21, 25), ...idsBetween(31, 37), ...idsBetween(188, 240)];
const managerPassengers = [2, 3, 6, 7, 16, 55, 56, 122];
const managerRoadLaw = [...idsBetween(111, 116), 121];
const managerSafety = [...idsBetween(139, 141), ...idsBetween(155, 187)];
const manager = [
  topic("transport-management", managerManagement),
  topic("taxi-legislation", excluding(idsBetween(1, 240), managerManagement, managerPassengers, managerRoadLaw, managerSafety)),
  topic("passenger-transport", managerPassengers),
  topic("road-transport-legislation", managerRoadLaw),
  topic("defensive-driving", managerSafety),
];

// Rental RO/EN have some reordered translations, but every reordered question
// stays within the same theme. Both use 64–91 for transmission / ABS / ASR / ESP,
// 95 for the effect of vehicle loading, and the same employment/costs IDs.
const rentalPassengers = [1, 2, 3, 6, 7, 8, 144, 145];
const rentalMechanics = idsBetween(64, 91);
const rentalManagement = [63, 99, 160, 163, 164, 165, 166];
const rentalFreight = [95];
const rentalLaw = excluding(idsBetween(1, 62), rentalPassengers);
const rental = [
  topic("taxi-legislation", rentalLaw),
  topic("passenger-transport", rentalPassengers),
  topic("defensive-driving", excluding(idsBetween(1, 187), rentalLaw, rentalPassengers, rentalMechanics, rentalManagement, rentalFreight)),
  topic("mechanics", rentalMechanics),
  topic("transport-management", rentalManagement),
  topic("freight-transport", rentalFreight),
];

// Taxi: passenger service, customer care and insurance; preventive driving,
// first aid and vehicle safety; remaining authorisation, fares, equipment and
// employment obligations. English question order differs before ID 84.
const taxiSafetyRo = [2, 4, 9, 10, 14, 20, 22, 23, 24, 32, 33, 39, 42, 51, 52, 53, 54, 62, 71, 72, 73, 80, 81, 82, 83, 92, 93, 94, 97, 103, 105, 106, 116, 117, 119, 120, 127, 132, 133, 134, 135, 136, 137, 138, 139, 142, 143, 148, 149, 150, 151, 152, 153, 154, 155, 156, 157, 158, 159, 160, 161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172];
const taxiSafetyEn = [2, 7, 9, 14, 15, 19, 24, 26, 27, 28, 36, 37, 43, 44, 45, 48, 57, 62, 71, 72, 73, 79, 80, 81, 83, ...taxiSafetyRo.filter((id) => id >= 84)];
const taxiPassengersRo = [15, 25, 26, 35, 50, 57, 79, 88, 91, 109, 110, 111, 112, 115, 124, 126, 144, 147];
const taxiPassengersEn = [1, 5, 29, 32, 39, 56, 82, ...taxiPassengersRo.filter(id => id >= 84)];

function taxiDefinitions(english: boolean): Definition[] {
  const safety = english ? taxiSafetyEn : taxiSafetyRo;
  const passengers = english ? taxiPassengersEn : taxiPassengersRo;
  return [
    topic("taxi-legislation", excluding(idsBetween(1, 172), safety, passengers)),
    topic("passenger-transport", passengers),
    topic("defensive-driving", safety),
  ];
}

export function getLearningChapters(category: string, language: string, questions: QuestionItem[]): LearningChapter[] {
  const english = language === "en";
  const definitions = category === "ca-marfa" ? cargo
    : category === "manager-taxi-inchiriere" ? manager
    : category === "sofer-inchiriere" ? rental
    : category === "sofer-taxi" ? taxiDefinitions(english) : [];
  const chapters: LearningChapter[] = definitions.map(({ id, ro, en }) => ({ id, title: english ? en : ro, questions: [] }));
  const supplemental: LearningChapter = { id: "supplemental", title: english ? "Additional questions" : "Întrebări suplimentare", questions: [] };
  for (const question of questions) {
    const index = definitions.findIndex((definition) => definition.includes(question.id));
    (index < 0 ? supplemental : chapters[index]).questions.push(question);
  }
  // Newly added remote questions must remain reachable even before their
  // chapter metadata has been reviewed. Never silently omit unknown IDs.
  return [...chapters, supplemental].filter((chapter) => chapter.questions.length > 0);
}
