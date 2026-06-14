import { useState, useContext, useEffect } from "react";
import { AppContext } from "../context/AppContext";
import { CalcShell, CalcCard, Label, ResultBox, FormulaBox, SectionTitle, ResultRow, NumInput } from "../components/UI";
import { MapPin, ChevronDown, ChevronUp } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

function FaqItem({ question, answer, dark, isLast }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`border-b ${dark ? "border-gray-800" : "border-gray-200"} ${isLast ? "border-b-0" : ""}`}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between py-5 text-left gap-4"
      >
        <span className={`text-base font-medium ${dark ? "text-gray-100" : "text-gray-800"}`}>
          {question}
        </span>
        {open ? (
          <ChevronUp size={18} className={`flex-shrink-0 ${dark ? "text-gray-400" : "text-gray-500"}`} />
        ) : (
          <ChevronDown size={18} className={`flex-shrink-0 ${dark ? "text-gray-400" : "text-gray-500"}`} />
        )}
      </button>
      {open && (
        <div className={`pb-5 text-sm leading-relaxed ${dark ? "text-gray-400" : "text-gray-600"}`}>
          {answer}
        </div>
      )}
    </div>
  );
}

export default function UnusedLandTax() {
  const { tr, dark, currency, fmt } = useContext(AppContext);

  const [landValue, setLandValue] = useState(0);
  const [hectares, setHectares] = useState(0);
  const [result, setResult] = useState({ taxableArea: 0, taxBase: 0, tax: 0 });

  useEffect(() => {
    const area = Math.max(0, hectares);
    const taxableArea = Math.max(0, area - 5);
    const base = landValue * taxableArea;
    const tax = taxableArea > 0 ? base * 0.02 : 0;
    setResult({ taxableArea, taxBase: base, tax });
  }, [landValue, hectares]);

  const exemptionRows = [
    { category: tr("exemptAgricultural"), detail: tr("exemptAgricultural") },
    { category: tr("exemptGovernment"),   detail: tr("exemptGovernment") },
    { category: tr("exemptStateLease"),   detail: tr("exemptStateLease") },
    { category: tr("exemptSEZ"),          detail: tr("exemptSEZ") },
    { category: tr("exemptDiplomatic"),   detail: tr("exemptDiplomatic") },
    { category: tr("exemptPropertyTaxPaid"), detail: tr("exemptPropertyTaxPaid") },
  ];

  // ── Donut data — mirrors WHT style ───────────────────────────
  const TAX_RATE = 0.02;
  const donutData =
    result.taxBase > 0
      ? [
          {
            name: tr("taxBaseLabel"),
            value: Math.round(result.taxBase - result.tax),
            color: "#06b6d4",
            percentage: ((( result.taxBase - result.tax) / result.taxBase) * 100).toFixed(0),
          },
          {
            name: tr("taxPayable"),
            value: Math.round(result.tax),
            color: "#f59e0b",
            percentage: ((result.tax / result.taxBase) * 100).toFixed(0),
          },
        ].filter((d) => d.value > 0)
      : [
          { name: tr("taxBaseLabel"), value: 1, color: "#06b6d4", percentage: "98" },
          { name: tr("taxPayable"),   value: 1, color: "#f59e0b", percentage: "2"  },
        ];

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const data = payload[0].payload;
    const amount =
      result.taxBase > 0
        ? data.color === "#f59e0b"
          ? result.tax
          : result.taxBase - result.tax
        : 0;
    return (
      <div className={`px-3 py-2 rounded-xl shadow-lg text-xs font-semibold border ${dark ? "bg-gray-800 border-gray-700 text-white" : "bg-white border-gray-100 text-gray-800"}`}>
        <p>{data.name}</p>
        <p className="font-black mt-0.5" style={{ color: data.color }}>{data.percentage}%</p>
        <p className={`text-xs mt-1 ${dark ? "text-gray-500" : "text-gray-400"}`}>{fmt(amount)}</p>
      </div>
    );
  };

