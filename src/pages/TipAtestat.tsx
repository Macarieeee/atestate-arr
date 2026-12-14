import { useUiLanguage } from "../uiLanguage";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";

type TipAtestatRow = {
  tip: string;
  stare: string;
  ora: string;
};

export default function TipAtestat() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { language, t } = useUiLanguage();
  const selectedAtestat = searchParams.get("atestat");
  const location = useLocation() as { state?: { code?: string } };

  const codGenerat = location?.state?.code ?? "";

  const candidat = {
    cod: codGenerat || "162377152",
    nume: t("NUME TEST"),
    prenume: t("PRENUME TEST"),
    cnp: "1234455998877",
  };

const allRows: TipAtestatRow[] = [
  { tip: "CPP / CPC Marfa", stare: "Neinceput", ora: "" },
  { tip: "Sofer TAXI", stare: "Neinceput", ora: "" },
  { tip: "Manager TAXI / inchiriere", stare: "Neinceput", ora: "" },
  { tip: "Sofer Inchiriere", stare: "Neinceput", ora: "" },
];
const rows = allRows.filter((row) => {
  if (selectedAtestat === "ca-marfa") return row.tip === "CPP / CPC Marfa";
  if (selectedAtestat === "sofer-taxi") return row.tip === "Sofer TAXI";
  if (selectedAtestat === "sofer-inchiriere") return row.tip === "Sofer Inchiriere";
  if (selectedAtestat === "manager-taxi-inchiriere") return row.tip === "Manager TAXI / inchiriere";
  return true;
});

