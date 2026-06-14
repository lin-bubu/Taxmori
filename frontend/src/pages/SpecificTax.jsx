import { useState, useContext, useEffect, useRef } from "react";
import { AppContext } from "../context/AppContext";
import { CalcShell, CalcCard, Label, ResultBox, ResultRow, FormulaBox, SectionTitle } from "../components/UI";
import { Zap, ChevronDown, ChevronUp } from "lucide-react";

// ── Category definitions ──────────────────────────────────────
// GOODS:    Tax Base = 0.9 × ((InvoicePrice ÷ 1.1) ÷ (1 + SPT Rate))
// SERVICES: Tax Base = InvoicePrice ÷ (1 + 10% + SPT Rate)
const GOODS_CATEGORIES = [
  { value: "spirits",    rate: 0.35, color: "#7c3aed" },
  { value: "beer",       rate: 0.30, color: "#2563eb" },
  { value: "cigarettes", rate: 0.20, color: "#64748b" },
  { value: "cigars",     rate: 0.25, color: "#78716c" },
  { value: "softdrinks", rate: 0.10, color: "#06b6d4" },
  { value: "cement",     rate: 0.05, color: "#a16207" },
];

const SERVICE_CATEGORIES = [
  { value: "airticket",     rate: 0.10, color: "#ec4899" },
  { value: "entertainment", rate: 0.10, color: "#f59e0b" },
  { value: "telecom",       rate: 0.03, color: "#10b981" },
];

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
            ? "bg-gray-800 text-white border-gray-700 focus:border-violet-500"
            : "bg-gray-50 text-gray-900 border-gray-200 focus:border-violet-500"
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

