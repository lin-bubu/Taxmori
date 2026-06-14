import { useContext, useEffect, useMemo, useState } from "react";
import { Tag, ChevronDown, ChevronUp } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { CalcShell, CalcCard, Label, ResultBox, ResultRow, FormulaBox, SectionTitle } from "../components/UI";
import { AppContext } from "../context/AppContext";

// ── Stamp type definitions ────────────────────────────────────
const STAMP_OPTIONS = [
  {
    key: "property_or_vehicle",
    labelKey: "stampType_propertyVehicle",
    descriptionKey: "stampTypeDesc_propertyVehicle",
    baseKey: "stampTypeBase_propertyVehicle",
    rate: 0.04,
  },
  {
    key: "shares",
    labelKey: "stampType_shares",
    descriptionKey: "stampTypeDesc_shares",
    baseKey: "stampTypeBase_shares",
    rate: 0.001,
  },
  {
    key: "gov_contract",
    labelKey: "stampType_govContract",
    descriptionKey: "stampTypeDesc_govContract",
    baseKey: "stampTypeBase_govContract",
    rate: 0.001,
  },
  {
    key: "company_registration",
    labelKey: "stampType_companyRegistration",
    descriptionKey: "stampTypeDesc_companyRegistration",
    baseKey: "stampTypeBase_companyRegistration",
    fixedTax: 1000000,
  },
];


// ── FAQ accordion item ────────────────────────────────────────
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