const handleSelectTestPartial = (row: TipAtestatRow) => {
  const key =
    row.tip === "CPP / CPC Marfa" ? "ca-marfa" : row.tip === "Sofer TAXI" ? "sofer-taxi" : row.tip === "Sofer Inchiriere" ? "sofer-inchiriere" : "manager-taxi-inchiriere";

  navigate(`/examen?atestat=${key}&limba=${language}`, {
    state: {
      atestat: row.tip,
      nume: candidat.nume,
      prenume: candidat.prenume,
      cnp: candidat.cnp,
    },
  });
};
  const handleSelectToateIntrebarile = (row: TipAtestatRow) => {
  const key =
    row.tip === "CPP / CPC Marfa" ? "ca-marfa" : row.tip === "Sofer TAXI" ? "sofer-taxi" : row.tip === "Sofer Inchiriere" ? "sofer-inchiriere" : "manager-taxi-inchiriere";

  // folosim query param ca sa mearga si la refresh / share link
  navigate(`/toate-intrebarile?atestat=${key}&limba=${language}`, {
    state: {
      atestat: row.tip,
      nume: candidat.nume,
      prenume: candidat.prenume,
      cnp: candidat.cnp,
    },
  });
};

  return (
    <div className="min-h-screen w-full bg-[#5aa9e6] flex items-center justify-center py-4">
      {/* CONTAINER PRINCIPAL */}
      <div
        className="
          bg-[#f3f3f3] border border-[#8c8c8c] overflow-hidden rounded-sm
          w-[94vw] h-[92vh]
          md:w-[60vw] md:h-[90vh]
          flex flex-col
        "
      >
        {/* fără scroll în container */}
<div className="flex-1 min-h-0 overflow-y-auto">
  <div className="origin-top scale-[0.82] sm:scale-[0.88] md:scale-100">
    <main className="px-3 md:px-8 pt-3 md:pt-6 pb-4 md:pb-10">
              <h1 className="text-[20px] md:text-[28px] font-bold text-[#0b5fa5]">
                {t("Selectie tip atestat")}
              </h1>

              {/* CARD INFO SUS */}
              <section className="mt-3 md:mt-4 w-full border border-[#8c8c8c] bg-[#e6e6e6] px-3 md:px-6 py-3 md:py-4 rounded-md">
                <div className="grid grid-cols-1 md:grid-cols-[160px_1fr] gap-y-2 text-[13px] md:text-[15px] text-black">
                  <div className="font-bold">{t("Cod")}</div>
                  <div className="font-bold">{candidat.cod}</div>

                  <div className="font-bold">{t("Nume")}</div>
                  <div className="font-bold">{candidat.nume}</div>

                  <div className="font-bold">{t("Prenume")}</div>
                  <div className="font-bold">{candidat.prenume}</div>

                  <div className="font-bold">{t("CNP")}</div>
                  <div className="font-bold">{candidat.cnp}</div>
                </div>
              </section>

              {/* DESKTOP TABLE (ca în screenshot) */}
              <section className="hidden md:block mt-4">
                <div className="w-full border border-[#2f2f2f] bg-white">
                  {/* header */}
                  <div className="grid grid-cols-[1.4fr_0.6fr_0.8fr_0.8fr] border-b border-[#2f2f2f] text-[14px] font-bold">
                    <div className="px-2 py-2 border-r border-[#2f2f2f]">
                      {t("Tip atestat")}
                    </div>
                    <div className="px-2 py-2 border-r border-[#2f2f2f]">
                      {t("Stare")}
                    </div>
                    <div className="px-2 py-2 border-r border-[#2f2f2f]">
                      {t("Toate intrebarile")}
                    </div>
                    <div className="px-2 py-2">{t("Test Partial")}</div>
                  </div>

                  {/* rows */}
                  {rows.map((r, idx) => (
                    <div
                      key={`${r.tip}-${idx}`}
                      className="grid grid-cols-[1.4fr_0.6fr_0.8fr_0.8fr] border-b border-[#2f2f2f] text-[14px]"
                    >
                      <div className="px-2 py-3 border-r border-[#2f2f2f]">
                        {t(r.tip)}
                      </div>

                      <div className="px-2 py-3 border-r border-[#2f2f2f]">
                        {t(r.stare)}
                      </div>

                      {/* BUTON TOATE INTREBARILE */}
                      <div className="px-2 py-2 border-r border-[#2f2f2f] flex items-center justify-center">
                        <button
                          onClick={() => handleSelectToateIntrebarile(r)}
                          className="h-[42px] w-[100px] border border-[#7f7f7f] bg-[#d6d6d6] font-bold rounded-md shadow-sm"
                        >
                          {t("Selecteaza")}
                        </button>
                      </div>

                      {/* BUTON TEST PARTIAL */}
                      <div className="px-2 py-2 flex items-center justify-center">
                        <button
                          onClick={() => handleSelectTestPartial(r)}
                          className="h-[42px] w-[100px] border border-[#7f7f7f] bg-[#d6d6d6] font-bold rounded-md shadow-sm"
                        >
                          {t("Selecteaza")}
                        </button>
                      </div>
                    </div>
                  ))}

                  {/* empty rows */}
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div
                      key={`empty-${i}`}
                      className="grid grid-cols-[1.4fr_0.6fr_0.8fr_0.8fr] border-b border-[#2f2f2f]"
                    >
                      <div className="h-[52px] border-r border-[#2f2f2f]" />
                      <div className="h-[52px] border-r border-[#2f2f2f]" />
                      <div className="h-[52px] border-r border-[#2f2f2f]" />
                      <div className="h-[52px]" />
                    </div>
                  ))}
                </div>
              </section>

              {/* MOBILE (cards) - ACUM cu 2 variante */}
              <section className="md:hidden mt-3">
                <div className="space-y-2">
                  {rows.map((r, idx) => (
                    <div
                      key={`${r.tip}-${idx}`}
                      className="w-full border border-[#2f2f2f] bg-white rounded-md px-3 py-2"
                    >
                      <div className="text-[13px] font-bold text-black leading-snug">
                        {t(r.tip)}
                      </div>

                      <div className="mt-1 text-[12px] text-black flex items-center justify-between">
                        <span className="font-bold">{t("Stare:")}</span>
                        <span className="font-bold">{t(r.stare)}</span>
                      </div>

                      <div className="text-[12px] text-black flex items-center justify-between">
                        <span className="font-bold">{t("Ora:")}</span>
                        <span className="font-bold">{r.ora || "-"}</span>
                      </div>

                      {/* ✅ 2 butoane pe mobil */}
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <button
                          onClick={() => handleSelectToateIntrebarile(r)}
                          className="h-[40px] w-full border border-[#7f7f7f] bg-[#d6d6d6] font-bold rounded-md text-[13px]"
                        >
                          {t("Toate întrebările")}
                        </button>

                        <button
                          onClick={() => handleSelectTestPartial(r)}
                          className="h-[40px] w-full border border-[#7f7f7f] bg-[#d6d6d6] font-bold rounded-md text-[13px]"
                        >
                          {t("Test parțial")}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* BUTON INAPOI */}
              <div className="mt-4 md:mt-16">
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="
                    h-[54px] md:h-[78px]
                    w-full md:w-[240px]
                    border border-[#7f7f7f]
                    bg-[#d6d6d6]
                    text-[16px] md:text-[18px]
                    font-bold
                    rounded-md
                    shadow-sm
                  "
                >
                  {t("Inapoi")}
                </button>
              </div>
            </main>
          </div>
        </div>
      </div>
    </div>
  );
}
