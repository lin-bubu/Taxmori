import { useState, useContext, useEffect } from "react";
import { AppContext } from "../context/AppContext";
import { CalcShell, CalcCard, Label, Toggle, ResultBox, ResultRow, FormulaBox, SectionTitle } from "../components/UI";
import { TrendingUp, ChevronDown, ChevronUp } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

// ── Comma-formatted number input ──────────────────────────────
function NumInput({ value, onChange, placeholder = "0", dark, prefix }) {
  const [display, setDisplay] = useState(value ? Number(value).toLocaleString("en-US") : "");

  useEffect(() => {
    if (!value || value === 0) setDisplay("");
    else setDisplay(Number(value).toLocaleString("en-US"));
  }, [value]);

  const handleChange = (e) => {
    const raw = e.target.value.replace(/,/g, "");
    if (raw === "" || raw === ".") { setDisplay(raw); onChange(0); return; }
    if (!/^\d*\.?\d*$/.test(raw)) return;
    const num = parseFloat(raw);
    onChange(isNaN(num) ? 0 : num);
    const formatted = raw.includes(".")
      ? Number(raw.split(".")[0]).toLocaleString("en-US") + "." + raw.split(".")[1]
      : Number(raw).toLocaleString("en-US");
    setDisplay(formatted);
  };

  return (
    <div className="relative">
      {prefix && (
        <span className={`absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold select-none ${dark ? "text-gray-500" : "text-gray-400"}`}>
          {prefix}
        </span>
      )}
      <input
        type="text"
        inputMode="numeric"
        value={display}
        onChange={handleChange}
        placeholder={placeholder}
        className={`w-full py-3 rounded-xl text-lg font-semibold transition-colors border-2 outline-none
          ${prefix ? "pl-9 pr-4" : "px-4"}
          ${dark
            ? "bg-gray-800 text-white border-gray-700 focus:border-emerald-500"
            : "bg-gray-50 text-gray-900 border-gray-200 focus:border-emerald-500"
          }`}
      />
    </div>
  );
}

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
    return "$" + Number(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  return Number(Math.round(value)).toLocaleString("en-US") + " ៛";
}