// ── Currency formatting ───────────────────────────────────────
function formatCurrency(value, currency) {
  if (Number.isNaN(value) || !Number.isFinite(value)) return "-";
  if (currency === "USD") {
    return `$ ${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return `${value.toLocaleString(undefined)} ៛`;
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
export default function StampDuty() {
  const { tr, dark, currency } = useContext(AppContext);

  const [stampType, setStampType]               = useState(STAMP_OPTIONS[0].key);
  const [transactionValue, setTransactionValue] = useState("");

  // Reset on currency change
  useEffect(() => {
    setTransactionValue("");
  }, [currency]);

  const selectedType = useMemo(
    () => STAMP_OPTIONS.find((o) => o.key === stampType) || STAMP_OPTIONS[0],
    [stampType]
  );

  // ── Calculation ───────────────────────────────────────────
const result = useMemo(() => {
  const numericValue = parseFloat(transactionValue) || 0;
  const baseValue = selectedType.fixedTax
    ? selectedType.fixedTax
    : Math.max(0, numericValue);
  const rate = selectedType.fixedTax ? 0 : selectedType.rate;
  const tax  = selectedType.fixedTax ? selectedType.fixedTax : baseValue * rate;
  return { taxBase: baseValue, rate, tax };
}, [selectedType, transactionValue]);

  // ── Donut data ────────────────────────────────────────────
  const donutData = useMemo(() => {
    if (result.taxBase === 0 || selectedType.fixedTax) {
      return [{ name: tr("stampTaxPayable"), value: 1, color: "#38bdf8", percentage: 100 }];
    }
    const taxPct  = Math.round((result.tax / result.taxBase) * 100);
    const restPct = 100 - taxPct;
    return [
      { name: tr("stampTaxPayable"),    value: result.tax,                               color: "#38bdf8", percentage: taxPct  },
      { name: tr("stampRemainingBase"), value: Math.max(0, result.taxBase - result.tax), color: "#f59e0b", percentage: restPct },
    ];
  }, [result, selectedType, tr]);

  // ── Exemption table rows ──────────────────────────────────
  const exemptionRows = [
    { category: tr("stampExemption_stateGrant"),            detail: tr("stampExemptionDetail_stateGrant")           },
    { category: tr("stampExemption_parentChild"),           detail: tr("stampExemptionDetail_parentChild")          },
    { category: tr("stampExemption_spouse"),                detail: tr("stampExemptionDetail_spouse")               },
    { category: tr("stampExemption_grandparentGrandchild"), detail: tr("stampExemptionDetail_grandparentGrandchild")},
    { category: tr("stampExemption_lowCostHousing"),        detail: tr("stampExemptionDetail_lowCostHousing")       },
  ];

  // ── FAQ items ─────────────────────────────────────────────
  const faqItems = [
    {
      q: tr("stampFaqQ1"), // "តើពន្ធប្រថាប់ត្រាគឺជាអ្វី?"
      a: tr("stampFaqA1"), // "ពន្ធប្រថាប់ត្រា គឺជាពន្ធដែលយកលើការផ្ទេរកម្មសិទ្ធិ ឬសិទ្ធិកាន់កាប់ទ្រព្យសកម្មមួយចំនួន និងលើលិខិតគតិយុត្តនានា។"
    },
    {
      q: tr("stampFaqQ2"), // "តើអ្នកណាត្រូវបង់ពន្ធប្រថាប់ត្រា?"
      a: tr("stampFaqA2"), // "អ្នកទទួលកម្មសិទ្ធិ (អ្នកទិញ ឬអ្នកទទួលអំណោយ/មរតក) ត្រូវដាក់ប្រកាស និងបង់ពន្ធក្នុងរយៈពេល ៣ ខែ បន្ទាប់ពីថ្ងៃចុះកិច្ចសន្យាផ្ទេរ។"
    },
    {
      q: tr("stampFaqQ3"), // "តើមូលដ្ឋានគិតពន្ធលើអចលនទ្រព្យគិតតាមអ្វី?"
      a: tr("stampFaqA3"), // "គិតតាមតម្លៃទីផ្សារ ឬតម្លៃក្នុងកិច្ចសន្យា ដោយយកតម្លៃខ្ពស់ជាង។ សម្រាប់យានយន្ត គិតតាមតារាងតម្លៃរបស់អគ្គនាយកដ្ឋានពន្ធដារ។"
    },
    {
      q: tr("stampFaqQ4"), // "តើការផ្ទេររវាងបងប្អូនបង្កើតត្រូវបង់ពន្ធទេ?"
      a: tr("stampFaqA4"), // "បាទ/ចាស។ ការផ្ទេររវាងបងប្អូនបង្កើត និងសាច់ញាតិផ្សេងៗ (លើកលែងតែ ឪពុកម្តាយ-កូន, ប្តី-ប្រពន្ធ, យាយតា-ចៅ) ត្រូវបង់ពន្ធ ៤%។"
    },
    {
      q: tr("stampFaqQ5"), // "តើអាចបង់ពន្ធប្រថាប់ត្រាតាមរបៀបណា?"
      a: tr("stampFaqA5"), // "អាចបង់ពន្ធបានតាម៖ ការិយាល័យពន្ធដារខេត្ត/ខណ្ឌ, ធនាគារដៃគូរដ្ឋ, ឬកម្មវិធី GDT HomeTax។"
    },
  ];

  return (
    <CalcShell
      title={tr("stamp")}
      description={tr("stampDescription")}
      icon={Tag}
      color="#06b6d4"
      lightBg="#ecfeff"
      darkBg="#083344"
    >
      {/* ── DESCRIPTION BANNER ── */}
      <div className={`mb-5 px-6 py-4 rounded-2xl ${dark ? "bg-gray-800/60" : "bg-cyan-50"}`}>
        <p className={`text-sm leading-relaxed ${dark ? "text-gray-300" : "text-gray-600"}`}>
          {tr("stampDescription")}
        </p>
      </div>

      {/* ── MAIN GRID ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* LEFT COLUMN */}
        <div className="space-y-5">

          {/* Stamp type selector */}
          <CalcCard>
            <SectionTitle>{tr("stamp")}</SectionTitle>
            <div className="space-y-2">
              {STAMP_OPTIONS.map(({ key, labelKey, descriptionKey, rate, fixedTax }) => (
                <button
                  key={key}
                  onClick={() => setStampType(key)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-left transition-all
                    ${stampType === key
                      ? dark ? "bg-cyan-900/20 border-cyan-700/40" : "bg-cyan-50 border-cyan-200"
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
                  <span className={`text-sm font-black ml-3 flex-shrink-0 ${fixedTax ? "text-rose-500" : "text-cyan-500"}`}>
                    {fixedTax ? tr("stampFixedRate") : `${(rate * 100).toFixed(1)}%`}
                  </span>
                </button>
              ))}
            </div>

            {/* Selected type info box */}
            <div className={`rounded-2xl border p-4 text-sm mt-3 ${dark ? "border-gray-800 bg-gray-950/70" : "border-gray-200 bg-slate-50"}`}>
              <p className={`font-semibold ${dark ? "text-white" : "text-slate-900"}`}>
                {tr(selectedType.baseKey)}
              </p>
              <p className={`mt-2 text-sm ${dark ? "text-gray-400" : "text-slate-600"}`}>
                {tr(selectedType.descriptionKey)}
              </p>
            </div>
          </CalcCard>

          {/* Transaction value input — hidden for fixed-tax types */}
          {!selectedType.fixedTax && (
            <CalcCard>
              <Label>
                {tr("transferValue")}
                <span className={`ml-2 text-xs font-mono font-bold px-1.5 py-0.5 rounded ${dark ? "bg-gray-800 text-gray-300" : "bg-gray-100 text-gray-500"}`}>
                  {currency === "USD" ? "$ USD" : "៛ KHR"}
                </span>
              </Label>
              <input
                type="number"
                min="0"
                value={transactionValue}
                onChange={(e) => setTransactionValue(Number(e.target.value))}
                className={`w-full rounded-2xl border px-4 py-3 text-lg font-semibold outline-none transition
                  ${dark ? "border-gray-800 bg-gray-950 text-white" : "border-gray-200 bg-white text-slate-900"}`}
                placeholder={currency === "USD" ? "0.00" : "0"}
              />
            </CalcCard>
          )}

        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-5">

          {/* Result boxes */}
          <CalcCard>
            <div className="grid grid-cols-2 gap-3">
              <ResultBox label={tr("stampTaxPayable")} value={formatCurrency(result.tax, currency)} accent />
              <ResultBox label={tr("stampTaxBase")}    value={formatCurrency(result.taxBase, currency)} />
            </div>
          </CalcCard>

          {/* Donut chart */}
          <CalcCard>
            <SectionTitle>{tr("stampTaxPayable")}</SectionTitle>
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

          {/* Breakdown rows */}
          <CalcCard>
            <SectionTitle>{tr("breakdown")}</SectionTitle>
            <ResultRow label={tr("stampTaxBase")} value={formatCurrency(result.taxBase, currency)} />
            <ResultRow
              label={tr("stampRate")}
              value={selectedType.fixedTax ? tr("stampFixedRate") : `${(result.rate * 100).toFixed(2)}%`}
            />
            <ResultRow label={tr("stampTaxPayable")} value={formatCurrency(result.tax, currency)} bold />
          </CalcCard>

        </div>
      </div>

      {/* ── FULL-WIDTH FORMULA ── */}
      <CalcCard className="mt-6">
        <SectionTitle>{tr("formula")}</SectionTitle>
        <FormulaBox formula={tr("stampFormula")} />
      </CalcCard>

      {/* ── FULL-WIDTH EXEMPTION TABLE ── */}
      <div className={`mt-6 rounded-2xl border overflow-hidden ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 py-4">
          <h2 className={`text-sm font-bold uppercase tracking-wider ${dark ? "text-gray-500" : "text-gray-400"}`}>
            {tr("stampExemptionTitle")}
          </h2>
        </div>
        <table className="w-full">
          <thead>
            <tr className={`text-xs font-bold uppercase tracking-wider border-t ${dark ? "border-gray-800 text-gray-500" : "border-gray-100 text-gray-400"}`}>
              <th className="px-6 py-3 text-left">{tr("stampExemptionCategory")}</th>
            </tr>
          </thead>
          <tbody>
            {exemptionRows.map((row, i) => (
              <tr
                key={i}
                className={`border-t text-sm transition-colors ${dark ? "border-gray-800 hover:bg-gray-800/50" : "border-gray-100 hover:bg-gray-50"}`}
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
          {tr("stampExemptionNote")}
        </div>
      </div>

      {/* ── FULL-WIDTH FAQ ── */}
      <div className={`mt-8 rounded-2xl border ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
  <div className="px-6 pt-6 pb-2">
    <h2 className={`text-xl font-bold ${dark ? "text-white" : "text-gray-900"}`}>
      {tr("stampFaqTitle")}
    </h2>
  </div>
  <div className="px-6 pb-4">
    {[1, 2, 3, 4, 5].map((n) => (
      <FaqItem
        key={n}
        question={tr(`stampFaqQ${n}`)}
        answer={tr(`stampFaqA${n}`)}
        dark={dark}
        isLast={n === 5}
      />
    ))}
  </div>
</div>

    </CalcShell>
  );
}