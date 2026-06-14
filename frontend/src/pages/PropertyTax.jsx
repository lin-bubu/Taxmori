import { useState, useContext, useEffect } from "react";
import { AppContext } from "../context/AppContext";
import { CalcShell, CalcCard, Label, ResultBox, ResultRow, FormulaBox, SectionTitle } from "../components/UI";
import { Home, ChevronDown, ChevronUp } from "lucide-react";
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
            ? "bg-gray-800 text-white border-gray-700 focus:border-red-500"
            : "bg-gray-50 text-gray-900 border-gray-200 focus:border-red-500"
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

// ── Constants ─────────────────────────────────────────────────
const TAX_RATE       = 0.001;
const ASSESSED_RATIO = 0.80;
const EXEMPTION_KHR  = 100_000_000;

// ── Main calculator ───────────────────────────────────────────
export default function PropertyTax() {
  const { tr, dark, currency } = useContext(AppContext);

  const [propertyTypeKey, setPropertyTypeKey] = useState("urban_land");
  const [marketValue, setMarketValue]         = useState(0);
  const [result, setResult]                   = useState({ marketValue: 0, assessedValue: 0, taxableBase: 0, tax: 0, exempt: false });

  useEffect(() => { setMarketValue(0); }, [currency]);

  useEffect(() => {
    const assessedValue = marketValue * ASSESSED_RATIO;
    const taxableBase   = Math.max(0, assessedValue - EXEMPTION_KHR);
    const tax           = taxableBase * TAX_RATE;
    const exempt        = assessedValue <= EXEMPTION_KHR;
    setResult({ marketValue, assessedValue, taxableBase, tax, exempt });
  }, [marketValue, propertyTypeKey]);

  const fmtC           = (v) => formatCurrency(v, currency);
  const currencyPrefix = currency === "USD" ? "$" : "";

  // ── Property types (bilingual inline) ────────────────────────
  const PROPERTY_TYPES = [
    { key: "urban_land",   label: tr("propTypeUrbanLabel"),      hint: tr("propTypeUrbanHint") },
    { key: "commercial",   label: tr("propTypeCommercialLabel"),  hint: tr("propTypeCommercialHint") },
    { key: "residential",  label: tr("propTypeResidentialLabel"), hint: tr("propTypeResidentialHint") },
    { key: "industrial",   label: tr("propTypeIndustrialLabel"),  hint: tr("propTypeIndustrialHint") },
  ];

  // ── Donut ─────────────────────────────────────────────────────
  const donutData = result.exempt || marketValue === 0
    ? [{ name: tr("propertyTaxNet"), value: 1, color: "#ef4444", percentage: 100 }]
    : [
        { name: tr("propertyTaxNet"), value: Math.round(result.marketValue - result.tax), color: "#ef4444", percentage: (((result.marketValue - result.tax) / result.marketValue) * 100).toFixed(1) },
        { name: tr("propertyTaxDue"), value: Math.round(result.tax),                      color: "#f59e0b", percentage: ((result.tax / result.marketValue) * 100).toFixed(2) },
      ].filter(d => d.value > 0);

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const data = payload[0].payload;
    return (
      <div className={`px-3 py-2 rounded-xl shadow-lg text-xs font-semibold border ${dark ? "bg-gray-800 border-gray-700 text-white" : "bg-white border-gray-100 text-gray-800"}`}>
        <p>{data.name}</p>
        <p className="font-black mt-0.5" style={{ color: data.color }}>{data.percentage}%</p>
        <p className={`text-xs mt-1 ${dark ? "text-gray-500" : "text-gray-400"}`}>
          {fmtC(marketValue > 0 ? (data.name === tr("propertyTaxNet") ? result.marketValue - result.tax : result.tax) : 0)}
        </p>
      </div>
    );
  };

  // ── Exemption rows (bilingual via tr) ─────────────────────────
  const exemptionRows = [
    { category: tr("propExemptLowValueCategory"),      detail: tr("propExemptLowValueDetail") },
    { category: tr("propExemptAgriCategory"),           detail: tr("propExemptAgriDetail") },
    { category: tr("propExemptGovCategory"),            detail: tr("propExemptGovDetail") },
    { category: tr("propExemptReligiousCategory"),      detail: tr("propExemptReligiousDetail") },
    { category: tr("propExemptDiploCategory"),          detail: tr("propExemptDiploDetail") },
    { category: tr("propExemptInfraCategory"),          detail: tr("propExemptInfraDetail") },
    { category: tr("propExemptDisasterCategory"),       detail: tr("propExemptDisasterDetail") },
    { category: tr("propExemptConstructionCategory"),   detail: tr("propExemptConstructionDetail") },
  ];

  // ── FAQ items (bilingual via tr) ──────────────────────────────
  const faqItems = [
    { q: tr("propFaqQ1"), a: tr("propFaqA1") },
    { q: tr("propFaqQ2"), a: tr("propFaqA2") },
    { q: tr("propFaqQ3"), a: tr("propFaqA3") },
    { q: tr("propFaqQ4"), a: tr("propFaqA4") },
    { q: tr("propFaqQ5"), a: tr("propFaqA5") },
  ];

  return (
    <CalcShell title={tr("property")} badge="Property" color="#ef4444" lightBg="#fef2f2" darkBg="#450a0a" icon={Home}>

      {/* ── DESCRIPTION BANNER ── */}
      <div className={`mb-5 px-6 py-4 rounded-2xl ${dark ? "bg-gray-800/60" : "bg-red-50"}`}>
        <p className={`text-sm leading-relaxed ${dark ? "text-gray-300" : "text-gray-600"}`}>
          {tr("propertyDescription")}
        </p>
      </div>

      {/* ── MAIN GRID ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* LEFT COLUMN */}
        <div className="space-y-5">

          <CalcCard>
            <SectionTitle>{tr("propertyType")}</SectionTitle>
            <div className="space-y-2">
              {PROPERTY_TYPES.map(({ key, label, hint }) => (
                <button
                  key={key}
                  onClick={() => setPropertyTypeKey(key)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-left transition-all
                    ${propertyTypeKey === key
                      ? dark ? "bg-red-900/20 border-red-700/40" : "bg-red-50 border-red-200"
                      : dark ? "border-gray-800 hover:border-gray-700" : "border-gray-100 hover:border-gray-200"
                    }`}
                >
                  <div>
                    <p className={`text-sm font-semibold ${dark ? "text-white" : "text-gray-800"}`}>{label}</p>
                    <p className={`text-xs mt-0.5 ${dark ? "text-gray-500" : "text-gray-400"}`}>{hint}</p>
                  </div>
                  <span className="text-sm font-black ml-3 flex-shrink-0 text-red-500">0.1%</span>
                </button>
              ))}
            </div>
          </CalcCard>

          {/* Amount input */}
          <CalcCard>
            <Label>
              {tr("marketValue")}
              <span className={`ml-2 text-xs font-mono font-bold px-1.5 py-0.5 rounded ${
                currency === "USD"
                  ? "bg-rose-100 text-rose-600"
                  : dark ? "bg-gray-700 text-gray-300" : "bg-gray-100 text-gray-500"
              }`}>
                {currency === "USD" ? "$ USD" : "៛ KHR"}
              </span>
            </Label>
            <NumInput
              value={marketValue}
              onChange={setMarketValue}
              dark={dark}
              prefix={currencyPrefix}
              placeholder={currency === "USD" ? "0.00" : "0"}
            />
            {result.exempt && marketValue > 0 && (
              <p className="mt-2 text-xs font-semibold text-emerald-500">
                ✓ {tr("propExemptNote")}
              </p>
            )}
          </CalcCard>

        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-5">

          {/* Result boxes */}
          <CalcCard>
            <div className="grid grid-cols-2 gap-3">
              <ResultBox label={tr("propertyTaxDue")} value={fmtC(result.tax)}          accent />
              <ResultBox label={tr("taxableBase")}    value={fmtC(result.taxableBase)} />
            </div>
          </CalcCard>

          {/* Donut chart */}
          <CalcCard>
            <SectionTitle>{tr("propertyBreakdown")}</SectionTitle>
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
                      paddingAngle={marketValue > 0 && !result.exempt ? 2 : 0}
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
            <ResultRow label={tr("marketValue")}         value={fmtC(result.marketValue)} />
            <ResultRow label={tr("assessedValue")}        value={fmtC(result.assessedValue)} />
            <ResultRow label={tr("exemptionThreshold")}   value={`− ${fmtC(EXEMPTION_KHR)}`} />
            <ResultRow label={tr("taxableBase")}          value={fmtC(result.taxableBase)} />
            <ResultRow label={tr("taxRate")}              value="0.1%" />
            <ResultRow label={tr("propertyTaxDue")}       value={fmtC(result.tax)} bold />
          </CalcCard>

        </div>
      </div>

      {/* ── FORMULA ── */}
      <CalcCard className="mt-6">
        <SectionTitle>{tr("formula")}</SectionTitle>
        <FormulaBox formula={tr("formula_property")} />
      </CalcCard>

      {/* ── ABOUT ── */}
      <div className={`mt-6 rounded-2xl border overflow-hidden ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 py-4">
          <h2 className={`text-sm font-bold uppercase tracking-wider ${dark ? "text-gray-500" : "text-gray-400"}`}>
            {tr("aboutPropertyTax")}
          </h2>
        </div>
        <div className={`px-6 pb-5 grid grid-cols-1 gap-x-10 gap-y-2 border-t text-sm leading-relaxed ${dark ? "border-gray-800 text-gray-400" : "border-gray-100 text-gray-600"}`}>
          {[tr("propAbout1"), tr("propAbout2"), tr("propAbout3"), tr("propAbout4"), tr("propAbout5")].map((line, i) => (
            <div key={i} className="flex gap-2 pt-3">
              <span className={`mt-0.5 shrink-0 ${dark ? "text-red-400" : "text-red-500"}`}>•</span>
              <span>{line}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── EXEMPTION TABLE ── */}
      <div className={`mt-6 rounded-2xl border overflow-hidden ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 py-4">
          <h2 className={`text-sm font-bold uppercase tracking-wider ${dark ? "text-gray-500" : "text-gray-400"}`}>
            {tr("propExemptionsTitle")}
          </h2>
        </div>
        <table className="w-full">
          <thead>
            <tr className={`text-xs font-bold uppercase tracking-wider border-t ${dark ? "border-gray-800 text-gray-500" : "border-gray-100 text-gray-400"}`}>
              <th className="px-6 py-3 text-left">{tr("propExemptCategory")}</th>
              <th className="px-6 py-3 text-left">{tr("propExemptDetailCol")}</th>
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
          {tr("propExemptNote2")}
        </div>
      </div>

      {/* ── FAQ ── */}
      <div className={`mt-8 rounded-2xl border ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 pt-6 pb-2">
          <h2 className={`text-xl font-bold ${dark ? "text-white" : "text-gray-900"}`}>
            {tr("propFaqTitle")}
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