import { useState, useContext, useEffect } from "react";
import { AppContext } from "../context/AppContext";
import { CalcShell, CalcCard, Label, ResultBox, ResultRow, FormulaBox, SectionTitle, TabSwitch } from "../components/UI";
import { Lightbulb, ChevronDown, ChevronUp } from "lucide-react";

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

const EMPTY_RESULT = { price: 0, vat: 0, stp: 0, exVAT: 0, exSTP: 0, pltBase: 0, plt: 0 };

export default function PublicLightingTax() {
  const { tr, fmt, dark, currency, exchangeRate } = useContext(AppContext);
  const [inputValue, setInputValue] = useState("");   // raw display string
  const [mode, setMode] = useState("producer");
  const [result, setResult] = useState(EMPTY_RESULT);

  // Clear input when currency switches so user re-enters in the new unit
  useEffect(() => {
    setInputValue("");
    setResult(EMPTY_RESULT);
  }, [currency]);

  const handleInputChange = (e) => {
    const raw = e.target.value.replace(/,/g, "");
    if (raw === "" || /^\d*\.?\d*$/.test(raw)) {
      setInputValue(raw);
    }
  };

  // Format the display value with commas on blur
  const handleBlur = () => {
    const num = parseFloat(inputValue);
    if (!isNaN(num) && num > 0) {
      setInputValue(num.toLocaleString("en-US", {
        minimumFractionDigits: currency === "USD" ? 2 : 0,
        maximumFractionDigits: currency === "USD" ? 2 : 0,
      }));
    }
  };

  const handleFocus = () => {
    // Strip commas on focus so user can edit cleanly
    setInputValue(inputValue.replace(/,/g, ""));
  };

  useEffect(() => {
    const raw = parseFloat(inputValue.replace(/,/g, "")) || 0;
    if (raw <= 0) { setResult(EMPTY_RESULT); return; }

    // Always calculate in KHR internally
    // If user entered USD, convert to KHR first
    const priceKHR = currency === "USD" ? raw * exchangeRate : raw;

    const vat   = priceKHR - (priceKHR / 1.1);
    const exVAT = priceKHR / 1.1;
    const stp   = exVAT - (exVAT / 1.05);
    const exSTP = exVAT / 1.05;

    if (mode === "producer") {
      const pltBase = priceKHR - vat - stp;
      const plt     = pltBase * 0.05;
      setResult({ price: priceKHR, vat, stp, exVAT, exSTP, pltBase, plt });
    } else {
      const pltBase = (priceKHR - vat - stp) * 0.20;
      const plt     = pltBase * 0.05;
      setResult({ price: priceKHR, vat, stp, exVAT, exSTP, pltBase, plt });
    }
  }, [inputValue, mode, currency, exchangeRate]);

  // ── Donut chart
  const total       = result.price || 1;
  const pltPercent  = (result.plt / total) * 100;
  const basePercent = result.price > 0 ? 100 - pltPercent : 100;

  const createArc = (() => {
    let currentAngle = -90;
    return (percentage, color, key) => {
      const angle      = (percentage / 100) * 360;
      const startAngle = currentAngle;
      const endAngle   = currentAngle + angle;
      const radius      = 80;
      const innerRadius = 50;
      const cx = 100, cy = 100;
      const x1 = cx + radius      * Math.cos((startAngle * Math.PI) / 180);
      const y1 = cy + radius      * Math.sin((startAngle * Math.PI) / 180);
      const x2 = cx + radius      * Math.cos((endAngle   * Math.PI) / 180);
      const y2 = cy + radius      * Math.sin((endAngle   * Math.PI) / 180);
      const x3 = cx + innerRadius * Math.cos((endAngle   * Math.PI) / 180);
      const y3 = cy + innerRadius * Math.sin((endAngle   * Math.PI) / 180);
      const x4 = cx + innerRadius * Math.cos((startAngle * Math.PI) / 180);
      const y4 = cy + innerRadius * Math.sin((startAngle * Math.PI) / 180);
      const largeArc = angle > 180 ? 1 : 0;
      currentAngle = endAngle;
      return (
        <path
          key={key}
          d={`M ${x1} ${y1} A 80 80 0 ${largeArc} 1 ${x2} ${y2} L ${x3} ${y3} A 50 50 0 ${largeArc} 0 ${x4} ${y4} Z`}
          fill={color}
        />
      );
    };
  })();

  const exemptionRows = [
    tr("pltRateWho1"),
    tr("pltRateWho2"),
    tr("pltRateWho3"),
  ];

  const faqItems = [
    { q: tr("pltFaqQ1"), a: tr("pltFaqA1") },
    { q: tr("pltFaqQ2"), a: tr("pltFaqA2") },
    { q: tr("pltFaqQ3"), a: tr("pltFaqA3") },
    { q: tr("pltFaqQ4"), a: tr("pltFaqA4") },
  ];

  const currencyPrefix = currency === "USD" ? "$" : "៛";
  const inputPlaceholder = currency === "USD" ? "0.00" : "0";

  return (
    <CalcShell title={tr("plt")} badge="PLT" color="#f59e0b" lightBg="#fffbeb" darkBg="#451a03" icon={Lightbulb}>

      {/* ── DESCRIPTION BANNER ── */}
      <div className={`mb-5 px-6 py-4 rounded-2xl ${dark ? "bg-gray-800/60" : "bg-amber-50"}`}>
        <p className={`text-sm leading-relaxed ${dark ? "text-gray-300" : "text-gray-600"}`}>
          {tr("pltDescription")}
        </p>
      </div>

      {/* ── MAIN GRID ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* LEFT COLUMN */}
        <div className="space-y-5">

          <CalcCard>
            <SectionTitle>{tr("calcMode")}</SectionTitle>
            <TabSwitch
              value={mode}
              onChange={setMode}
              options={[
                { value: "producer", label: tr("producerImporter") },
                { value: "reseller", label: tr("resellerWholesale") },
              ]}
            />
          </CalcCard>

          <CalcCard>
            <SectionTitle>{tr("productPrice")}</SectionTitle>
            <div className="space-y-4">
              {/* Currency badge */}
              <div className="flex items-center gap-2 mb-1">
                <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${
                  currency === "USD"
                    ? "bg-rose-100 text-rose-600"
                    : dark ? "bg-gray-700 text-gray-300" : "bg-gray-100 text-gray-500"
                }`}>
                  {currency === "USD" ? "$ USD" : "៛ KHR"}
                </span>
              </div>

              {/* Input */}
              <div className="relative">
                <span className={`absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold select-none ${dark ? "text-gray-500" : "text-gray-400"}`}>
                  {currencyPrefix}
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={inputValue}
                  onChange={handleInputChange}
                  onBlur={handleBlur}
                  onFocus={handleFocus}
                  placeholder={inputPlaceholder}
                  className={`w-full pl-9 pr-4 py-3 rounded-xl text-lg font-semibold transition-colors border-2 outline-none ${
                    dark
                      ? "bg-gray-800 text-white border-gray-700 focus:border-amber-500"
                      : "bg-gray-50 text-gray-900 border-gray-200 focus:border-amber-500"
                  }`}
                />
              </div>

              <div className={`p-3 rounded-xl text-xs ${dark ? "bg-amber-900/20 text-amber-400 border border-amber-800/30" : "bg-amber-50 text-amber-700 border border-amber-100"}`}>
                <strong>{tr("pltNoteLabel")}:</strong> {tr("pltNote")}
              </div>
            </div>
          </CalcCard>

          <CalcCard>
            <SectionTitle>{tr("formula")}</SectionTitle>
            {mode === "producer"
              ? <FormulaBox formula={tr("formulaProducer")} />
              : <FormulaBox formula={tr("formulaReseller")} />
            }
          </CalcCard>

          <CalcCard>
            <SectionTitle>{tr("pltRateTable")}</SectionTitle>
            <ul className="space-y-3 mt-1">
              {exemptionRows.map((item, i) => (
                <li key={i} className={`flex items-start gap-2 text-sm ${dark ? "text-gray-300" : "text-gray-700"}`}>
                  <span className={`mt-0.5 font-bold ${dark ? "text-amber-400" : "text-amber-500"}`}>•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className={`mt-4 text-xs ${dark ? "text-gray-600" : "text-gray-400"}`}>
              {tr("pltRateNote")}
            </p>
          </CalcCard>

        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-5">

          <div className="grid grid-cols-2 gap-3">
            <CalcCard>
              <ResultBox label={tr("pltBase")} value={fmt(result.pltBase)} />
            </CalcCard>
            <CalcCard>
              <ResultBox label={tr("pltPayable")} value={fmt(result.plt)} accent />
            </CalcCard>
          </div>

          {/* Donut Chart */}
          <CalcCard>
            <SectionTitle>{tr("pltBreakdownChart")}</SectionTitle>
            <div className="flex items-center justify-center py-6">
              <svg viewBox="0 0 200 200" className="w-48 h-48">
                {result.price > 0 ? (
                  <>
                    {createArc(basePercent, dark ? "#6b7280" : "#d1d5db", "base")}
                    {createArc(pltPercent,  "#f59e0b", "plt")}
                  </>
                ) : (
                  <path
                    d="M 100 20 A 80 80 0 1 1 99.999 20 Z M 100 50 A 50 50 0 1 0 100.001 50 Z"
                    fill={dark ? "#374151" : "#e5e7eb"}
                    fillRule="evenodd"
                  />
                )}
              </svg>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded ${dark ? "bg-gray-600" : "bg-gray-300"}`} />
                  <span className={dark ? "text-gray-300" : "text-gray-700"}>{tr("pltChartNetPrice")}</span>
                </div>
                <span className="font-semibold">{fmt(result.exSTP)}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded bg-amber-500" />
                  <span className={dark ? "text-gray-300" : "text-gray-700"}>{tr("pltChartPLT")}</span>
                </div>
                <span className="font-semibold">{fmt(result.plt)}</span>
              </div>
            </div>
          </CalcCard>

          {/* Breakdown rows */}
          <CalcCard>
            <SectionTitle>{tr("pltBreakdown")}</SectionTitle>
            <ResultRow label={tr("priceInclVAT")} value={fmt(result.price)} />
            <ResultRow label={tr("pltChartVAT")}  value={fmt(result.vat)} />
            <ResultRow label={tr("pltChartSTP")}  value={fmt(result.stp)} />
            <ResultRow label={tr("pltBase")}      value={fmt(result.pltBase)} />
            <ResultRow label={tr("pltPayable")}   value={fmt(result.plt)} bold />
          </CalcCard>

        </div>
      </div>

      {/* ── FAQ SECTION ── */}
      <div className={`mt-8 rounded-2xl border ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 pt-6 pb-2">
          <h2 className={`text-xl font-bold ${dark ? "text-white" : "text-gray-900"}`}>
            {tr("pltFaqTitle")}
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