const faqItems = [
  { q: tr("unusedLandFaqQ1"), a: tr("unusedLandFaqA1") },
  { q: tr("unusedLandFaqQ2"), a: tr("unusedLandFaqA2") },
  { q: tr("unusedLandFaqQ3"), a: tr("unusedLandFaqA3") },
  { q: tr("unusedLandFaqQ4"), a: tr("unusedLandFaqA4") },
  { q: tr("unusedLandFaqQ5"), a: tr("unusedLandFaqA5") },
];

  return (
    <CalcShell
      title={tr("unusedLand")}
      badge="Land"
      color="#f59e0b"
      lightBg="#fffbeb"
      darkBg="#451a03"
      icon={MapPin}
    >
      {/* ── DESCRIPTION BANNER ── */}
      <div className={`mb-5 px-6 py-4 rounded-2xl ${dark ? "bg-gray-800/60" : "bg-amber-50"}`}>
        <p className={`text-sm leading-relaxed ${dark ? "text-gray-300" : "text-gray-600"}`}>
          {tr("unusedLandDescription")}
        </p>
      </div>

      {/* ── MAIN GRID ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* LEFT COLUMN */}
        <div className="space-y-5">

          {/* Inputs */}
          <CalcCard>
            <SectionTitle>{tr("landValuePerHectare")}</SectionTitle>
            <NumInput
              value={landValue}
              onChange={setLandValue}
              dark={dark}
              placeholder={currency === "USD" ? "0.00" : "0"}
            />
            <div className="mt-4">
              <Label>{tr("landAreaHectares")}</Label>
              <NumInput value={hectares} onChange={setHectares} dark={dark} placeholder="0" />
            </div>
          </CalcCard>

          {/* Formula card — same column, not full-width */}
          <CalcCard>
            <SectionTitle>{tr("formula")}</SectionTitle>
            <FormulaBox formula={tr("formula_unusedland")} />
          </CalcCard>

          <CalcCard>
            <SectionTitle>{tr("unusedLandNoteTitle")}</SectionTitle>
            <div className="space-y-3">
              {[
                { label: tr("unusedLandNote1Label"), desc: tr("unusedLandNote1Desc") },
                { label: tr("unusedLandNote2Label"), desc: tr("unusedLandNote2Desc") },
                { label: tr("unusedLandNote3Label"), desc: tr("unusedLandNote3Desc") },
                { label: tr("unusedLandNote4Label"), desc: tr("unusedLandNote4Desc") },
              ].map((item, i) => (
                <div key={i} className="flex gap-2 text-sm">
                  <span className={`mt-0.5 shrink-0 ${dark ? "text-amber-400" : "text-amber-500"}`}>•</span>
                  <span className={dark ? "text-gray-400" : "text-gray-600"}>
                    <span className={`font-semibold ${dark ? "text-gray-200" : "text-gray-800"}`}>{item.label}</span>
                    {" "}{item.desc}
                  </span>
                </div>
              ))}
              <p className={`text-sm mt-3 pt-3 border-t leading-relaxed ${dark ? "border-gray-700 text-gray-400" : "border-gray-100 text-gray-600"}`}>
                {tr("unusedLandNoteFooter")}
              </p>
            </div>
          </CalcCard>

        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-5">

          {/* Result boxes */}
          <CalcCard>
            <div className="grid grid-cols-2 gap-3">
              <ResultBox label={tr("taxableAreaLabel")} value={`${result.taxableArea.toLocaleString("en-US")} ha`} />
              <ResultBox label={tr("taxPayable")} value={fmt(result.tax)} accent />
            </div>
          </CalcCard>

          {/* Donut chart — WHT style */}
          <CalcCard>
            <SectionTitle>{tr("landBreakdownTitle")}</SectionTitle>
            <div className="flex items-center justify-center gap-8">
              <div style={{ width: "200px", height: "200px" }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={85}
                      paddingAngle={result.taxBase > 0 ? 2 : 0}
                      dataKey="value"
                    >
                      {donutData.map((e, i) => (
                        <Cell key={i} fill={e.color} strokeWidth={0} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-col gap-3">
                {donutData.map((entry, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded" style={{ backgroundColor: entry.color }} />
                    <span className={`text-sm font-medium ${dark ? "text-gray-300" : "text-gray-700"}`}>
                      {entry.name} {entry.percentage}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </CalcCard>

          {/* Breakdown rows — WHT style */}
          <CalcCard>
            <SectionTitle>{tr("breakdown")}</SectionTitle>
            <ResultRow label={tr("landAreaHectares")}     value={`${hectares.toLocaleString("en-US")} ha`} />
            <ResultRow label={tr("taxableAreaLabel")}     value={`${result.taxableArea.toLocaleString("en-US")} ha`} />
            <ResultRow label={tr("landValuePerHectare")}  value={fmt(landValue)} />
            <ResultRow label={tr("landTaxBaseStep")}      value={fmt(result.taxBase)} />
            <ResultRow label={tr("landTaxRateStep")}      value="2%" />
            <ResultRow label={tr("taxPayable")}           value={fmt(result.tax)} bold />
          </CalcCard>

        </div>
      </div>

      {/* ── EXEMPTIONS TABLE ── */}
      <div className={`mt-6 rounded-2xl border overflow-hidden ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 py-4">
          <h2 className={`text-sm font-bold uppercase tracking-wider ${dark ? "text-gray-500" : "text-gray-400"}`}>
            {tr("unusedLandExemptionsTitle")}
          </h2>
        </div>
       <table className="w-full">
      <thead>
        <tr className={`text-xs font-bold uppercase tracking-wider border-t ${dark ? "border-gray-800 text-gray-500" : "border-gray-100 text-gray-400"}`}>
         
        </tr>
      </thead>
      <tbody>
        {exemptionRows.map((row, i) => (
          <tr key={i} className={`border-t text-sm ${dark ? "border-gray-800" : "border-gray-100"}`}>
            <h2 className={`px-6 py-4 font-semibold ${dark ? "text-gray-300" : "text-gray-700"}`}>{row.category}</h2>
          </tr>
        ))}
      </tbody>
    </table>
      </div>

      {/* ── FAQ ── */}
      <div className={`mt-8 rounded-2xl border ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 pt-6 pb-2">
          <h2 className={`text-xl font-bold ${dark ? "text-white" : "text-gray-900"}`}>
            {tr("annualFaqTitle")}
          </h2>
          <h2 className={`text-xl font-bold ${dark ? "text-white" : "text-gray-900"}`}>
            {tr("faqTitle")}
          </h2>
        </div>
        <div className="px-6 pb-4">
          {faqItems.map((item, i) => (
            <FaqItem key={i} question={item.q} answer={item.a} dark={dark} isLast={i === faqItems.length - 1} />
          ))}
        </div>
      </div>

    </CalcShell>
  );
}