import QuestionImages from "../components/QuestionImages";
import QuestionBankLoader from "../components/QuestionBankLoader";
import ConfirmDialog from "../components/ConfirmDialog";
import { useUiLanguage } from "../uiLanguage";
import { useEffect, useMemo, useState } from "react";
import { useBlocker, useLocation, useSearchParams } from "react-router-dom";

import {
  pickRandomQuestions,
  type QuestionItem,
} from "../data/questionTypes";

import Rezultat from "./Rezultat";
import { examPassMarks, type SavedAnswers } from "../examResult";

type ExamState = {
  atestat?: string;
  nume?: string;
  prenume?: string;
  cnp?: string;
};

type AnswerKey = "a" | "b" | "c" | "d";

const examConfigs = {
  "ca-marfa": {
    title: "CPP / CPC Marfa",
    total: 30,
    passMark: examPassMarks["ca-marfa"],
    seconds: 30 * 60,
  },
  "sofer-taxi": {
    title: "Șofer TAXI",
    total: 20,
    passMark: examPassMarks["sofer-taxi"],
    seconds: 20 * 60,
  },
  "manager-taxi-inchiriere": {
    title: "Manager TAXI / Închiriere",
    total: 60,
    passMark: examPassMarks["manager-taxi-inchiriere"],
    seconds: 60 * 60,
  },
  "sofer-inchiriere": {
    title: "Șofer Închiriere",
    total: 20,
    passMark: examPassMarks["sofer-inchiriere"],
    seconds: 20 * 60,
  },
};

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function formatHMS(totalSeconds: number) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${pad2(h)} : ${pad2(m)} : ${pad2(s)}`;
}

export default function Examen() {
  const { state, key } = useLocation();
const [searchParams] = useSearchParams();
const s = (state as ExamState) || {};

const atestatFromUrl = searchParams.get("atestat");
const examKey = atestatFromUrl === "ca-marfa" || atestatFromUrl === "sofer-taxi" || atestatFromUrl === "sofer-inchiriere" || atestatFromUrl === "manager-taxi-inchiriere"
  ? atestatFromUrl
  : s.atestat === "CPP / CPC Marfa" ? "ca-marfa"
  : s.atestat === "Sofer TAXI" || s.atestat === "Șofer TAXI"
    ? "sofer-taxi"
    : s.atestat === "Sofer Inchiriere" || s.atestat === "Șofer Închiriere"
    ? "sofer-inchiriere"
    : "manager-taxi-inchiriere";

const language = searchParams.get("limba") === "en" ? "en" : "ro";
const config = examConfigs[examKey];
return <QuestionBankLoader key={`${key}-${examKey}-${language}`} category={examKey} language={language} minimum={config.total}>
  {(bank) => <ExamSession config={{ ...config, bank }} candidate={s} />}
</QuestionBankLoader>;
}

function ExamSession({ config, candidate: s }: {
  config: (typeof examConfigs)[keyof typeof examConfigs] & { bank: QuestionItem[] };
  candidate: ExamState;
}) {
  const { t } = useUiLanguage();
  const { title: atestat, total: TOTAL, seconds: INITIAL_SECONDS, bank } = config;
  const nume = s.nume || t("NUME TEST");
  const prenume = s.prenume || t("PRENUME TEST");
  const cnp = s.cnp || "1234455998877";

  // Selectăm întrebări aleatorii din setul categoriei la începutul testului.
const [selectedQuestions] = useState(() => {
  const picked: QuestionItem[] = pickRandomQuestions(bank, TOTAL);

  return picked.map((q: QuestionItem, idx: number) => ({
    ...q,
    examNo: idx + 1,
  }));
});

  const [secondsLeft, setSecondsLeft] = useState(INITIAL_SECONDS);

  const questionNumbers = useMemo(
    () => Array.from({ length: TOTAL }, (_, i) => i + 1),
    [TOTAL]
  );

  const [currentQuestion, setCurrentQuestion] = useState(1);
  const [selected, setSelected] = useState<AnswerKey | null>(null);

  const [savedAnswers, setSavedAnswers] = useState<SavedAnswers>({});
  const [finished, setFinished] = useState(false);
  const [confirmation, setConfirmation] = useState<"save" | "finish" | null>(null);
  const status = useMemo(() => Object.fromEntries(
    selectedQuestions.map((question, index) => {
      const answer = savedAnswers[index + 1];
      return [index + 1, !answer ? "unanswered" : answer === question.correct ? "correct" : "wrong"];
    })
  ), [selectedQuestions, savedAnswers]);

  const correctCount = useMemo(
    () => Object.values(status).filter((v) => v === "correct").length,
    [status]
  );

  const wrongCount = useMemo(
    () => Object.values(status).filter((v) => v === "wrong").length,
    [status]
  );

  const remaining = useMemo(
    () => Object.values(status).filter((v) => v === "unanswered").length,
    [status]
  );

  const complete = finished || wrongCount > TOTAL - config.passMark || remaining === 0 || secondsLeft === 0;
  const blocker = useBlocker(!complete);

  useEffect(() => {
    if (complete && blocker.state === "blocked") blocker.reset();
  }, [complete, blocker]);

  useEffect(() => {
    if (complete) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [complete]);

  useEffect(() => {
    if (complete) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(id);
  }, [complete]);


  const current =
    selectedQuestions[currentQuestion - 1] as
      | (QuestionItem & { examNo: number })
      | undefined;

  const answers = current?.answers ?? [];

  const goToQuestion = (n: number) => {
    if (n < 1 || n > TOTAL) return;
    if (n !== currentQuestion) setSelected(null);
    setCurrentQuestion(n);
  };

  const handleSave = () => {
 if (!selected || secondsLeft === 0) return;
  if (status[currentQuestion] !== "unanswered") return;

  setSavedAnswers((prev) => ({
    ...prev,
    [currentQuestion]: selected,
  }));

    if (currentQuestion < TOTAL) {
      setSelected(null);
      setCurrentQuestion(currentQuestion + 1);
    }
  };

  const handleNext = () => {
    if (currentQuestion < TOTAL) {
      setSelected(null);
      setCurrentQuestion(currentQuestion + 1);
    }
  };

  const handleFinish = () => {
    setConfirmation("finish");
  };

  if (complete) {
    return <Rezultat title={atestat} questions={selectedQuestions} answers={savedAnswers} passMark={config.passMark} timedOut={secondsLeft === 0} />;
  }

return (
  <div className="min-h-screen w-full bg-[#5aa9e6] flex items-center justify-center py-3">
    {blocker.state === "blocked" ? <ConfirmDialog
      message={t("Ești sigur că vrei să ieși? Vei pierde progresul actual.")}
      onCancel={() => blocker.reset()}
      onConfirm={() => blocker.proceed()}
    /> : confirmation && <ConfirmDialog
      message={t(confirmation === "save"
        ? "Salvam raspunsul dat ? Dupa salvare nu veti mai putea accesa aceasta intrebare."
        : "Finalizezi examenul? Răspunsurile nesalvate vor fi considerate fără răspuns.")}
      onCancel={() => setConfirmation(null)}
      onConfirm={() => {
        setConfirmation(null);
        if (confirmation === "save") handleSave();
        else setFinished(true);
      }}
    />}
    {/* CONTAINER PRINCIPAL */}
    <div
      className="
        bg-[#f3f3f3] border border-[#8c8c8c] rounded-sm
        w-[94vw] h-[92dvh]
        lg:w-[60vw] lg:h-[90vh]
        overflow-y-auto
      "
    >

      <div className="relative flex min-h-full flex-col bg-[#ffffff]">

        {/* HEADER */}
        <div className="border-b border-[#bdbdbd] px-3 md:px-4 py-2 pt-3 md:pt-3">
          <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr_170px] gap-2 lg:gap-4 items-start">
            <div className="text-[11px] md:text-[12px] text-black leading-tight">
              <div className="font-semibold">{t("Total intrebari:")} {TOTAL}</div>
              <div className="font-semibold">{t("Ramase:")} {remaining}</div>
              <div className="font-semibold">{t("Corecte:")} {correctCount}</div>
              <div className="font-semibold">{t("Gresite:")} {wrongCount}</div>
            </div>

            <div>
              <div className="grid grid-cols-10 lg:grid-cols-12 gap-[3px]">
                {questionNumbers.map((n) => {
                  const st = status[n];
                  const base =
                    "h-[18px] lg:h-[20px] border border-[#8f8f8f] text-[10px] lg:text-[11px] leading-none";
                  const bg =
                    st === "wrong"
                      ? "bg-red-600 text-white"
                      : st === "correct"
                      ? "bg-[#5cb85c] text-white"
                      : "bg-[#efefef] text-black";
                  const active =
                    n === currentQuestion ? "outline outline-2 outline-[#6aa9d8]" : "";

                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => goToQuestion(n)}
                      className={[base, bg, active].join(" ")}
                    >
                      {n}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="text-left lg:text-right">
              <div className="text-[11px] lg:text-[12px] font-semibold text-black">
                {t("Timp ramas:")}
              </div>
              <div className="mt-1 text-[18px] lg:text-[20px] font-bold text-[#0b5fa5] leading-none">
                {formatHMS(secondsLeft)}
                {secondsLeft === 0 && <p role="status" className="mt-2 text-sm text-red-600">{t("Timpul a expirat.")}</p>}
              </div>
            </div>
          </div>
        </div>

        {/* CONTENT (curge normal, NU flex-1, NU overflow) */}
        <div className="px-3 md:px-4 py-3">
          <div className="flex flex-col gap-2">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-[18px] md:text-[22px] font-bold text-[#0b5fa5] leading-tight">
                  {t(atestat)}
                </h2>

                <div className="mt-1 text-[11px] md:text-[12px] font-bold text-red-600 leading-tight">
                  {nume} {prenume} [{t("CNP")}: {cnp}]
                </div>

                <div className="mt-2 text-[12px] md:text-[13px] text-black">
                  <span className="font-semibold">{t("Intrebarea nr. :")}</span>{" "}
                  <span className="font-semibold">{currentQuestion}</span>
                </div>
              </div>

            </div>

            {/* ÎNTREBARE */}
            <div className="border-2 border-[#777777] rounded-[4px] bg-[#E2E2E2] min-w-0 shrink-0 [overflow-wrap:anywhere] px-3 py-3 text-[18px] md:text-[20px] text-black leading-relaxed !font-normal">
              {current?.text || t("Intrebare indisponibila.")}
              <QuestionImages images={current?.images} />
            </div>

            <div className="text-[12px] md:text-[13px] text-black">{t("Raspunsuri:")}</div>

            {/* RĂSPUNSURI */}
            <div className="border-2 border-[#777777] rounded-[4px] bg-[#E2E2E2] px-3 py-2 h-auto">
              <div className="space-y-3 text-[18px] md:text-[20px] text-black leading-relaxed [overflow-wrap:anywhere]">
                {answers.map((a) => (
                  <label key={a.key} className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="r"
                      className="mt-[6px] shrink-0"
                      disabled={secondsLeft === 0 || status[currentQuestion] !== "unanswered"}
                      checked={selected === a.key}
                      onChange={() => setSelected(a.key)}
                    />
                    <span className="min-w-0 flex-1">{a.text}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Actions sit directly below the answers on every screen size. */}
        <div className="shrink-0 px-2 md:px-4 pb-3 pt-2 border-t border-[#bdbdbd] bg-[#f3f3f3]">
          <div className="grid grid-cols-3 items-stretch gap-1.5 text-[11px] leading-tight sm:gap-2 sm:text-[12px] md:gap-4 md:text-[14px]">
            <button
              onClick={handleNext}
              className="min-h-11 min-w-0 break-words bg-[#d9d9d9] border border-[#9c9c9c] rounded-lg px-1 py-3 sm:px-2 text-black font-semibold hover:bg-[#cfcfcf] transition"
            >
              {t("Intrebarea urmatoare")}
            </button>

            <button
              onClick={() => setConfirmation("save")}
              disabled={!selected || secondsLeft === 0 || status[currentQuestion] !== "unanswered"}
              className={`min-h-11 min-w-0 break-words rounded-lg px-1 py-3 sm:px-2 font-semibold transition ${
                selected
                  ? "bg-[#d9d9d9] border border-[#9c9c9c] text-black hover:bg-[#cfcfcf]"
                  : "bg-[#e5e5e5] border border-[#c5c5c5] text-gray-400 cursor-not-allowed"
              }`}
            >
              {t("Salvare raspuns")}
            </button>
            <button
              type="button"
              onClick={handleFinish}
              className={`min-h-11 min-w-0 break-words rounded-lg px-1 py-3 sm:px-2 font-bold text-white transition-colors ${
                correctCount >= config.passMark ? "bg-green-600" : "bg-red-600"
              }`}
            >
              {t("Finalizare examen")}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
);
}
