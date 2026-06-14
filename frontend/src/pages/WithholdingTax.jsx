import { useState, useContext, useEffect } from "react";
import { AppContext } from "../context/AppContext";
import { CalcShell, CalcCard, Label, Toggle, ResultBox, ResultRow, FormulaBox, SectionTitle } from "../components/UI";
import { CreditCard, ChevronDown, ChevronUp } from "lucide-react";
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
            ? "bg-gray-800 text-white border-gray-700 focus:border-cyan-500"
            : "bg-gray-50 text-gray-900 border-gray-200 focus:border-cyan-500"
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

// ── WHT rate definitions ──────────────────────────────────────
const RESIDENT_RATES = [
  { key: "services",       rate: 0.15 },
  { key: "rent",           rate: 0.10 },
  { key: "interest_fixed", rate: 0.06 },
  { key: "interest_save",  rate: 0.04 },
  { key: "dividends",      rate: 0.00 },
];

const NON_RESIDENT_RATE_STD = 0.14;
const NON_RESIDENT_RATE_DTA = 0.10;

// ── Main calculator ───────────────────────────────────────────
export default function WithholdingTax() {
  const { tr, fmt, dark, currency } = useContext(AppContext);

  const [isResident, setIsResident] = useState(true);
  const [paymentTypeKey, setPaymentTypeKey] = useState("services");
  const [useDTA, setUseDTA] = useState(false);
  const [amount, setAmount] = useState(0);
  const [result, setResult] = useState({ amount: 0, rate: 0.15, withheld: 0, net: 0, exempt: false });

  // Reset when currency switches
  useEffect(() => { setAmount(0); }, [currency]);

  // Always compute result (show 0 by default like PPT)
  useEffect(() => {
    let rate;
    if (isResident) {
      rate = RESIDENT_RATES.find(r => r.key === paymentTypeKey)?.rate ?? 0.15;
    } else {
      rate = useDTA ? NON_RESIDENT_RATE_DTA : NON_RESIDENT_RATE_STD;
    }
    const withheld = amount * rate;
    const net = amount - withheld;
    setResult({ amount, rate, withheld, net, exempt: rate === 0 });
  }, [amount, isResident, paymentTypeKey, useDTA]);

  const fmtC = (v) => formatCurrency(v, currency);
  const currencyPrefix = currency === "USD" ? "$" : "";

  const selectedRate = isResident
    ? (RESIDENT_RATES.find(r => r.key === paymentTypeKey)?.rate ?? 0.15)
    : (useDTA ? NON_RESIDENT_RATE_DTA : NON_RESIDENT_RATE_STD);

  // Donut — always render (use placeholder slice when amount=0 like PPT)
  const donutData = result.exempt
    ? [{ name: tr("whtNet"), value: result.amount > 0 ? Math.round(result.amount) : 1, color: "#06b6d4", percentage: 100 }]
    : result.amount > 0
      ? [
          { name: tr("whtNet"),      value: Math.round(result.net),      color: "#06b6d4", percentage: ((result.net / result.amount) * 100).toFixed(0) },
          { name: tr("whtWithheld"), value: Math.round(result.withheld), color: "#f59e0b", percentage: ((result.withheld / result.amount) * 100).toFixed(0) },
        ].filter(d => d.value > 0)
      : [
          { name: tr("whtNet"),      value: 1, color: "#06b6d4", percentage: (100 - selectedRate * 100).toFixed(0) },
          { name: tr("whtWithheld"), value: selectedRate > 0 ? 1 : 0, color: "#f59e0b", percentage: (selectedRate * 100).toFixed(0) },
        ].filter(d => d.value > 0);

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const data = payload[0].payload;
    return (
      <div className={`px-3 py-2 rounded-xl shadow-lg text-xs font-semibold border ${dark ? "bg-gray-800 border-gray-700 text-white" : "bg-white border-gray-100 text-gray-800"}`}>
        <p>{data.name}</p>
        <p className="font-black mt-0.5" style={{ color: data.color }}>{data.percentage}%</p>
        <p className={`text-xs mt-1 ${dark ? "text-gray-500" : "text-gray-400"}`}>{fmtC(result.amount > 0 ? (data.name === tr("whtNet") ? result.net : result.withheld) : 0)}</p>
      </div>
    );
  };

  const exemptionRows = [
  { category: tr("whtExemptGovCategory"),     detail: tr("whtExemptGovDetail") },
  { category: tr("whtExemptVATCategory"),     detail: tr("whtExemptVATDetail") },
  { category: tr("whtExemptBankCategory"),    detail: tr("whtExemptBankDetail") },
  { category: tr("whtExemptNGOCategory"),     detail: tr("whtExemptNGODetail") },
  { category: tr("whtExemptDTACategory"),     detail: tr("whtExemptDTADetail") },
  { category: tr("whtExemptMinorCategory"),   detail: tr("whtExemptMinorDetail") },
];

  const faqItems = [
    { q: tr("whtFaqQ1"), a: tr("whtFaqA1") },
    { q: tr("whtFaqQ2"), a: tr("whtFaqA2") },
    { q: tr("whtFaqQ3"), a: tr("whtFaqA3") },
    { q: tr("whtFaqQ4"), a: tr("whtFaqA4") },
    { q: tr("whtFaqQ6"), a: tr("whtFaqA6") },
  ];

  return (
    <CalcShell title={tr("wht")} badge="WHT" color="#06b6d4" lightBg="#ecfeff" darkBg="#083344" icon={CreditCard}>

      {/* ── DESCRIPTION BANNER ── */}
      <div className={`mb-5 px-6 py-4 rounded-2xl ${dark ? "bg-gray-800/60" : "bg-cyan-50"}`}>
        <p className={`text-sm leading-relaxed ${dark ? "text-gray-300" : "text-gray-600"}`}>
          {tr("whtDescription")}
        </p>
      </div>

      {/* ── MAIN GRID ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* LEFT COLUMN */}
        <div className="space-y-5">

          <CalcCard>
           

            {/* Recipient type toggle */}
            <SectionTitle>{tr("whtRecipientType")}</SectionTitle>
            <div className="flex rounded-xl overflow-hidden border-2 border-gray-200 dark:border-gray-700 mb-4">
              {[{ v: true, label: tr("resident") }, { v: false, label: tr("nonResident") }].map(({ v, label }) => (
                <button
                  key={String(v)}
                  onClick={() => setIsResident(v)}
                  className={`flex-1 py-2.5 text-sm font-semibold transition-colors
                    ${isResident === v
                      ? dark ? "bg-cyan-600 text-white" : "bg-cyan-500 text-white"
                      : dark ? "bg-transparent text-gray-400 hover:text-gray-200" : "bg-transparent text-gray-500 hover:text-gray-700"
                    }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Payment type — residents */}
            {isResident && (
              <div className="space-y-2">
                <SectionTitle>{tr("paymentType")}</SectionTitle>
                {RESIDENT_RATES.map(({ key, rate }) => (
                  <button
                    key={key}
                    onClick={() => setPaymentTypeKey(key)}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-left transition-all
                      ${paymentTypeKey === key
                        ? dark ? "bg-cyan-900/20 border-cyan-700/40" : "bg-cyan-50 border-cyan-200"
                        : dark ? "border-gray-800 hover:border-gray-700" : "border-gray-100 hover:border-gray-200"
                      }`}
                  >
                    <div>
                      <p className={`text-sm font-semibold ${dark ? "text-white" : "text-gray-800"}`}>{tr(`whtType_${key}`)}</p>
                      <p className={`text-xs mt-0.5 ${dark ? "text-gray-500" : "text-gray-400"}`}>{tr(`whtTypeHint_${key}`)}</p>
                    </div>
                    <span className={`text-sm font-black ml-3 flex-shrink-0 ${rate === 0 ? "text-emerald-500" : "text-cyan-500"}`}>
                      {rate === 0 ? tr("whtExemptLabel") : `${(rate * 100).toFixed(0)}%`}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* DTA toggle — non-residents */}
            {!isResident && (
              <div className="space-y-3">
                <SectionTitle>{tr("whtNonResidentRate")}</SectionTitle>
                <Toggle
                  label={tr("applyDTA")}
                  hint={tr("whtDTAHint")}
                  checked={useDTA}
                  onChange={setUseDTA}
                />
                <div className={`p-3 rounded-xl text-sm font-semibold ${dark ? "bg-gray-800 text-gray-300" : "bg-gray-50 text-gray-600"}`}>
                  {tr("whtCurrentRate")}{" "}
                  <span className="text-cyan-500">{(selectedRate * 100).toFixed(0)}%</span>
                  <span className={`ml-2 text-xs ${dark ? "text-gray-500" : "text-gray-400"}`}>
                    {useDTA ? tr("whtDTAReduced") : tr("whtStandard")}
                  </span>
                </div>
                <p className={`text-xs ${dark ? "text-gray-500" : "text-gray-400"}`}>
                  {tr("whtNonResidentNote")}
                </p>
              </div>
            )}
          </CalcCard>

          {/* Amount input */}
          <CalcCard>
            <Label>
              {tr("paymentAmount")}
              <span className={`ml-2 text-xs font-mono font-bold px-1.5 py-0.5 rounded ${
                currency === "USD"
                  ? "bg-rose-100 text-rose-600"
                  : dark ? "bg-gray-700 text-gray-300" : "bg-gray-100 text-gray-500"
              }`}>
                {currency === "USD" ? "$ USD" : "៛ KHR"}
              </span>
            </Label>
            <NumInput
              value={amount}
              onChange={setAmount}
              dark={dark}
              prefix={currencyPrefix}
              placeholder={currency === "USD" ? "0.00" : "0"}
            />
          </CalcCard>

        </div>

        {/* RIGHT COLUMN — always show results (0 by default) */}
        <div className="space-y-5">

          {/* Result boxes */}
          <CalcCard>
            <div className="grid grid-cols-2 gap-3">
              <ResultBox label={tr("whtWithheld")} value={fmtC(result.withheld)} accent />
              <ResultBox label={tr("whtNet")}      value={fmtC(result.net)} />
            </div>
          </CalcCard>

          {/* Donut chart — always rendered */}
          <CalcCard>
            <SectionTitle>{tr("whtPaymentBreakdown")}</SectionTitle>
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
                      paddingAngle={result.amount > 0 ? 2 : 0}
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
            <ResultRow label={tr("grossPayment")}   value={fmtC(result.amount)} />
            <ResultRow label={tr("whtRate")}         value={`${(result.rate * 100).toFixed(0)}%`} />
            <ResultRow label={tr("whtWithheld")}    value={`– ${fmtC(result.withheld)}`} />
            <ResultRow label={tr("whtNet")}          value={fmtC(result.net)}       bold />
          </CalcCard>

        </div>
      </div>

      {/* ── FULL-WIDTH FORMULA ── */}
      <CalcCard className="mt-6">
        <SectionTitle>{tr("formula")}</SectionTitle>
        <FormulaBox formula={tr("formula_wht")} />
      </CalcCard>

      {/* ── FULL-WIDTH ABOUT WHT ── */}
      <div className={`mt-6 rounded-2xl border overflow-hidden ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 py-4">
          <h2 className={`text-sm font-bold uppercase tracking-wider ${dark ? "text-gray-500" : "text-gray-400"}`}>
            {tr("aboutWHT")}
          </h2>
        </div>
        <div className={`px-6 pb-5 grid grid-cols-1  gap-x-10 gap-y-2 border-t text-sm leading-relaxed ${dark ? "border-gray-800 text-gray-400" : "border-gray-100 text-gray-600"}`}>
          {[
            tr("whtAbout1"),
            tr("whtAbout2"),
            tr("whtAbout3"),
            tr("whtAbout4"),
            tr("whtAbout5"),
          ].map((line, i) => (
            <div key={i} className="flex gap-2 pt-3">
              <span className={`mt-0.5 shrink-0 ${dark ? "text-cyan-400" : "text-cyan-500"}`}>•</span>
              <span>{line}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── FULL-WIDTH EXEMPTION TABLE ── */}
      <div className={`mt-6 rounded-2xl border overflow-hidden ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 py-4">
          <h2 className={`text-sm font-bold uppercase tracking-wider ${dark ? "text-gray-500" : "text-gray-400"}`}>
            {tr("whtExemptionsTitle")}
          </h2>
        </div>
        <table className="w-full">
          <thead>
            <tr className={`text-xs font-bold uppercase tracking-wider border-t ${dark ? "border-gray-800 text-gray-500" : "border-gray-100 text-gray-400"}`}>
              <th className="px-6 py-3 text-left">{tr("whtExemptCategory")}</th>
              <th className="px-6 py-3 text-left">{tr("whtExemptDetail")}</th>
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
                <td className={`px-6 py-4 font-semibold ${dark ? "text-gray-300" : "text-gray-700"}`}>{row.category}</td>
                <td className={`px-6 py-4 ${dark ? "text-gray-400" : "text-gray-500"}`}>{row.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className={`px-6 py-3 border-t text-xs ${dark ? "border-gray-800 text-gray-600" : "border-gray-100 text-gray-400"}`}>
          {tr("whtExemptNote")}
        </div>
      </div>

      {/* ── FULL-WIDTH FAQ SECTION ── */}
      <div className={`mt-8 rounded-2xl border ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 pt-6 pb-2">
          <h2 className={`text-xl font-bold ${dark ? "text-white" : "text-gray-900"}`}>
            {tr("whtFaqTitle")}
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