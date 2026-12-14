import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import type { QuestionItem } from "../data/questionTypes";
import { getLearningChapters } from "../data/learningChapters";

type Session = { questions: QuestionItem[]; index: number; title: string; scope: string };
type Progress = { scope: string; positions: Record<string, number> };

function readProgress(key: string, groups: { id: string; questions: QuestionItem[] }[]): Progress {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "null");
    if (value && typeof value.scope === "string" && value.positions && typeof value.positions === "object") {
      const positions: Record<string, number> = {};
      for (const [scope, questionId] of Object.entries(value.positions)) {
        if (typeof questionId === "number" && Number.isSafeInteger(questionId)) positions[scope] = questionId;
      }
      // Carry saved question IDs into the new thematic chapters. Existing
      // positions in the new chapters take precedence over older bookmarks.
      for (const [scope, questionId] of Object.entries(positions)) {
        if (groups.some(group => group.id === scope)) continue;
        const destination = groups.find(group => group.id !== "all" && group.questions.some(question => question.id === questionId));
        if (destination && positions[destination.id] === undefined) positions[destination.id] = questionId;
      }
      let scope = value.scope;
      if (!groups.some(group => group.id === scope)) {
        const questionId = positions[scope];
        scope = groups.find(group => group.id !== "all" && group.questions.some(question => question.id === questionId))?.id || "all";
        if (scope !== "all" && questionId !== undefined) positions[scope] = questionId;
      }
      return { scope, positions };
    }
  } catch { /* Learning also works when storage is unavailable. */ }
  return { scope: "all", positions: {} };
}

export default function LearningSetup({ questions, category, language, children }: {
  questions: QuestionItem[];
  category: string;
  language: string;
  children: (session: Session, onPosition: (question: QuestionItem) => void, onConfigure: () => void) => ReactNode;
}) {
  const english = language === "en";
  const key = `learning-progress:v1:${category}:${language}`;
  const groups = [{ id: "all", title: english ? "All questions" : "Toate întrebările", questions },
    ...getLearningChapters(category, language, questions)];
  const [progress, setProgress] = useState(() => readProgress(key, groups));
  const [scope, setScope] = useState(() => groups.some(group => group.id === progress.scope) ? progress.scope : "all");
  const group = groups.find(item => item.id === scope) || groups[0];
  const savedIndex = (id: string) => {
    const items = groups.find(item => item.id === id)?.questions || questions;
    return Math.max(0, items.findIndex(question => question.id === progress.positions[id]));
  };
  const [start, setStart] = useState(() => String(savedIndex(scope) + 1));
  const [session, setSession] = useState<Session | null>(null);
  const valid = /^\d+$/.test(start) && Number.isSafeInteger(Number(start)) && Number(start) >= 1 && Number(start) <= group.questions.length;

  const remember = (selectedScope: string, question: QuestionItem) => {
    setProgress(previous => {
      const next = { scope: selectedScope, positions: { ...previous.positions, [selectedScope]: question.id } };
      try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* Optional persistence. */ }
      return next;
    });
  };

  if (session) return children(session, question => remember(session.scope, question), () => {
    setStart(String(savedIndex(session.scope) + 1));
    setSession(null);
  });

  return <main className="min-h-screen bg-[#5aa9e6] px-5 py-10 flex items-center justify-center">
    <div className="w-full max-w-2xl text-[#083b66]">
      <Link to={`/pregatire/${category}?limba=${language}`} className="font-semibold underline underline-offset-4">
        {english ? "Back to practice modes" : "Înapoi la modurile de pregătire"}
      </Link>
      <form className="mt-6 rounded-xl bg-white p-6 shadow-xl sm:p-9" onSubmit={event => {
        event.preventDefault();
        if (!valid) return;
        const index = Number(start) - 1;
        remember(scope, group.questions[index]);
        setSession({ questions: group.questions, index, title: group.title, scope });
      }}>
        <h1 className="text-3xl font-bold">{english ? "Learning mode" : "Mediu de învățare"}</h1>
        <p className="mt-3 text-slate-600">{english ? "Choose what to study and where to start." : "Alege ce vrei să înveți și de unde începi."}</p>
        <label htmlFor="learning-chapter" className="mt-7 block font-semibold">{english ? "Chapter" : "Capitol"}</label>
        <select id="learning-chapter" value={scope} onChange={event => {
          setScope(event.target.value);
          setStart(String(savedIndex(event.target.value) + 1));
        }} className="mt-2 w-full min-w-0 rounded-md border border-slate-400 bg-white p-3 text-base">
          {groups.map(item => <option key={item.id} value={item.id}>{item.title} ({item.questions.length})</option>)}
        </select>
        <label htmlFor="learning-start" className="mt-6 block font-semibold">{english ? "Start at question" : "Începe de la întrebarea"}</label>
        <input id="learning-start" type="number" inputMode="numeric" min={1} max={group.questions.length} step={1} required
          value={start} onChange={event => setStart(event.target.value)} aria-describedby="learning-range learning-progress"
          className="mt-2 w-full rounded-md border border-slate-400 p-3 text-base" />
        <p id="learning-range" className="mt-2 text-sm text-slate-600">{english
          ? `Choose a number from 1 to ${group.questions.length}. Numbering is relative to the selected chapter or all questions.`
          : `Alege un număr de la 1 la ${group.questions.length}. Numerotarea este în cadrul capitolului ales sau al tuturor întrebărilor.`}</p>
        <p id="learning-progress" className="mt-4 text-sm text-slate-600">{english
          ? "Your last position is remembered in this browser for each chapter and all questions."
          : "Ultima poziție este memorată în acest browser pentru fiecare capitol și pentru toate întrebările."}</p>
        <button type="submit" disabled={!valid} className="mt-7 w-full rounded-md bg-[#083b66] px-5 py-3 font-semibold text-white disabled:opacity-50">
          {english ? "Start learning" : "Începe învățarea"}
        </button>
      </form>
    </div>
  </main>;
}
