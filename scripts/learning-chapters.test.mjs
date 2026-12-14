import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { readQuestionBanks } from "./question-bank-sources.mjs";

const source = readFileSync(new URL("../src/data/learningChapters.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } });
const { getLearningChapters } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);

const titles = {
  "ca-marfa/ro": ["Mecanică", "Prevenire accidente", "Reglementări transport marfă", "Reglementări sociale", "Reguli încărcare"],
  "manager-taxi-inchiriere/ro": ["Management în transporturi", "Legislație taxi și închiriere", "Transport de persoane", "Legislație transport rutier", "Conducere preventivă"],
  "sofer-inchiriere/ro": ["Legislație taxi și închiriere", "Transport de persoane", "Conducere preventivă", "Mecanică auto", "Management în transporturi", "Transport de mărfuri"],
  "sofer-inchiriere/en": ["Taxi and private hire legislation", "Passenger transport", "Defensive driving", "Vehicle mechanics", "Transport management", "Freight transport"],
  "sofer-taxi/ro": ["Legislație taxi și închiriere", "Transport de persoane", "Conducere preventivă"],
  "sofer-taxi/en": ["Taxi and private hire legislation", "Passenger transport", "Defensive driving"],
};
const representativeQuestions = {
  "ca-marfa/ro": [[138, "chapter-2"], [310, "chapter-5"]],
  "manager-taxi-inchiriere/ro": [[21, "transport-management"], [115, "road-transport-legislation"]],
  "sofer-inchiriere/ro": [[1, "passenger-transport"], [64, "mechanics"], [95, "freight-transport"]],
  "sofer-inchiriere/en": [[1, "passenger-transport"], [64, "mechanics"], [95, "freight-transport"]],
  "sofer-taxi/ro": [[15, "passenger-transport"], [2, "defensive-driving"]],
  "sofer-taxi/en": [[1, "passenger-transport"], [2, "defensive-driving"]],
};

for (const { category, language, questions } of await readQuestionBanks()) {
  test(`${category}/${language}: approved chapter names and representative subjects`, () => {
    const chapters = getLearningChapters(category, language, questions);
    assert.deepEqual(chapters.map(chapter => chapter.title).toSorted(), titles[`${category}/${language}`].toSorted());
    for (const [questionId, chapterId] of representativeQuestions[`${category}/${language}`]) {
      assert.equal(chapters.find(chapter => chapter.questions.some(question => question.id === questionId))?.id, chapterId);
    }
  });
  test(`${category}/${language}: chapters cover every question exactly once and preserve order`, () => {
    const chapters = getLearningChapters(category, language, questions);
    assert.ok(chapters.length > 1);
    assert.equal(new Set(chapters.map(chapter => chapter.id)).size, chapters.length);
    const ids = chapters.flatMap(chapter => chapter.questions.map(question => question.id));
    assert.equal(new Set(ids).size, ids.length);
    assert.deepEqual(ids.toSorted((a, b) => a - b), questions.map(question => question.id).toSorted((a, b) => a - b));
    for (const chapter of chapters) {
      assert.ok(chapter.title && chapter.questions.length);
      assert.deepEqual(chapter.questions, questions.filter(question => chapter.questions.includes(question)));
    }
  });

  test(`${category}/${language}: deleted and new questions remain usable`, () => {
    const future = { ...questions[0], id: 99999 };
    const subset = [questions[0], questions.at(-1), future];
    const chapters = getLearningChapters(category, language, subset);
    assert.deepEqual(chapters.flatMap(chapter => chapter.questions).map(q => q.id).toSorted((a, b) => a - b), subset.map(q => q.id).toSorted((a, b) => a - b));
    assert.ok(chapters.every(chapter => chapter.questions.length));
  });
}
