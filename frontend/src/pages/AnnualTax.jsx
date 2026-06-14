import { useState, useContext, useEffect } from "react";
import { AppContext } from "../context/AppContext";
import { CalcShell, CalcCard, Label, ResultBox, ResultRow, FormulaBox, SectionTitle } from "../components/UI";
import { Calculator, ChevronDown, ChevronUp } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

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
            ? "bg-gray-800 text-white border-gray-700 focus:border-violet-500"
            : "bg-gray-50 text-gray-900 border-gray-200 focus:border-violet-500"
          }`}
      />
    </div>
  );
}

function FaqItem({ question, answer, dark, isLast }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`border-b ${dark ? "border-gray-800" : "border-gray-200"} ${isLast ? "border-b-0" : ""}`}>
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between py-5 text-left gap-4"
      >
        <span className={`text-base font-medium ${dark ? "text-gray-100" : "text-gray-800"}`}>{question}</span>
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

function formatCurrency(value, currency) {
  if (currency === "USD") {
    return "$" + Number(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  return Number(Math.round(value)).toLocaleString("en-US") + " ៛";
}

// ── Legal entity sub-types ────────────────────────────────────
const LEGAL_ENTITY_TYPES = [
  { key: "general",   badge: "20%",  rate: 0.20 },
  { key: "oil_gas",   badge: "30%",  rate: 0.30 },
  { key: "insurance", badge: "5%",   rate: 0.05 },
  { key: "qip",       badge: "0%",   rate: 0.00 },
];

// ── Individual brackets (always in KHR) ──────────
const KHR_PER_USD = 4100; // exchange rate used for bracket conversion

const ANNUAL_BRACKETS_KHR = [
  { limit: 18_000_000,  rate: 0.00 },
  { limit: 24_000_000,  rate: 0.05 },
  { limit: 102_000_000, rate: 0.10 },
  { limit: 150_000_000, rate: 0.15 },
  { limit: Infinity,    rate: 0.20 },
];

function getAnnualBracketRateKHR(profitKHR) {
  if (profitKHR <= 18_000_000) return 0.0;
  if (profitKHR <= 24_000_000) return 0.05;
  if (profitKHR <= 102_000_000) return 0.10;
  if (profitKHR <= 150_000_000) return 0.15;
  return 0.20;
}

export default function AnnualTax() {
  const { tr, dark, currency } = useContext(AppContext);

  // Top-level toggle: "legal" | "individual"
  const [entityType, setEntityType]   = useState("legal");
  // Sub-type for legal entities
  const [legalSubKey, setLegalSubKey] = useState("general");

  const [profit, setProfit]   = useState(0);
  const [prepaid, setPrepaid] = useState(0);
  const [result, setResult]   = useState({ tax: 0, payable: 0, isCredit: false, effectiveRate: 0 });

  useEffect(() => { setProfit(0); setPrepaid(0); }, [currency]);

  useEffect(() => {
    let tax = 0;
    if (entityType === "legal") {
      const sub = LEGAL_ENTITY_TYPES.find(t => t.key === legalSubKey) || LEGAL_ENTITY_TYPES[0];
      tax = profit * sub.rate;
    } else {
      // individual — apply the bracket rate to total taxable profit
      const profitKHR = currency === "USD" ? profit * KHR_PER_USD : profit;
      const rate = getAnnualBracketRateKHR(profitKHR);
      const taxKHR = profitKHR * rate;
      tax = currency === "USD" ? taxKHR / KHR_PER_USD : taxKHR;
    }
    const payable       = tax - prepaid;
    const effectiveRate = profit > 0 ? (tax / profit) * 100 : 0;
    setResult({ tax, payable, isCredit: payable < 0, effectiveRate });
  }, [profit, prepaid, entityType, legalSubKey, currency]);

  const fmtC           = (v) => formatCurrency(v, currency);
  const currencyPrefix = currency === "USD" ? "$" : "";

  // Legal sub-type rows built from tr() keys
  const LEGAL_TYPES = [
    { key: "general",   label: tr("annualLegalGeneralLabel"),   hint: tr("annualLegalGeneralHint"),   badge: "20%" },
    { key: "oil_gas",   label: tr("annualLegalOilGasLabel"),    hint: tr("annualLegalOilGasHint"),    badge: "30%" },
    { key: "insurance", label: tr("annualLegalInsuranceLabel"), hint: tr("annualLegalInsuranceHint"), badge: "5%"  },
    { key: "qip",       label: tr("annualLegalQIPLabel"),       hint: tr("annualLegalQIPHint"),       badge: "0%"  },
  ];

  // Bracket table — show KHR limits always (brackets are defined in KHR law)
  // Also show USD equivalent in parentheses when USD is selected
  const fmtBracket = (khr) =>
    currency === "USD"
      ? `$${(khr / KHR_PER_USD).toLocaleString("en-US", { maximumFractionDigits: 0 })} (~${(khr / 1_000_000).toFixed(0)}M ៛)`
      : `${khr.toLocaleString("en-US")} ៛`;

  const bracketRows = [
    { range: `0 – ${fmtBracket(18_000_000)}`,                                  rate: "0%"  },
    { range: `${fmtBracket(18_000_001)} – ${fmtBracket(24_000_000)}`,          rate: "5%"  },
    { range: `${fmtBracket(24_000_001)} – ${fmtBracket(102_000_000)}`,         rate: "10%" },
    { range: `${fmtBracket(102_000_001)} – ${fmtBracket(150_000_000)}`,        rate: "15%" },
    { range: `> ${fmtBracket(150_000_000)}`,                                   rate: "20%" },
  ];

  const exemptionRows = [
    { category: tr("annualExemptQIPCategory"),     detail: tr("annualExemptQIPDetail")     },
    { category: tr("annualExemptNGOCategory"),     detail: tr("annualExemptNGODetail")     },
    { category: tr("annualExemptGovCategory"),     detail: tr("annualExemptGovDetail")     },
    { category: tr("annualExemptDiploCategory"),   detail: tr("annualExemptDiploDetail")   },
    { category: tr("annualExemptStartupCategory"), detail: tr("annualExemptStartupDetail") },
  ];

  const faqItems = [
    { q: tr("annualFaqQ1"), a: tr("annualFaqA1") },
    { q: tr("annualFaqQ2"), a: tr("annualFaqA2") },
    { q: tr("annualFaqQ3"), a: tr("annualFaqA3") },
    { q: tr("annualFaqQ4"), a: tr("annualFaqA4") },
    { q: tr("annualFaqQ5"), a: tr("annualFaqA5") },
  ];

  const donutData = profit > 0
    ? [
        { name: tr("annualNetProfit"), value: Math.round(Math.max(0, profit - result.tax)), color: "#8b5cf6", percentage: (((profit - result.tax) / profit) * 100).toFixed(1) },
        { name: tr("annualTaxDue"),    value: Math.round(result.tax),                       color: "#f59e0b", percentage: ((result.tax / profit) * 100).toFixed(1) },
      ].filter(d => d.value > 0)
    : [
        { name: tr("annualNetProfit"), value: 1, color: "#8b5cf6", percentage: 80 },
        { name: tr("annualTaxDue"),    value: 1, color: "#f59e0b", percentage: 20 },
      ];

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const data = payload[0].payload;
    return (
      <div className={`px-3 py-2 rounded-xl shadow-lg text-xs font-semibold border ${dark ? "bg-gray-800 border-gray-700 text-white" : "bg-white border-gray-100 text-gray-800"}`}>
        <p>{data.name}</p>
        <p className="font-black mt-0.5" style={{ color: data.color }}>{data.percentage}%</p>
        <p className={`text-xs mt-1 ${dark ? "text-gray-500" : "text-gray-400"}`}>
          {fmtC(profit > 0 ? (data.name === tr("annualNetProfit") ? profit - result.tax : result.tax) : 0)}
        </p>
      </div>
    );
  };

  return (
    <CalcShell title={tr("annualTax")} badge="TOI" color="#8b5cf6" lightBg="#f5f3ff" darkBg="#2e1065" icon={Calculator}>

      {/* ── DESCRIPTION BANNER ── */}
      <div className={`mb-5 px-6 py-4 rounded-2xl ${dark ? "bg-gray-800/60" : "bg-violet-50"}`}>
        <p className={`text-sm leading-relaxed ${dark ? "text-gray-300" : "text-gray-600"}`}>
          {tr("annualTaxDescription")}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* LEFT COLUMN */}
        <div className="space-y-5">

          {/* ── TOGGLE 1: Entity type ── */}
          <CalcCard>
            <SectionTitle>{tr("annualEntityType")}</SectionTitle>
            <div className="flex rounded-xl overflow-hidden border-2 border-gray-200" style={{ borderColor: dark ? "#374151" : "#e5e7eb" }}>
              {[
                { v: "legal",      label: tr("annualEntityLegal")      },
                { v: "individual", label: tr("annualEntityIndividual") },
              ].map(({ v, label }) => (
                <button
                  key={v}
                  onClick={() => setEntityType(v)}
                  className={`flex-1 py-2.5 text-sm font-semibold transition-colors leading-tight px-2
                    ${entityType === v
                      ? dark ? "bg-violet-600 text-white" : "bg-violet-500 text-white"
                      : dark ? "bg-transparent text-gray-400 hover:text-gray-200" : "bg-transparent text-gray-500 hover:text-gray-700"
                    }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </CalcCard>

          {/* ── TOGGLE 2: Legal sub-type (only when legal entity selected) ── */}
          {entityType === "legal" && (
            <CalcCard>
              <SectionTitle>{tr("annualTaxpayerType")}</SectionTitle>
              <div className="space-y-2">
                {LEGAL_TYPES.map(({ key, label, hint, badge }) => (
                  <button
                    key={key}
                    onClick={() => setLegalSubKey(key)}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-left transition-all
                      ${legalSubKey === key
                        ? dark ? "bg-violet-900/20 border-violet-700/40" : "bg-violet-50 border-violet-200"
                        : dark ? "border-gray-800 hover:border-gray-700" : "border-gray-100 hover:border-gray-200"
                      }`}
                  >
                    <div>
                      <p className={`text-sm font-semibold ${dark ? "text-white" : "text-gray-800"}`}>{label}</p>
                      <p className={`text-xs mt-0.5 ${dark ? "text-gray-500" : "text-gray-400"}`}>{hint}</p>
                    </div>
                    <span className={`text-sm font-black ml-3 flex-shrink-0 ${badge === "0%" ? "text-emerald-500" : "text-violet-500"}`}>
                      {badge}
                    </span>
                  </button>
                ))}
              </div>
            </CalcCard>
          )}

          {/* Individual — show progressive bracket summary inline */}
          {entityType === "individual" && (
            <CalcCard>
              <SectionTitle>{tr("annualProgressiveBrackets")}</SectionTitle>
              <div className="space-y-1">
                {bracketRows.map((row, i) => (
                  <div
                    key={i}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs
                      ${dark ? "bg-gray-800 text-gray-300" : "bg-gray-50 text-gray-600"}`}
                  >
                    <span>{row.range}</span>
                    <span className="font-black text-violet-500">{row.rate}</span>
                  </div>
                ))}
              </div>
            </CalcCard>
          )}

          {/* Taxable profit input */}
          <CalcCard>
            <Label>
              {tr("annualTaxableProfit")}
              <span className={`ml-2 text-xs font-mono font-bold px-1.5 py-0.5 rounded ${
                currency === "USD"
                  ? "bg-violet-100 text-violet-600"
                  : dark ? "bg-gray-700 text-gray-300" : "bg-gray-100 text-gray-500"
              }`}>
                {currency === "USD" ? "$ USD" : "៛ KHR"}
              </span>
            </Label>
            <NumInput value={profit} onChange={setProfit} dark={dark} prefix={currencyPrefix} placeholder={currency === "USD" ? "0.00" : "0"} />
          </CalcCard>

          {/* Prepaid / monthly tax credit */}
          <CalcCard>
            <Label>
              {tr("annualPrepaid")}
              <span className={`ml-2 text-xs font-mono font-bold px-1.5 py-0.5 rounded ${
                currency === "USD"
                  ? "bg-violet-100 text-violet-600"
                  : dark ? "bg-gray-700 text-gray-300" : "bg-gray-100 text-gray-500"
              }`}>
                {currency === "USD" ? "$ USD" : "៛ KHR"}
              </span>
            </Label>
            <NumInput value={prepaid} onChange={setPrepaid} dark={dark} prefix={currencyPrefix} placeholder={currency === "USD" ? "0.00" : "0"} />
            <p className={`mt-2 text-xs ${dark ? "text-gray-500" : "text-gray-400"}`}>
              {tr("annualPrepaidHint")}
            </p>
          </CalcCard>

        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-5">

          {/* Result boxes */}
          <CalcCard>
            <div className="grid grid-cols-2 gap-3">
              <ResultBox label={tr("annualTaxDue")} value={fmtC(result.tax)} accent />
              <ResultBox
                label={result.isCredit ? tr("annualCredit") : tr("annualPayable")}
                value={(result.isCredit ? "− " : "") + fmtC(Math.abs(result.payable))}
              />
            </div>
            {profit > 0 && (
              <div className={`mt-3 px-4 py-2 rounded-xl text-sm font-semibold ${dark ? "bg-gray-800 text-gray-300" : "bg-gray-50 text-gray-600"}`}>
                {tr("annualEffectiveRate")}{" "}
                <span className="text-violet-500">{result.effectiveRate.toFixed(2)}%</span>
              </div>
            )}
          </CalcCard>

          {/* Donut chart */}
          <CalcCard>
            <SectionTitle>{tr("annualBreakdownChart")}</SectionTitle>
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
                      paddingAngle={profit > 0 ? 2 : 0}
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
            <ResultRow label={tr("annualTaxableProfit")} value={fmtC(profit)} />
            <ResultRow label={tr("annualTaxDue")}        value={fmtC(result.tax)} />
            <ResultRow label={tr("annualPrepaid")}       value={`− ${fmtC(prepaid)}`} />
            <ResultRow
              label={result.isCredit ? tr("annualCredit") : tr("annualPayable")}
              value={(result.isCredit ? "− " : "") + fmtC(Math.abs(result.payable))}
              bold
            />
          </CalcCard>

        </div>
      </div>

      {/* ── FORMULA ── */}
      <CalcCard className="mt-6">
        <SectionTitle>{tr("formula")}</SectionTitle>
        <FormulaBox formula={tr("formula_annual")} />
      </CalcCard>

      {/* ── FULL-WIDTH PROGRESSIVE BRACKET TABLE (always shown, highlighted when individual) ── */}
      <div className={`mt-6 rounded-2xl border overflow-hidden ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 py-4">
          <h2 className={`text-sm font-bold uppercase tracking-wider ${dark ? "text-gray-500" : "text-gray-400"}`}>
            {tr("annualProgressiveBrackets")}
          </h2>
        </div>
        <table className="w-full">
          <thead>
            <tr className={`text-xs font-bold uppercase tracking-wider border-t ${dark ? "border-gray-800 text-gray-500" : "border-gray-100 text-gray-400"}`}>
              <th className="px-6 py-3 text-left">{tr("annualBracketRange")}</th>
              <th className="px-6 py-3 text-left">{tr("annualBracketRate")}</th>
            </tr>
          </thead>
          <tbody>
            {bracketRows.map((row, i) => (
              <tr
                key={i}
                className={`border-t text-sm transition-colors
                  ${entityType === "individual"
                    ? dark ? "border-gray-800 hover:bg-violet-900/20" : "border-gray-100 hover:bg-violet-50"
                    : dark ? "border-gray-800 hover:bg-gray-800/50" : "border-gray-100 hover:bg-gray-50"
                  }`}
              >
                <td className={`px-6 py-3 ${dark ? "text-gray-300" : "text-gray-700"}`}>{row.range}</td>
                <td className="px-6 py-3 font-black text-violet-500">{row.rate}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className={`px-6 py-3 border-t text-xs ${dark ? "border-gray-800 text-gray-600" : "border-gray-100 text-gray-400"}`}>
          {tr("annualBracketNote")}
        </div>
      </div>

      {/* ── ABOUT ── */}
      <div className={`mt-6 rounded-2xl border overflow-hidden ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 py-4">
          <h2 className={`text-sm font-bold uppercase tracking-wider ${dark ? "text-gray-500" : "text-gray-400"}`}>
            {tr("aboutAnnualTax")}
          </h2>
        </div>
        <div className={`px-6 pb-5 grid grid-cols-1 gap-x-10 gap-y-2 border-t text-sm leading-relaxed ${dark ? "border-gray-800 text-gray-400" : "border-gray-100 text-gray-600"}`}>
          {[tr("annualAbout1"), tr("annualAbout2"), tr("annualAbout3"), tr("annualAbout4"), tr("annualAbout5")].map((line, i) => (
            <div key={i} className="flex gap-2 pt-3">
              <span className={`mt-0.5 shrink-0 ${dark ? "text-violet-400" : "text-violet-500"}`}>•</span>
              <span>{line}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── EXEMPTIONS TABLE ── */}
      <div className={`mt-6 rounded-2xl border overflow-hidden ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 py-4">
          <h2 className={`text-sm font-bold uppercase tracking-wider ${dark ? "text-gray-500" : "text-gray-400"}`}>
            {tr("annualExemptionsTitle")}
          </h2>
        </div>
        <table className="w-full">
          <thead>
            <tr className={`text-xs font-bold uppercase tracking-wider border-t ${dark ? "border-gray-800 text-gray-500" : "border-gray-100 text-gray-400"}`}>
              <th className="px-6 py-3 text-left">{tr("annualExemptCategory")}</th>
              <th className="px-6 py-3 text-left">{tr("annualExemptDetailCol")}</th>
            </tr>
          </thead>
          <tbody>
            {exemptionRows.map((row, i) => (
              <tr key={i} className={`border-t text-sm transition-colors ${dark ? "border-gray-800 hover:bg-gray-800/50" : "border-gray-100 hover:bg-gray-50"}`}>
                <td className={`px-6 py-4 font-semibold ${dark ? "text-gray-300" : "text-gray-700"}`}>{row.category}</td>
                <td className={`px-6 py-4 ${dark ? "text-gray-400" : "text-gray-500"}`}>{row.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className={`px-6 py-3 border-t text-xs ${dark ? "border-gray-800 text-gray-600" : "border-gray-100 text-gray-400"}`}>
          {tr("annualExemptNote")}
        </div>
      </div>

      {/* ── FAQ ── */}
      <div className={`mt-8 rounded-2xl border ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 pt-6 pb-2">
          <h2 className={`text-xl font-bold ${dark ? "text-white" : "text-gray-900"}`}>
            {tr("annualFaqTitle")}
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