// ── Main calculator ───────────────────────────────────────────
export default function PrepaymentProfitTax() {
  const { tr, fmt, dark, currency } = useContext(AppContext);

  const [revenue, setRevenue] = useState(0);
  const [includesVAT, setIncludesVAT] = useState(true);
  const [result, setResult] = useState(null);

  // Reset revenue when currency switches so stale numbers don't carry over
  const prevCurrency = useState(currency);
  useEffect(() => {
    setRevenue(0);
  }, [currency]);

  useEffect(() => {
    const gross = revenue;
    const base = includesVAT ? gross / 1.1 : gross;
    const vat = includesVAT ? gross - base : 0;
    const ppt = base * 0.01;
    const annual = ppt * 12;
    setResult({ gross, base, vat, ppt, annual });
  }, [revenue, includesVAT]);

  const fmtC = (v) => formatCurrency(v, currency);
  const currencyPrefix = currency === "USD" ? "$" : "";

  const donutData = result ? [
    {
      name: tr("pieRevenue"),
      value: result.gross > 0 ? Math.round(result.base) : 1,
      color: "#10b981",
      percentage: result.gross > 0 ? ((result.base / result.gross) * 100).toFixed(0) : 0,
    },
    {
      name: tr("pieVAT"),
      value: result.gross > 0 ? Math.round(result.vat) : 0,
      color: "#f59e0b",
      percentage: result.gross > 0 ? ((result.vat / result.gross) * 100).toFixed(0) : 0,
    },
    {
      name: tr("piePPT"),
      value: result.gross > 0 ? Math.round(result.ppt) : 0,
      color: "#3b82f6",
      percentage: result.gross > 0 ? ((result.ppt / result.gross) * 100).toFixed(0) : 0,
    },
  ].filter(d => d.value > 0) : [];

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const data = payload[0].payload;
    return (
      <div className={`px-3 py-2 rounded-xl shadow-lg text-xs font-semibold border ${dark ? "bg-gray-800 border-gray-700 text-white" : "bg-white border-gray-100 text-gray-800"}`}>
        <p>{data.name}</p>
        <p className="font-black mt-0.5" style={{ color: data.color }}>{data.percentage}%</p>
        <p className={`text-xs mt-1 ${dark ? "text-gray-500" : "text-gray-400"}`}>{fmtC(data.value === 1 ? 0 : data.value)}</p>
      </div>
    );
  };

  const exemptionRows = [
    { category: tr("pptExemptQIP"),      detail: tr("pptExemptQIPDetail") },
    { category: tr("pptExemptSME"),      detail: tr("pptExemptSMEDetail") },
    { category: tr("pptExemptEducation"),detail: tr("pptExemptEducationDetail") },
    { category: tr("pptExemptAgri"),     detail: tr("pptExemptAgriDetail") },
  ];

  const faqItems = [
    { q: tr("pptFaqQ1"), a: tr("pptFaqA1") },
    { q: tr("pptFaqQ2"), a: tr("pptFaqA2") },
    { q: tr("pptFaqQ3"), a: tr("pptFaqA3") },
    { q: tr("pptFaqQ4"), a: tr("pptFaqA4") },
    { q: tr("pptFaqQ5"), a: tr("pptFaqA5") },
  ];

  return (
    <CalcShell title={tr("ppt")} badge="PPT" color="#10b981" lightBg="#ecfdf5" darkBg="#064e3b" icon={TrendingUp}>

      {/* ── DESCRIPTION BANNER ── */}
      <div className={`mb-5 px-6 py-4 rounded-2xl ${dark ? "bg-gray-800/60" : "bg-emerald-50"}`}>
        <p className={`text-sm leading-relaxed ${dark ? "text-gray-300" : "text-gray-600"}`}>
          {tr("pptDescription")}
        </p>
      </div>

      {/* ── MAIN GRID ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* LEFT COLUMN */}
        <div className="space-y-5">

          <CalcCard>
            <h3 className={`text-2xl font-bold mb-4 ${dark ? "text-white" : "text-gray-900"}`}>
              {tr("revenueDetails")}
            </h3>
            <div className="space-y-4">
              <div>
                <Label>
                  {tr("revenue")}
                  <span className={`ml-2 text-xs font-mono font-bold px-1.5 py-0.5 rounded ${
                    currency === "USD"
                      ? "bg-rose-100 text-rose-600"
                      : dark ? "bg-gray-700 text-gray-300" : "bg-gray-100 text-gray-500"
                  }`}>
                    {currency === "USD" ? "$ USD" : "៛ KHR"}
                  </span>
                </Label>
                <NumInput
                  value={revenue}
                  onChange={setRevenue}
                  dark={dark}
                  prefix={currencyPrefix}
                  placeholder={currency === "USD" ? "0.00" : "0"}
                />
              </div>
              <Toggle label={tr("includesVAT")} checked={includesVAT} onChange={setIncludesVAT} />
            </div>
          </CalcCard>

          {/* ── VISUAL FORMULA CARD ── */}
          <CalcCard>

            <SectionTitle>{tr("formula")}</SectionTitle>

              <FormulaBox formula={tr("formula_ppt")} />

          </CalcCard>

          {/* ── ABOUT PPT CARD ── */}
          <CalcCard>
            <SectionTitle>{tr("aboutPPT")}</SectionTitle>
            <div className={`mt-3 text-sm leading-relaxed space-y-3 ${dark ? "text-gray-400" : "text-gray-600"}`}>
             
              <div className={`border-t pt-3 space-y-2 ${dark ? "border-gray-700" : "border-gray-100"}`}>
                {[
                  tr("aboutWho"),
                  tr("aboutMonthlyDeclaration"),
                  tr("aboutTaxCredit"),
                  tr("aboutTaxCreditCarryForward"),
                ].map((line, i) => (
              <div key={i} className="flex gap-2">
    <span
      className={`mt-0.5 shrink-0 ${
        dark ? "text-emerald-400" : "text-emerald-500"
      }`}
    >
      •
    </span>
    <span>{line}</span>
  </div>
))}
              </div>
            </div>
          </CalcCard>

        </div>

        {/* RIGHT COLUMN — always show donut */}
        <div className="space-y-5">

          {result && (
            <>
              {/* Result boxes */}
              <CalcCard>
                <div className="grid grid-cols-2 gap-3">
                  <ResultBox label={tr("taxBase")}    value={fmtC(result.base)} />
                  <ResultBox label={tr("PPTPayable")} value={fmtC(result.ppt)}  accent />
                </div>
              </CalcCard>

              {/* Donut chart — always rendered */}
              <CalcCard>
                <SectionTitle>{tr("revenueBreakdown")}</SectionTitle>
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
                          paddingAngle={result.gross > 0 ? 2 : 0}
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
                <ResultRow label={tr("grossRevenue")}   value={fmtC(result.gross)} />
                {result.vat > 0 && <ResultRow label={tr("pieVAT")} value={`– ${fmtC(result.vat)}`} />}
                <ResultRow label={tr("revenueExclVAT")} value={fmtC(result.base)} />
                <ResultRow label={tr("pptPayable")}     value={fmtC(result.ppt)}    bold />
                <ResultRow label={tr("annualEst")}      value={fmtC(result.annual)} bold />
              </CalcCard>
            </>
          )}

        </div>
      </div>

      {/* ── FULL-WIDTH EXEMPTION TABLE ── */}
      <div className={`mt-6 rounded-2xl border overflow-hidden ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 py-4">
          <h2 className={`text-sm font-bold uppercase tracking-wider ${dark ? "text-gray-500" : "text-gray-400"}`}>
            {tr("pptExemptionsTitle")}
          </h2>
        </div>
        <table className="w-full">
          <thead>
            <tr className={`text-xs font-bold uppercase tracking-wider border-t ${dark ? "border-gray-800 text-gray-500" : "border-gray-100 text-gray-400"}`}>
              <th className="px-6 py-3 text-left">{tr("pptExemptCategory")}</th>
              <th className="px-6 py-3 text-left">{tr("pptExemptDetail")}</th>
            </tr>
          </thead>
          <tbody>
            {exemptionRows.map((row, i) => (
              <tr
                key={i}
                className={`border-t text-sm transition-colors ${
                  dark ? "border-gray-800 hover:bg-gray-800/50" : "border-gray-100 hover:bg-gray-50"
                }`}
              >
                <td className={`px-6 py-4 font-semibold ${dark ? "text-gray-300" : "text-gray-700"}`}>
                  {row.category}
                </td>
                <td className={`px-6 py-4 ${dark ? "text-gray-400" : "text-gray-500"}`}>
                  {row.detail}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className={`px-6 py-3 border-t text-xs ${dark ? "border-gray-800 text-gray-600" : "border-gray-100 text-gray-400"}`}>
          {tr("pptExemptNote")}
        </div>
      </div>

      {/* ── FULL-WIDTH FAQ SECTION ── */}
      <div className={`mt-8 rounded-2xl border ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 pt-6 pb-2">
          <h2 className={`text-xl font-bold ${dark ? "text-white" : "text-gray-900"}`}>
            {tr("pptFaqTitle")}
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