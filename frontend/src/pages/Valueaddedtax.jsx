import { useState, useContext, useEffect } from "react";
import { AppContext } from "../context/AppContext";
import { CalcShell, CalcCard, Label, ResultBox, ResultRow, FormulaBox, SectionTitle } from "../components/UI";
import { Receipt, ChevronDown, ChevronUp } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

// ── Comma-formatted number input ──────────────────────────────
function NumInput({ value, onChange, placeholder = "0", dark, prefix, accentColor = "violet" }) {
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

  const focusClass = accentColor === "violet" ? "focus:border-violet-500" : "focus:border-amber-500";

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
            ? `bg-gray-800 text-white border-gray-700 ${focusClass}`
            : `bg-gray-50 text-gray-900 border-gray-200 ${focusClass}`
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

// ── VAT Rates ─────────────────────────────────────────────────
const VAT_RATES = [
  { key: "standard", rate: 0.10 },
  { key: "zero",     rate: 0.00 },
];

// ── Main calculator ───────────────────────────────────────────
export default function ValueAddedTax() {
  const { tr, dark, currency } = useContext(AppContext);

  const [rateKey, setRateKey]         = useState("standard");
  const [taxableAmount, setTaxableAmount] = useState(0); // revenue excl. VAT
  const [inputVAT, setInputVAT]       = useState(0);
  const [result, setResult]           = useState({ taxableAmount: 0, outputVAT: 0, inputVAT: 0, vatPayable: 0, rate: 0.10, isCredit: false });

  // Reset when currency switches
  useEffect(() => { setTaxableAmount(0); setInputVAT(0); }, [currency]);

  // Always compute
  useEffect(() => {
    const rate      = VAT_RATES.find(r => r.key === rateKey)?.rate ?? 0.10;
    const outputVAT = taxableAmount * rate;
    const vatPayable = outputVAT - inputVAT;
    setResult({ taxableAmount, outputVAT, inputVAT, vatPayable, rate, isCredit: vatPayable < 0 });
  }, [taxableAmount, inputVAT, rateKey]);

  const fmtC = (v) => formatCurrency(Math.abs(v), currency);
  const currencyPrefix = currency === "USD" ? "$" : "";

  // Donut — Output VAT vs Input VAT vs Net Revenue
  const donutData = (() => {
    const base  = result.taxableAmount > 0 ? result.taxableAmount : 1;
    const out   = result.outputVAT;
    const inp   = result.inputVAT;
    const total = base + out;

    if (result.taxableAmount <= 0) {
      return [
        { name: tr("vatRevenue"),   value: 90, color: "#8b5cf6", percentage: 90 },
        { name: tr("vatOutputVAT"), value: 10, color: "#f59e0b", percentage: 10 },
      ];
    }
    const data = [
      { name: tr("vatRevenue"),   value: Math.round(base), color: "#8b5cf6", percentage: Math.round((base / total) * 100) },
      { name: tr("vatOutputVAT"), value: Math.round(out),  color: "#f59e0b", percentage: Math.round((out  / total) * 100) },
    ];
    if (inp > 0) {
      data.push({ name: tr("vatInputVAT"), value: Math.round(inp), color: "#06b6d4", percentage: Math.round((inp / total) * 100) });
    }
    return data.filter(d => d.value > 0);
  })();

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const d = payload[0].payload;
    return (
      <div className={`px-3 py-2 rounded-xl shadow-lg text-xs font-semibold border ${dark ? "bg-gray-800 border-gray-700 text-white" : "bg-white border-gray-100 text-gray-800"}`}>
        <p>{d.name}</p>
        <p className="font-black mt-0.5" style={{ color: d.color }}>{d.percentage}%</p>
        <p className={`text-xs mt-1 ${dark ? "text-gray-500" : "text-gray-400"}`}>
          {result.taxableAmount > 0 ? formatCurrency(d.value, currency) : formatCurrency(0, currency)}
        </p>
      </div>
    );
  };

  const nonTaxableRows = [
    { category: tr("vatNonTaxPostCategory"),    detail: tr("vatNonTaxPostDetail") },
    { category: tr("vatNonTaxHealthCategory"),  detail: tr("vatNonTaxHealthDetail") },
    { category: tr("vatNonTaxTransCategory"),   detail: tr("vatNonTaxTransDetail") },
    { category: tr("vatNonTaxInsureCategory"),  detail: tr("vatNonTaxInsureDetail") },
    { category: tr("vatNonTaxFinCategory"),     detail: tr("vatNonTaxFinDetail") },
    { category: tr("vatNonTaxImportCategory"),  detail: tr("vatNonTaxImportDetail") },
    { category: tr("vatNonTaxEduCategory"),     detail: tr("vatNonTaxEduDetail") },
    { category: tr("vatNonTaxUtilCategory"),    detail: tr("vatNonTaxUtilDetail") },
    { category: tr("vatNonTaxAgriCategory"),    detail: tr("vatNonTaxAgriDetail") },
    { category: tr("vatNonTaxWasteCategory"),   detail: tr("vatNonTaxWasteDetail") },
  ];

  const faqItems = [
    { q: tr("vatFaqQ1"), a: tr("vatFaqA1") },
    { q: tr("vatFaqQ2"), a: tr("vatFaqA2") },
    { q: tr("vatFaqQ3"), a: tr("vatFaqA3") },
    { q: tr("vatFaqQ4"), a: tr("vatFaqA4") },
    { q: tr("vatFaqQ5"), a: tr("vatFaqA5") },
    { q: tr("vatFaqQ6"), a: tr("vatFaqA6") },
  ];

  return (
    <CalcShell title={tr("vat")} badge="VAT" color="#8b5cf6" lightBg="#f5f3ff" darkBg="#2e1065" icon={Receipt}>

      {/* ── DESCRIPTION BANNER ── */}
      <div className={`mb-5 px-6 py-4 rounded-2xl ${dark ? "bg-gray-800/60" : "bg-violet-50"}`}>
        <p className={`text-sm leading-relaxed ${dark ? "text-gray-300" : "text-gray-600"}`}>
          {tr("vatDescription")}
        </p>
      </div>

      {/* ── MAIN GRID ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* LEFT COLUMN */}
        <div className="space-y-5">

          <CalcCard>


            {/* VAT Rate selector */}
            <SectionTitle>{tr("vatRate")}</SectionTitle>
            <div className="flex rounded-xl overflow-hidden border-2 border-gray-200 dark:border-gray-700 mb-5">
              {VAT_RATES.map(({ key, rate }) => (
                <button
                  key={key}
                  onClick={() => setRateKey(key)}
                  className={`flex-1 py-2.5 text-sm font-semibold transition-colors
                    ${rateKey === key
                      ? dark ? "bg-violet-600 text-white" : "bg-violet-500 text-white"
                      : dark ? "bg-transparent text-gray-400 hover:text-gray-200" : "bg-transparent text-gray-500 hover:text-gray-700"
                    }`}
                >
                  {tr(`vatRateLabel_${key}`)}
                  <span className={`ml-1.5 text-xs font-black ${rateKey === key ? "opacity-80" : ""}`}>
                    ({(rate * 100).toFixed(0)}%)
                  </span>
                </button>
              ))}
            </div>

            {rateKey === "zero" && (
              <div className={`mb-4 px-4 py-3 rounded-xl text-xs ${dark ? "bg-emerald-900/20 text-emerald-400" : "bg-emerald-50 text-emerald-700"}`}>
                {tr("vatZeroRateNote")}
              </div>
            )}
            {rateKey === "standard" && (
              <div className={`mb-4 px-4 py-3 rounded-xl text-xs ${dark ? "bg-rose-900/20 text-rose-400" : "bg-emerald-50 text-emerald-700"}`}>
                {tr("vatStandardRateNote")}
              </div>
            )}

            {/* Taxable Revenue (excl. VAT) */}
            <div className="mb-4">
              <Label>
                {tr("vatTaxableRevenue")}
                <span className={`ml-2 text-xs font-mono font-bold px-1.5 py-0.5 rounded ${
                  currency === "USD"
                    ? "bg-rose-100 text-rose-600"
                    : dark ? "bg-gray-700 text-gray-300" : "bg-gray-100 text-gray-500"
                }`}>
                  {currency === "USD" ? "$ USD" : "៛ KHR"}
                </span>
              </Label>
              <NumInput
                value={taxableAmount}
                onChange={setTaxableAmount}
                dark={dark}
                prefix={currencyPrefix}
                placeholder={currency === "USD" ? "0.00" : "0"}
                accentColor="violet"
              />
              <p className={`mt-1.5 text-xs ${dark ? "text-gray-500" : "text-gray-400"}`}>
                {tr("vatTaxableRevenueHint")}
              </p>
            </div>

            {/* Input VAT (purchases) */}
            <div>
              <Label>
                {tr("vatInputVATLabel")}
                <span className={`ml-2 text-xs font-mono font-bold px-1.5 py-0.5 rounded ${
                  currency === "USD"
                    ? "bg-rose-100 text-rose-600"
                    : dark ? "bg-gray-700 text-gray-300" : "bg-gray-100 text-gray-500"
                }`}>
                  {currency === "USD" ? "$ USD" : "៛ KHR"}
                </span>
              </Label>
              <NumInput
                value={inputVAT}
                onChange={setInputVAT}
                dark={dark}
                prefix={currencyPrefix}
                placeholder={currency === "USD" ? "0.00" : "0"}
                accentColor="amber"
              />
              <p className={`mt-1.5 text-xs ${dark ? "text-gray-500" : "text-gray-400"}`}>
                {tr("vatInputVATHint")}
              </p>
            </div>
          </CalcCard>

          {/* Formula */}
          <CalcCard>
            <SectionTitle>{tr("formula")}</SectionTitle>
            <FormulaBox formula={tr("formula_vat")} />
          </CalcCard>

          {/* About VAT */}
          <CalcCard>
            <SectionTitle>{tr("aboutVAT")}</SectionTitle>
            <div className={`mt-3 text-sm leading-relaxed space-y-3 ${dark ? "text-gray-400" : "text-gray-600"}`}>
              <div className={`border-t pt-3 space-y-2 ${dark ? "border-gray-700" : "border-gray-100"}`}>
                {[
                  tr("vatAbout1"),
                  tr("vatAbout2"),
                  tr("vatAbout3"),
                 
                ].map((line, i) => (
                  <div key={i} className="flex gap-2">
                    <span className={`mt-0.5 shrink-0 ${dark ? "text-violet-400" : "text-violet-500"}`}>•</span>
                    <span>{line}</span>
                  </div>
                ))}
              </div>
            </div>
          </CalcCard>

        </div>

        {/* RIGHT COLUMN — always show results */}
        <div className="space-y-5">

          {/* Result boxes */}
          <CalcCard>
            <div className="grid grid-cols-2 gap-3">
              <ResultBox label={tr("vatOutputVAT")} value={fmtC(result.outputVAT)} />
              <ResultBox
                label={result.isCredit ? tr("vatCreditCarryForward") : tr("vatPayable")}
                value={(result.isCredit ? "– " : "") + fmtC(result.vatPayable)}
                accent
              />
            </div>
            {result.isCredit && result.taxableAmount > 0 && (
              <div className={`mt-3 px-4 py-2.5 rounded-xl text-xs font-medium ${dark ? "bg-cyan-900/20 text-cyan-400" : "bg-cyan-50 text-cyan-700"}`}>
                {tr("vatCreditNote")}
              </div>
            )}
          </CalcCard>

          {/* Donut chart */}
          <CalcCard>
            <SectionTitle>{tr("vatBreakdown")}</SectionTitle>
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
                      paddingAngle={result.taxableAmount > 0 ? 2 : 0}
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
            <ResultRow label={tr("vatTaxableRevenue")}  value={fmtC(result.taxableAmount)} />
            <ResultRow label={tr("vatRateApplied")}     value={`${(result.rate * 100).toFixed(0)}%`} />
            <ResultRow label={tr("vatOutputVAT")}       value={fmtC(result.outputVAT)} />
            <ResultRow label={tr("vatInputVATLabel")}   value={`– ${fmtC(result.inputVAT)}`} />
            <ResultRow
              label={result.isCredit ? tr("vatCreditCarryForward") : tr("vatPayable")}
              value={(result.isCredit ? "– " : "") + fmtC(result.vatPayable)}
              bold
            />
          </CalcCard>

        </div>
      </div>

      {/* ── FULL-WIDTH NON-TAXABLE SUPPLIES TABLE ── */}
      <div className={`mt-6 rounded-2xl border overflow-hidden ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 py-4">
          <h2 className={`text-sm font-bold uppercase tracking-wider ${dark ? "text-gray-500" : "text-gray-400"}`}>
            {tr("vatNonTaxableTitle")}
          </h2>
        </div>
        <table className="w-full">
          <thead>
            <tr className={`text-xs font-bold uppercase tracking-wider border-t ${dark ? "border-gray-800 text-gray-500" : "border-gray-100 text-gray-400"}`}>
              <th className="px-6 py-3 text-left">{tr("vatNonTaxCategory")}</th>
              <th className="px-6 py-3 text-left">{tr("vatNonTaxDetail")}</th>
            </tr>
          </thead>
          <tbody>
            {nonTaxableRows.map((row, i) => (
              <tr
                key={i}
                className={`border-t text-sm transition-colors ${
                  dark ? "border-gray-800 hover:bg-gray-800/50" : "border-gray-100 hover:bg-gray-50"
                }`}
              >
                <td className={`px-6 py-4 font-semibold ${dark ? "text-gray-300" : "text-gray-700"}`}>{row.category}</td>
                <td className={`px-6 py-4 ${dark ? "text-gray-400" : "text-gray-500"}`}>{row.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className={`px-6 py-3 border-t text-xs ${dark ? "border-gray-800 text-gray-600" : "border-gray-100 text-gray-400"}`}>
          {tr("vatNonTaxNote")}
        </div>
      </div>

      {/* ── FULL-WIDTH FAQ SECTION ── */}
      <div className={`mt-8 rounded-2xl border ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 pt-6 pb-2">
          <h2 className={`text-xl font-bold ${dark ? "text-white" : "text-gray-900"}`}>
            {tr("vatFaqTitle")}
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