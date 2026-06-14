import { useContext, useEffect, useMemo, useState } from "react";
import { TrendingUp, ChevronDown, ChevronUp } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { CalcShell, CalcCard, Label, ResultBox, ResultRow, FormulaBox, SectionTitle } from "../components/UI";
import { AppContext } from "../context/AppContext";

// ── Calculation method options ────────────────────────────────
const METHOD_OPTIONS = [
  { key: "standard", labelKey: "cgtMethod_standard", descriptionKey: "cgtMethodDesc_standard" },
  { key: "actual",   labelKey: "cgtMethod_actual",   descriptionKey: "cgtMethodDesc_actual"   },
];

// ── Asset type options ────────────────────────────────────────
const ASSET_OPTIONS = [
  { key: "property",    labelKey: "cgtAsset_property"    },
  { key: "lease",       labelKey: "cgtAsset_lease"       },
  { key: "investment",  labelKey: "cgtAsset_investment"  },
  { key: "goodwill",    labelKey: "cgtAsset_goodwill"    },
  { key: "license",     labelKey: "cgtAsset_license"     },
  { key: "currency",    labelKey: "cgtAsset_currency"    },
];

// ── FAQ accordion ─────────────────────────────────────────────
function FaqItem({ question, answer, dark, isLast }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`border-b ${dark ? "border-gray-800" : "border-gray-200"} ${isLast ? "border-b-0" : ""}`}>
      <button
        onClick={() => setOpen((o) => !o)}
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

// ── Number input with comma formatting ───────────────────────
function NumInput({ value, onChange, dark, currency }) {
  const [display, setDisplay] = useState("");

  useEffect(() => {
    setDisplay(value ? Number(value).toLocaleString("en-US") : "");
  }, [value]);

  const handle = (e) => {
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
    <input
      type="text"
      inputMode="numeric"
      value={display}
      onChange={handle}
      placeholder={currency === "USD" ? "0.00" : "0"}
      className={`w-full rounded-2xl border px-4 py-3 text-lg font-semibold outline-none transition
        ${dark ? "border-gray-800 bg-gray-950 text-white" : "border-gray-200 bg-white text-slate-900"}`}
    />
  );
}

