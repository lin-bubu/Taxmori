import { useState, useContext, useEffect } from "react";
import { AppContext } from "../context/AppContext";
import { CalcShell, CalcCard, Label, ResultBox, ResultRow, FormulaBox, SectionTitle } from "../components/UI";
import { FileText, ChevronDown, ChevronUp } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

// ── FAQ accordion item ────────────────────────────────────────
function FaqItem({ question, answer, dark, isLast }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`border-b ${dark ? "border-gray-800" : "border-gray-200"} ${isLast ? "border-b-0" : ""}`}>
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between py-5 text-left gap-4"
      >
        <span className={`text-base font-medium ${dark ? "text-gray-100" : "text-gray-800"}`}>
          {question}
        </span>
        {open
          ? <ChevronUp size={18} className={`flex-shrink-0 ${dark ? "text-gray-400" : "text-gray-500"}`} />
          : <ChevronDown size={18} className={`flex-shrink-0 ${dark ? "text-gray-400" : "text-gray-500"}`} />
        }
      </button>
      {open && (
        <div className={`pb-5 text-sm leading-relaxed ${dark ? "text-gray-400" : "text-gray-600"}`}>
          {answer}
        </div>
      )}
    </div>
  );
}

// ── Currency formatting helper ────────────────────────────────
function formatCurrency(value, currency) {
  if (currency === "USD") {
    return "$" + Number(value / 4000).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  return Number(Math.round(value)).toLocaleString("en-US") + " ៛";
}

// ── Patent fee definitions ────────────────────────────────────
// Small: 400,000 KHR/yr
// Medium: 1,200,000 KHR/yr
// Large tier 1 (turnover 2,000–10,000 billion KHR): 3,000,000 KHR/yr
// Large tier 2 (turnover > 10,000 billion KHR): 5,000,000 KHR/yr

const TAXPAYER_CLASSES = [
  { key: "small",       labelKey: "patentClassSmall",  hintKey: "patentClassHint_small",       fee: 400000  },
  { key: "medium",      labelKey: "patentClassMedium", hintKey: "patentClassHint_medium",      fee: 1200000 },
  { key: "large_tier1", labelKey: "patentClassLarge1", hintKey: "patentClassHint_large_tier1", fee: 3000000 },
  { key: "large_tier2", labelKey: "patentClassLarge2", hintKey: "patentClassHint_large_tier2", fee: 5000000 },
];

// ── Main calculator ───────────────────────────────────────────
export default function PatentTax() {
  const { tr, dark, currency } = useContext(AppContext);

  const [classKey, setClassKey]       = useState("small");
  const [semester, setSemester]       = useState("first");  // "first" | "second"
  const [isNew, setIsNew]             = useState(false);    // new business?
  const [branchCount, setBranchCount] = useState(1);        // number of separate-province branches

  const [result, setResult] = useState({
    baseFee: 400000,
    semesterMultiplier: 1,
    perUnit: 400000,
    total: 400000,
    classKey: "small",
  });

  // Compute result whenever inputs change
  useEffect(() => {
    const cls = TAXPAYER_CLASSES.find(c => c.key === classKey) || TAXPAYER_CLASSES[0];
    const multiplier = isNew && semester === "second" ? 0.5 : 1;
    const perUnit = cls.fee * multiplier;
    const branches = Math.max(1, branchCount);
    const total = perUnit * branches;

    setResult({
      baseFee: cls.fee,
      semesterMultiplier: multiplier,
      perUnit,
      total,
      classKey,
    });
  }, [classKey, semester, isNew, branchCount]);

  const fmtC = (v) => formatCurrency(v, currency);

  // Donut: if new biz in S2 → 50% paid; otherwise 100% paid
  const paidPct  = Math.round(result.semesterMultiplier * 100);
  const savedPct = 100 - paidPct;

  const donutData = savedPct > 0
    ? [
        { name: tr("patentAmountDue"), value: paidPct,  color: "#10b981", percentage: paidPct  },
        { name: tr("patentDiscount"),  value: savedPct, color: "#f59e0b", percentage: savedPct },
      ]
    : [
        { name: tr("patentAmountDue"), value: 1, color: "#10b981", percentage: 100 },
      ];

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const data = payload[0].payload;
    return (
      <div className={`px-3 py-2 rounded-xl shadow-lg text-xs font-semibold border ${dark ? "bg-gray-800 border-gray-700 text-white" : "bg-white border-gray-100 text-gray-800"}`}>
        <p>{data.name}</p>
        <p className="font-black mt-0.5" style={{ color: data.color }}>{data.percentage}%</p>
      </div>
    );
  };

  const exemptionRows = [
    { category: tr("patentExemptNGOCategory"),  detail: tr("patentExemptNGODetail")  },
    { category: tr("patentExemptGovCategory"),  detail: tr("patentExemptGovDetail")  },
    { category: tr("patentExemptAgriCategory"), detail: tr("patentExemptAgriDetail") },
  ];

  const faqItems = [
    { q: tr("patentFaqQ1"), a: tr("patentFaqA1") },
    { q: tr("patentFaqQ2"), a: tr("patentFaqA2") },
    { q: tr("patentFaqQ3"), a: tr("patentFaqA3") },
    { q: tr("patentFaqQ4"), a: tr("patentFaqA4") },
    { q: tr("patentFaqQ5"), a: tr("patentFaqA5") },
    { q: tr("patentFaqQ6"), a: tr("patentFaqA6") },
  ];

  return (
    <CalcShell
      title={tr("patent")}
      badge="Patent"
      color="#10b981"
      lightBg="#ecfdf5"
      darkBg="#064e3b"
      icon={FileText}
    >
      {/* ── DESCRIPTION BANNER ── */}
      <div className={`mb-5 px-6 py-4 rounded-2xl ${dark ? "bg-gray-800/60" : "bg-emerald-50"}`}>
        <p className={`text-sm leading-relaxed ${dark ? "text-gray-300" : "text-gray-600"}`}>
          {tr("patentDescription")}
        </p>
      </div>

      {/* ── MAIN GRID ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* LEFT COLUMN */}
        <div className="space-y-5">

          {/* Taxpayer class selector */}
          <CalcCard>
            <SectionTitle>{tr("patentTaxpayerClass")}</SectionTitle>
            <div className="space-y-2">
              {TAXPAYER_CLASSES.map(({ key, labelKey, hintKey, fee }) => (
                <button
                  key={key}
                  onClick={() => setClassKey(key)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-left transition-all
                    ${classKey === key
                      ? dark ? "bg-emerald-900/20 border-emerald-700/40" : "bg-emerald-50 border-emerald-200"
                      : dark ? "border-gray-800 hover:border-gray-700" : "border-gray-100 hover:border-gray-200"
                    }`}
                >
                  <div>
                    <p className={`text-sm font-semibold ${dark ? "text-white" : "text-gray-800"}`}>
                      {tr(labelKey)}
                    </p>
                    <p className={`text-xs mt-0.5 ${dark ? "text-gray-500" : "text-gray-400"}`}>
                      {tr(hintKey)}
                    </p>
                  </div>
                  <span className="text-sm font-black ml-3 flex-shrink-0 text-emerald-500">
                    {Number(fee).toLocaleString("en-US")} ៛
                  </span>
                </button>
              ))}
            </div>
          </CalcCard>

          {/* Business status card */}
          <CalcCard>
            <SectionTitle>{tr("patentBusinessStatus")}</SectionTitle>

            {/* Existing vs New toggle */}
            <div className="flex rounded-xl overflow-hidden border-2 border-gray-200 mb-4" style={{ borderColor: dark ? "#374151" : "#e5e7eb" }}>
              {[
                { v: false, label: tr("patentExisting") },
                { v: true,  label: tr("patentNew") },
              ].map(({ v, label }) => (
                <button
                  key={String(v)}
                  onClick={() => setIsNew(v)}
                  className={`flex-1 py-2.5 text-sm font-semibold transition-colors
                    ${isNew === v
                      ? dark ? "bg-emerald-600 text-white" : "bg-emerald-500 text-white"
                      : dark ? "bg-transparent text-gray-400 hover:text-gray-200" : "bg-transparent text-gray-500 hover:text-gray-700"
                    }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Semester picker — new businesses only */}
            {isNew && (
              <div className="space-y-2 mb-4">
                <p className={`text-xs font-semibold uppercase tracking-wider ${dark ? "text-gray-500" : "text-gray-400"}`}>
                  {tr("patentStartSemester")}
                </p>
                <div className="flex rounded-xl overflow-hidden border-2" style={{ borderColor: dark ? "#374151" : "#e5e7eb" }}>
                  {[
                    { v: "first",  label: tr("patentSem1") },
                    { v: "second", label: tr("patentSem2") },
                  ].map(({ v, label }) => (
                    <button
                      key={v}
                      onClick={() => setSemester(v)}
                      className={`flex-1 py-2.5 text-xs font-semibold transition-colors leading-tight px-2
                        ${semester === v
                          ? dark ? "bg-amber-600 text-white" : "bg-amber-500 text-white"
                          : dark ? "bg-transparent text-gray-400 hover:text-gray-200" : "bg-transparent text-gray-500 hover:text-gray-700"
                        }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className={`p-3 rounded-xl text-sm font-semibold ${dark ? "bg-gray-800 text-gray-300" : "bg-gray-50 text-gray-600"}`}>
                  {tr("patentRateApplied")}{" "}
                  <span className="text-emerald-500">{semester === "second" ? "50%" : "100%"}</span>
                  <span className={`ml-2 text-xs ${dark ? "text-gray-500" : "text-gray-400"}`}>
                    {semester === "second" ? tr("patentHalfYear") : tr("patentFullYear")}
                  </span>
                </div>
              </div>
            )}

            {/* Deadline note */}
            <div className={`p-3 rounded-xl text-xs leading-relaxed ${dark ? "bg-gray-800 text-gray-400" : "bg-gray-50 text-gray-500"}`}>
              {isNew ? tr("patentDeadlineNew") : tr("patentDeadlineExisting")}
            </div>
          </CalcCard>

          {/* Branch counter */}
          <CalcCard>
            <SectionTitle>{tr("patentBranches")}</SectionTitle>
            <p className={`text-xs mb-3 ${dark ? "text-gray-500" : "text-gray-400"}`}>
              {tr("patentBranchNote")}
            </p>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setBranchCount(c => Math.max(1, c - 1))}
                className={`w-10 h-10 rounded-xl font-bold text-lg border-2 flex items-center justify-center transition-colors
                  ${dark ? "border-gray-700 text-gray-300 hover:border-emerald-500" : "border-gray-200 text-gray-700 hover:border-emerald-400"}`}
              >−</button>
              <span className={`text-2xl font-black flex-1 text-center ${dark ? "text-white" : "text-gray-900"}`}>
                {branchCount}
              </span>
              <button
                onClick={() => setBranchCount(c => c + 1)}
                className={`w-10 h-10 rounded-xl font-bold text-lg border-2 flex items-center justify-center transition-colors
                  ${dark ? "border-gray-700 text-gray-300 hover:border-emerald-500" : "border-gray-200 text-gray-700 hover:border-emerald-400"}`}
              >+</button>
            </div>
          </CalcCard>

        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-5">

          {/* Result boxes */}
          <CalcCard>
            <div className="grid grid-cols-2 gap-3">
              <ResultBox label={tr("patentAnnualFee")} value={fmtC(result.perUnit)} accent />
              <ResultBox label={tr("patentTotalDue")}  value={fmtC(result.total)} />
            </div>
          </CalcCard>

          {/* Donut chart */}
          <CalcCard>
            <SectionTitle>{tr("patentPaymentBreakdown")}</SectionTitle>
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
                      paddingAngle={donutData.length > 1 ? 2 : 0}
                      dataKey="value"
                    >
                      {donutData.map((e, i) => <Cell key={i} fill={e.color} strokeWidth={0} />)}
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

          {/* Breakdown rows */}
          <CalcCard>
            <SectionTitle>{tr("breakdown")}</SectionTitle>
            <ResultRow label={tr("patentBaseRate")}    value={fmtC(result.baseFee)} />
            <ResultRow label={tr("patentMultiplier")}  value={`${paidPct}%`} />
            <ResultRow label={tr("patentPerUnit")}     value={fmtC(result.perUnit)} />
            <ResultRow label={tr("patentBranchCount")} value={`× ${branchCount}`} />
            <ResultRow label={tr("patentTotalDue")}    value={fmtC(result.total)} bold />
          </CalcCard>

        </div>
      </div>

      {/* ── FULL-WIDTH FORMULA ── */}
      <CalcCard className="mt-6">
        <SectionTitle>{tr("formula")}</SectionTitle>
        <FormulaBox formula={tr("formula_patent")} />
      </CalcCard>

      {/* ── FULL-WIDTH ABOUT ── */}
      <div className={`mt-6 rounded-2xl border overflow-hidden ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 py-4">
          <h2 className={`text-sm font-bold uppercase tracking-wider ${dark ? "text-gray-500" : "text-gray-400"}`}>
            {tr("aboutPatent")}
          </h2>
        </div>
        <div className={`px-6 pb-5 grid grid-cols-1 gap-x-10 gap-y-2 border-t text-sm leading-relaxed ${dark ? "border-gray-800 text-gray-400" : "border-gray-100 text-gray-600"}`}>
          {[
            tr("patentAbout1"),
            tr("patentAbout2"),
            tr("patentAbout3"),
            tr("patentAbout4"),
            tr("patentAbout5"),
          ].map((line, i) => (
            <div key={i} className="flex gap-2 pt-3">
              <span className={`mt-0.5 shrink-0 ${dark ? "text-emerald-400" : "text-emerald-500"}`}>•</span>
              <span>{line}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── FULL-WIDTH EXEMPTION TABLE ── */}
      <div className={`mt-6 rounded-2xl border overflow-hidden ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 py-4">
          <h2 className={`text-sm font-bold uppercase tracking-wider ${dark ? "text-gray-500" : "text-gray-400"}`}>
            {tr("patentExemptionsTitle")}
          </h2>
        </div>
        <table className="w-full">
          <thead>
            <tr className={`text-xs font-bold uppercase tracking-wider border-t ${dark ? "border-gray-800 text-gray-500" : "border-gray-100 text-gray-400"}`}>
              <th className="px-6 py-3 text-left">{tr("patentExemptCategoryCol")}</th>
              <th className="px-6 py-3 text-left">{tr("patentExemptDetailCol")}</th>
            </tr>
          </thead>
          <tbody>
            {exemptionRows.map((row, i) => (
              <tr
                key={i}
                className={`border-t text-sm transition-colors ${dark ? "border-gray-800 hover:bg-gray-800/50" : "border-gray-100 hover:bg-gray-50"}`}
              >
                <td className={`px-6 py-4 font-semibold ${dark ? "text-gray-300" : "text-gray-700"}`}>{row.category}</td>
                <td className={`px-6 py-4 ${dark ? "text-gray-400" : "text-gray-500"}`}>{row.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className={`px-6 py-3 border-t text-xs ${dark ? "border-gray-800 text-gray-600" : "border-gray-100 text-gray-400"}`}>
          {tr("patentExemptNote")}
        </div>
      </div>

      {/* ── FULL-WIDTH FAQ ── */}
      <div className={`mt-8 rounded-2xl border ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 pt-6 pb-2">
          <h2 className={`text-xl font-bold ${dark ? "text-white" : "text-gray-900"}`}>
            {tr("patentFaqTitle")}
          </h2>
        </div>
        <div className="px-6 pb-4">
          {faqItems.map((item, i) => (
            <FaqItem
              key={i}
              question={item.q}
              answer={item.a}
              dark={dark}
              isLast={i === faqItems.length - 1}
            />
          ))}
        </div>
      </div>

    </CalcShell>
  );
}