// ── Animated donut chart (Tax Base + STP only) ───────────────
function DonutChart({ result, fmtC, tr, dark }) {
  const animRef = useRef(null);
  const prevRef = useRef({ stp: 0, net: 0 });
  const [anim, setAnim] = useState({ stp: 0, net: 0 });

  const stp   = result.stp;
  const net   = result.taxBase;
  const total = (net + stp) > 0 ? (net + stp) : 1;

  useEffect(() => {
    const from = { ...prevRef.current };
    const to   = { stp, net };
    const dur  = 520;
    const t0   = performance.now();
    if (animRef.current) cancelAnimationFrame(animRef.current);
    const tick = (now) => {
      const p    = Math.min((now - t0) / dur, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      setAnim({
        stp: from.stp + (to.stp - from.stp) * ease,
        net: from.net + (to.net - from.net) * ease,
      });
      if (p < 1) animRef.current = requestAnimationFrame(tick);
      else        prevRef.current = to;
    };
    animRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animRef.current);
  }, [stp, net]);

  const cx = 80, cy = 80, r = 58, sw = 20;
  const circ = 2 * Math.PI * r;

  const segments = [
    { key: "net", value: anim.net, color: result.color, label: tr("stpNetBase") },
    { key: "stp", value: anim.stp, color: "#f43f5e",    label: tr("stpPayable") },
  ];

  let cumPct = 0;
  const arcs = segments.map(seg => {
    const pct    = seg.value / total;
    const dash   = pct * circ;
    const offset = circ * (1 - cumPct) + circ * 0.25;
    cumPct += pct;
    return { ...seg, dash, offset };
  });

  const stpPct = total > 0 ? ((stp / total) * 100).toFixed(1) : "0.0";

  return (
    <CalcCard>
      <SectionTitle>{tr("stpBreakdown")}</SectionTitle>
      <div className="flex items-center gap-5">
        <div className="relative flex-shrink-0">
          <svg width="160" height="160" viewBox="0 0 160 160">
            <circle cx={cx} cy={cy} r={r} fill="none"
              stroke={dark ? "#1f2937" : "#f1f5f9"} strokeWidth={sw} />
            {arcs.map(arc => (
              <circle key={arc.key}
                cx={cx} cy={cy} r={r} fill="none"
                stroke={arc.color}
                strokeWidth={sw}
                strokeLinecap="butt"
                strokeDasharray={`${arc.dash} ${circ - arc.dash}`}
                strokeDashoffset={arc.offset}
              />
            ))}
            <text x={cx} y={cy - 9} textAnchor="middle" fontSize="10"
              fill={dark ? "#6b7280" : "#9ca3af"} fontFamily="sans-serif">STP</text>
            <text x={cx} y={cy + 10} textAnchor="middle" fontSize="15" fontWeight="800"
              fill={dark ? "#f9fafb" : "#111827"} fontFamily="sans-serif">
              {stpPct}%
            </text>
            <text x={cx} y={cy + 24} textAnchor="middle" fontSize="9"
              fill={dark ? "#4b5563" : "#d1d5db"} fontFamily="sans-serif">of base</text>
          </svg>
        </div>

        <div className="flex flex-col gap-2.5 flex-1 min-w-0">
          {[
            { color: result.color, label: tr("stpNetBase"), value: net },
            { color: "#f43f5e",    label: tr("stpPayable"), value: stp },
          ].map(item => (
            <div key={item.label} className="flex items-center gap-2 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: item.color }} />
              <span className={`text-xs flex-1 truncate ${dark ? "text-gray-400" : "text-gray-500"}`}>
                {item.label}
              </span>
              <span className={`text-xs font-semibold font-mono flex-shrink-0 ${dark ? "text-gray-200" : "text-gray-700"}`}>
                {fmtC(item.value)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </CalcCard>
  );
}

// ── Type toggle button (Goods / Services) ─────────────────────
function TypeToggle({ type, setType, tr, dark }) {
  const base = `flex-1 py-2.5 px-3 rounded-xl text-sm font-semibold transition-all border-2`;
  const active = `border-violet-400 bg-violet-50 text-violet-700 ${dark ? "bg-violet-900/30 text-violet-300 border-violet-500" : ""}`;
  const inactive = `border-transparent text-gray-500 ${dark ? "hover:bg-gray-800" : "hover:bg-gray-100"}`;
  return (
    <div className={`flex gap-2 p-1 rounded-2xl mb-5 ${dark ? "bg-gray-800" : "bg-gray-100"}`}>
      <button className={`${base} ${type === "goods" ? active : inactive}`} onClick={() => setType("goods")}>
        {tr("stpTypeGoods")}
      </button>
      <button className={`${base} ${type === "services" ? active : inactive}`} onClick={() => setType("services")}>
        {tr("stpTypeServices")}
      </button>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────
export default function SpecificTax() {
  const { tr, dark, lang, currency } = useContext(AppContext);

  const [type, setType]           = useState("goods");
  const [cat, setCat]             = useState("spirits");
  const [invoicePrice, setInvoicePrice] = useState(0);
  const [result, setResult]       = useState(null);

  const categories = type === "goods" ? GOODS_CATEGORIES : SERVICE_CATEGORIES;

  // Reset category and input when type switches
  useEffect(() => {
    setCat(categories[0].value);
    setInvoicePrice(0);
  }, [type]);

  // Reset input when currency switches
  useEffect(() => {
    setInvoicePrice(0);
  }, [currency]);

  // ── Core calculation (STP only, no VAT) ──────────────────────
  useEffect(() => {
    const found = categories.find(c => c.value === cat);
    if (!found) return;
    const { rate, color } = found;
    const label = tr(`stpCat_${cat}`);
    const zero  = { taxBase: 0, stp: 0, invoicePrice: 0, rate, label, color, type };

    if (!invoicePrice || invoicePrice <= 0) { setResult(zero); return; }

    if (type === "goods") {
      // Strip VAT, then strip STP, then apply 90% rule
      const preVat  = invoicePrice / 1.1;
      const taxBase = 0.9 * (preVat / (1 + rate));
      const stp     = taxBase * rate;
      setResult({ taxBase, stp, invoicePrice, rate, label, color, type });
    } else {
      // Services: Tax Base = Invoice Price ÷ (1 + 10% + SPT Rate)
      const taxBase = invoicePrice / (1 + 0.10 + rate);
      const stp     = taxBase * rate;
      setResult({ taxBase, stp, invoicePrice, rate, label, color, type });
    }
  }, [type, invoicePrice, cat, lang, currency]);

  const fmtC           = (v) => formatCurrency(v, currency);
  const currencyPrefix = currency === "USD" ? "$" : "";
  const activeCat      = categories.find(c => c.value === cat);

  const goodsFormula   = "Tax Base = 0.9 × (Invoice Price ÷ 1.1) ÷ (1 + SPT Rate)\nSPT Amount = Tax Base × SPT Rate";
  const serviceFormula = "Tax Base = Invoice Price ÷ (1 + 10% + SPT Rate)\nSPT Amount = Tax Base × SPT Rate";

  const faqItems = [
    { q: tr("stpFaqQ1"), a: tr("stpFaqA1") },
    { q: tr("stpFaqQ2"), a: tr("stpFaqA2") },
    { q: tr("stpFaqQ3"), a: tr("stpFaqA3") },
    { q: tr("stpFaqQ4"), a: tr("stpFaqA4") },
    { q: tr("stpFaqQ5"), a: tr("stpFaqA5") },
    { q: tr("stpFaqQ6"), a: tr("stpFaqA6") },
  ];

  return (
    <CalcShell title={tr("stp")} badge="STP" color="#8b5cf6" lightBg="#f5f3ff" darkBg="#2e1065" icon={Zap}>

      {/* ── DESCRIPTION BANNER ── */}
      <div className={`mb-5 px-6 py-4 rounded-2xl ${dark ? "bg-gray-800/60" : "bg-violet-50"}`}>
        <p className={`text-sm leading-relaxed ${dark ? "text-gray-300" : "text-gray-600"}`}>
          {tr("stpDescription")}
        </p>
      </div>

      {/* ── MAIN GRID ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* LEFT COLUMN */}
        <div className="space-y-5">
          <CalcCard>
            <h3 className={`text-2xl font-bold mb-4 ${dark ? "text-white" : "text-gray-900"}`}>
              {tr("stpProductDetails")}
            </h3>

            {/* Goods / Services toggle */}
            <TypeToggle type={type} setType={setType} tr={tr} dark={dark} />

            {/* Category selector */}
            <SectionTitle>{tr("category")}</SectionTitle>
            <div className="grid grid-cols-1 gap-2 mb-5">
              {categories.map(c => (
                <button
                  key={c.value}
                  onClick={() => setCat(c.value)}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl border text-left transition-all
                    ${cat === c.value
                      ? "border-transparent shadow-sm"
                      : dark ? "border-gray-800 hover:border-gray-700" : "border-gray-100 hover:border-gray-200"
                    }`}
                  style={cat === c.value ? { backgroundColor: c.color + "15", borderColor: c.color + "40" } : {}}
                >
                  <div>
                    <p className={`text-sm font-semibold ${dark ? "text-white" : "text-gray-800"}`}>
                      {tr(`stpCat_${c.value}`)}
                    </p>
                    <p className={`text-xs mt-0.5 ${dark ? "text-gray-500" : "text-gray-400"}`}>
                      {tr(`stpCatHint_${c.value}`)}
                    </p>
                  </div>
                  <span className="text-sm font-black ml-3 flex-shrink-0" style={{ color: c.color }}>
                    {(c.rate * 100).toFixed(0)}%
                  </span>
                </button>
              ))}
            </div>

            {/* Invoice price input */}
            <Label>
              {tr("stpInvoicePrice")}
              <span className={`ml-2 text-xs font-mono font-bold px-1.5 py-0.5 rounded ${
                currency === "USD"
                  ? "bg-rose-100 text-rose-600"
                  : dark ? "bg-gray-700 text-gray-300" : "bg-gray-100 text-gray-500"
              }`}>
                {currency === "USD" ? "$ USD" : "៛ KHR"}
              </span>
            </Label>
            <NumInput
              value={invoicePrice}
              onChange={setInvoicePrice}
              dark={dark}
              prefix={currencyPrefix}
              placeholder={currency === "USD" ? "0.00" : "0"}
            />
            <p className={`mt-2 text-xs ${dark ? "text-gray-500" : "text-gray-400"}`}>
              {tr("stpInvoicePriceHint")}
            </p>

            {activeCat && (
              <div className="mt-3 flex items-center gap-2">
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded"
                  style={{ backgroundColor: activeCat.color + "20", color: activeCat.color }}>
                  {tr("stpRateLabel")}: {(activeCat.rate * 100).toFixed(0)}%
                </span>
              </div>
            )}
          </CalcCard>

          {/* Formula */}
          <CalcCard>
            <SectionTitle>{tr("formula")}</SectionTitle>
            <FormulaBox formula={type === "goods" ? goodsFormula : serviceFormula} />
            <p className={`mt-2 text-xs ${dark ? "text-gray-500" : "text-gray-400"}`}>
              {type === "goods" ? tr("stpGoodsBaseNote") : tr("stpServicesBaseNote")}
            </p>
          </CalcCard>
        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-5">
          {result && (
            <>
              {/* Summary boxes */}
              <CalcCard>
                <div className="grid grid-cols-2 gap-3">
                  <ResultBox label={tr("stpTaxBase")} value={fmtC(result.taxBase)} />
                  <ResultBox label={tr("stpPayable")} value={fmtC(result.stp)} accent />
                </div>
              </CalcCard>

              {/* Animated donut */}
              <DonutChart result={result} fmtC={fmtC} tr={tr} dark={dark} />

              {/* Calculation steps */}
              <CalcCard>
                <SectionTitle>{tr("stpCalcSteps")}</SectionTitle>
                <ResultRow label={tr("category")}        value={result.label} />
                <ResultRow label={tr("stpRate")}         value={`${(result.rate * 100).toFixed(0)}%`} />
                <ResultRow label={tr("stpInvoicePrice")} value={fmtC(result.invoicePrice)} />

                {type === "goods" ? (
                  <>
                    <ResultRow label={tr("stpPreVAT")}  value={fmtC(result.invoicePrice / 1.1)} />
                    <ResultRow label={tr("stpTaxBase")} value={fmtC(result.taxBase)} />
                    <ResultRow label={tr("stpPayable")} value={fmtC(result.stp)} bold />
                  </>
                ) : (
                  <>
                    <ResultRow label={tr("stpTaxBase")} value={fmtC(result.taxBase)} />
                    <ResultRow label={tr("stpPayable")} value={fmtC(result.stp)} bold />
                  </>
                )}
              </CalcCard>
            </>
          )}
        </div>
      </div>

      {/* ── FAQ SECTION ── */}
   

    </CalcShell>
  );
}