// ── Currency formatting ───────────────────────────────────────
function formatCurrency(value, currency) {
  if (Number.isNaN(value) || !Number.isFinite(value)) return "-";
  if (currency === "USD") {
    return `$ ${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return `${Math.round(value).toLocaleString(undefined)} ៛`;
}

// ── Custom donut tooltip ──────────────────────────────────────
function CustomTooltip({ active, payload, dark }) {
  if (!active || !payload?.length) return null;
  const data = payload[0].payload;
  return (
    <div className={`px-3 py-2 rounded-xl shadow-lg text-xs font-semibold border ${dark ? "bg-gray-800 border-gray-700 text-white" : "bg-white border-gray-100 text-gray-800"}`}>
      <p>{data.name}</p>
      <p className="font-black mt-0.5" style={{ color: data.color }}>{data.percentage}%</p>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────
export default function CapitalGainsTax() {
  const { tr, dark, currency } = useContext(AppContext);

  const [method, setMethod]   = useState("standard");
  const [assetType, setAsset] = useState("property");
  const [saleValue, setSale]  = useState(0);
  const [actualCost, setCost] = useState(0);

  // Reset inputs when currency changes
  useEffect(() => { setSale(0); setCost(0); }, [currency]);

  // ── Calculation ───────────────────────────────────────────
  const result = useMemo(() => {
    const sale = Math.max(0, saleValue);
    if (method === "standard") {
      const gain = sale * 0.20;          // 20% of sale value (sale – 80% deduction)
      const tax  = gain * 0.20;
      return { gain, tax, sale, deduction: sale * 0.80 };
    } else {
      const cost = Math.max(0, actualCost);
      const gain = Math.max(0, sale - cost);
      const tax  = gain * 0.20;
      return { gain, tax, sale, deduction: cost };
    }
  }, [method, saleValue, actualCost]);

  // ── Donut data ────────────────────────────────────────────
  const donutData = useMemo(() => {
    if (result.sale === 0) {
      return [{ name: tr("cgtPayable"), value: 1, color: "#8b5cf6", percentage: 100 }];
    }
    const taxPct  = Math.min(100, Math.round((result.tax / result.sale) * 100));
    const gainPct = Math.min(100 - taxPct, Math.round((result.gain / result.sale) * 100));
    const restPct = 100 - taxPct - gainPct;
    return [
      { name: tr("cgtPayable"),    value: result.tax,                        color: "#8b5cf6", percentage: taxPct  },
      { name: tr("cgtGain"),       value: Math.max(0, result.gain - result.tax), color: "#f59e0b", percentage: gainPct },
      { name: tr("cgtDeduction"),  value: result.deduction,                  color: "#10b981", percentage: restPct },
    ].filter((d) => d.value > 0);
  }, [result, tr]);

  // ── Exemption rows ────────────────────────────────────────
  const exemptionRows = [
    { category: tr("cgtExemption_primaryHome"),  detail: tr("cgtExemptionDetail_primaryHome")  },
    { category: tr("cgtExemption_familyTransfer"),detail: tr("cgtExemptionDetail_familyTransfer")},
    { category: tr("cgtExemption_stateAsset"),   detail: tr("cgtExemptionDetail_stateAsset")   },
    { category: tr("cgtExemption_diplomatic"),   detail: tr("cgtExemptionDetail_diplomatic")   },
  ];

  return (
    <CalcShell
      title={tr("capitalGains")}
      description={tr("capitalGainsDescription")}
      icon={TrendingUp}
      color="#8b5cf6"
      lightBg="#f5f3ff"
      darkBg="#2e1065"
    >
      {/* ── DESCRIPTION BANNER ── */}
      <div className={`mb-5 px-6 py-4 rounded-2xl ${dark ? "bg-gray-800/60" : "bg-violet-50"}`}>
        <p className={`text-sm leading-relaxed ${dark ? "text-gray-300" : "text-gray-600"}`}>
          {tr("capitalGainsDescription")}
        </p>
      </div>

      {/* ── MAIN GRID ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* LEFT COLUMN */}
        <div className="space-y-5">

         

          {/* Asset type selector */}
          <CalcCard>
            <SectionTitle>{tr("cgtAssetType")}</SectionTitle>
            <div className="grid grid-cols-2 gap-2">
              {ASSET_OPTIONS.map(({ key, labelKey }) => (
                <button
                  key={key}
                  onClick={() => setAsset(key)}
                  className={`px-3 py-2 rounded-xl border text-sm font-medium text-left transition-all
                    ${assetType === key
                      ? dark ? "bg-violet-900/20 border-violet-700/40 text-violet-300" : "bg-violet-50 border-violet-200 text-violet-700"
                      : dark ? "border-gray-800 text-gray-400 hover:border-gray-700" : "border-gray-100 text-gray-500 hover:border-gray-200"
                    }`}
                >
                  {tr(labelKey)}
                </button>
              ))}
            </div>
          </CalcCard>

           {/* Method selector */}
          <CalcCard>
            <SectionTitle>{tr("cgtMethodTitle")}</SectionTitle>
            <div className="space-y-2">
              {METHOD_OPTIONS.map(({ key, labelKey, descriptionKey }) => (
                <button
                  key={key}
                  onClick={() => { setMethod(key); setSale(0); setCost(0); }}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-left transition-all
                    ${method === key
                      ? dark ? "bg-violet-900/20 border-violet-700/40" : "bg-violet-50 border-violet-200"
                      : dark ? "border-gray-800 hover:border-gray-700" : "border-gray-100 hover:border-gray-200"
                    }`}
                >
                  <div>
                    <p className={`text-sm font-semibold ${dark ? "text-white" : "text-gray-800"}`}>
                      {tr(labelKey)}
                    </p>
                    <p className={`text-xs mt-0.5 ${dark ? "text-gray-500" : "text-gray-400"}`}>
                      {tr(descriptionKey)}
                    </p>
                  </div>
                  <span className="text-sm font-black ml-3 flex-shrink-0 text-violet-500">20%</span>
                </button>
              ))}
            </div>
          </CalcCard>

          {/* Inputs */}
          <CalcCard>
            <Label>
              {tr("cgtSaleValue")}
              <span className={`ml-2 text-xs font-mono font-bold px-1.5 py-0.5 rounded ${dark ? "bg-gray-800 text-gray-300" : "bg-gray-100 text-gray-500"}`}>
                {currency === "USD" ? "$ USD" : "៛ KHR"}
              </span>
            </Label>
            <NumInput value={saleValue} onChange={setSale} dark={dark} currency={currency} />

            {method === "actual" && (
              <>
                <Label className="mt-4">
                  {tr("cgtActualCost")}
                  <span className={`ml-2 text-xs font-mono font-bold px-1.5 py-0.5 rounded ${dark ? "bg-gray-800 text-gray-300" : "bg-gray-100 text-gray-500"}`}>
                    {currency === "USD" ? "$ USD" : "៛ KHR"}
                  </span>
                </Label>
                <NumInput value={actualCost} onChange={setCost} dark={dark} currency={currency} />
                <p className={`mt-2 text-xs ${dark ? "text-gray-500" : "text-gray-400"}`}>
                  {tr("cgtActualCostNote")}
                </p>
              </>
            )}
          </CalcCard>

        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-5">

          {/* Result boxes */}
          <CalcCard>
            <div className="grid grid-cols-2 gap-3">
              <ResultBox label={tr("cgtPayable")} value={formatCurrency(result.tax, currency)} accent />
              <ResultBox label={tr("cgtGain")}    value={formatCurrency(result.gain, currency)} />
            </div>
          </CalcCard>

          {/* Donut chart */}
          <CalcCard>
            <SectionTitle>{tr("cgtPayable")}</SectionTitle>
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
                      {donutData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} strokeWidth={0} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip dark={dark} />} />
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

          {/* Breakdown */}
          <CalcCard>
            <SectionTitle>{tr("breakdown")}</SectionTitle>
            <ResultRow label={tr("cgtSaleValue")}  value={formatCurrency(result.sale, currency)} />
            <ResultRow
              label={method === "standard" ? tr("cgtStandardDeduction") : tr("cgtActualCostLabel")}
              value={formatCurrency(result.deduction, currency)}
            />
            <ResultRow label={tr("cgtGain")}       value={formatCurrency(result.gain, currency)} />
            <ResultRow label={tr("cgtRate")}        value="20%" />
            <ResultRow label={tr("cgtPayable")}     value={formatCurrency(result.tax, currency)} bold />
          </CalcCard>

        </div>
      </div>

      {/* ── FORMULA ── */}
      <CalcCard className="mt-6">
        <SectionTitle>{tr("formula")}</SectionTitle>
        <FormulaBox formula={tr(method === "standard" ? "cgtFormulaStandard" : "cgtFormulaActual")} />
      </CalcCard>

      {/* ── EXEMPTION TABLE ── */}
      <div className={`mt-6 rounded-2xl border overflow-hidden ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 py-4">
          <h2 className={`text-sm font-bold uppercase tracking-wider ${dark ? "text-gray-500" : "text-gray-400"}`}>
            {tr("cgtExemptionTitle")}
          </h2>
        </div>
        <table className="w-full">
          <thead>
            <tr className={`text-xs font-bold uppercase tracking-wider border-t ${dark ? "border-gray-800 text-gray-500" : "border-gray-100 text-gray-400"}`}>
              <th className="px-6 py-3 text-left">{tr("stampExemptionCategory")}</th>
              <th className="px-6 py-3 text-left">{tr("stampExemptionDetail")}</th>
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
          {tr("cgtExemptionNote")}
        </div>
      </div>

      {/* ── FAQ ── */}
      <div className={`mt-8 rounded-2xl border ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 pt-6 pb-2">
          <h2 className={`text-xl font-bold ${dark ? "text-white" : "text-gray-900"}`}>
            {tr("cgtFaqTitle")}
          </h2>
        </div>
        <div className="px-6 pb-4">
          {[1, 2, 3, 4, 5].map((n) => (
            <FaqItem
              key={n}
              question={tr(`cgtFaqQ${n}`)}
              answer={tr(`cgtFaqA${n}`)}
              dark={dark}
              isLast={n === 5}
            />
          ))}
        </div>
      </div>

    </CalcShell>
  );
}