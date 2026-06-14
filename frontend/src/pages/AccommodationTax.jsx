import { useState, useContext, useEffect, useRef } from "react";
import { AppContext } from "../context/AppContext";
import { CalcShell, CalcCard, Label, ResultBox, ResultRow, FormulaBox, SectionTitle } from "../components/UI";
import { Building2, ChevronDown, ChevronUp } from "lucide-react";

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

// ── Animated donut chart ──────────────────────────────────────
function DonutChart({ result, fmtC, tr, dark }) {
  const animRef = useRef(null);
  const prevRef = useRef({ at: 0, atBase: 0, vat: 0 });
  const [anim, setAnim] = useState({ at: 0, atBase: 0, vat: 0 });

  const vat    = result.rate - result.exVAT;
  const atBase = result.taxBase;
  const at     = result.at;
  const total  = result.rate > 0 ? result.rate : 1;

  useEffect(() => {
    const from = { ...prevRef.current };
    const to   = { at, atBase, vat };
    const dur  = 520;
    const t0   = performance.now();
    if (animRef.current) cancelAnimationFrame(animRef.current);
    const tick = (now) => {
      const p    = Math.min((now - t0) / dur, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      setAnim({
        at:     from.at     + (to.at     - from.at)     * ease,
        atBase: from.atBase + (to.atBase - from.atBase) * ease,
        vat:    from.vat    + (to.vat    - from.vat)    * ease,
      });
      if (p < 1) animRef.current = requestAnimationFrame(tick);
      else        prevRef.current = to;
    };
    animRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animRef.current);
  }, [at, atBase, vat]);

  const cx = 80, cy = 80, r = 58, sw = 20;
  const circ = 2 * Math.PI * r;

  const segments = [
    { key: "atBase", value: anim.atBase, color: "#ef4444", label: tr("atTaxBase") },
    { key: "at",     value: anim.at,     color: "#f43f5e", label: tr("atPayable") },
    { key: "vat",    value: anim.vat,    color: "#10b981", label: "VAT (10%)"     },
  ];

  let cumPct = 0;
  const arcs = segments.map(seg => {
    const pct    = seg.value / total;
    const dash   = pct * circ;
    const offset = circ * (1 - cumPct) + circ * 0.25;
    cumPct += pct;
    return { ...seg, dash, offset };
  });

  const atPct = result.rate > 0 ? ((at / result.rate) * 100).toFixed(1) : "0.0";

  return (
    <CalcCard>
      <SectionTitle>{tr("atBreakdown")}</SectionTitle>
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
              fill={dark ? "#6b7280" : "#9ca3af"} fontFamily="sans-serif">AT</text>
            <text x={cx} y={cy + 10} textAnchor="middle" fontSize="15" fontWeight="800"
              fill={dark ? "#f9fafb" : "#111827"} fontFamily="sans-serif">
              {atPct}%
            </text>
            <text x={cx} y={cy + 24} textAnchor="middle" fontSize="9"
              fill={dark ? "#4b5563" : "#d1d5db"} fontFamily="sans-serif">of rate</text>
          </svg>
        </div>

        <div className="flex flex-col gap-2.5 flex-1 min-w-0">
          {[
            { color: "#ef4444", label: tr("atTaxBase"), value: atBase },
            { color: "#f43f5e", label: tr("atPayable"), value: at     },
            { color: "#10b981", label: "VAT (10%)",     value: vat    },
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
          <div className={`border-t mt-1 pt-2 ${dark ? "border-gray-800" : "border-gray-100"}`}>
            <div className="flex items-center gap-2">
              <span className={`text-xs flex-1 font-semibold ${dark ? "text-gray-300" : "text-gray-600"}`}>
                {tr("roomRate")}
              </span>
              <span className={`text-xs font-bold font-mono ${dark ? "text-white" : "text-gray-900"}`}>
                {fmtC(result.rate)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </CalcCard>
  );
}

// ── Main component ────────────────────────────────────────────
export default function AccommodationTax() {
  const { tr, dark, lang, currency } = useContext(AppContext);

  const [rate, setRate]     = useState(0);
  const [result, setResult] = useState(null);

  // Reset when currency changes
  useEffect(() => {
    setRate(0);
  }, [currency]);

  useEffect(() => {
    const r       = rate || 0;
    const exVAT   = r / 1.1;
    const taxBase = exVAT / 1.02;
    const at      = taxBase * 0.02;
    setResult({ rate: r, exVAT, taxBase, at });
  }, [rate, lang, currency]);

  const fmtC = (v) => formatCurrency(v, currency);
  const currencyPrefix = currency === "USD" ? "$" : "";

  const faqItems = [
    { q: tr("atFaqQ1"), a: tr("atFaqA1") },
    { q: tr("atFaqQ2"), a: tr("atFaqA2") },
    { q: tr("atFaqQ3"), a: tr("atFaqA3") },
    { q: tr("atFaqQ4"), a: tr("atFaqA4") },
    { q: tr("atFaqQ5"), a: tr("atFaqA5") },
    { q: tr("atFaqQ6"), a: tr("atFaqA6") },
  ];

  return (
    <CalcShell title={tr("at")} badge="AT" color="#ef4444" lightBg="#fef2f2" darkBg="#450a0a" icon={Building2}>

      {/* ── DESCRIPTION BANNER ── */}
      <div className={`mb-5 px-6 py-4 rounded-2xl ${dark ? "bg-gray-800/60" : "bg-red-50"}`}>
        <p className={`text-sm leading-relaxed ${dark ? "text-gray-300" : "text-gray-600"}`}>
          {tr("atDescription")}
        </p>
      </div>

      {/* ── MAIN GRID ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* LEFT COLUMN */}
        <div className="space-y-5">
          <CalcCard>
            

            {/* Rate input */}
            <Label>
              {tr("atRoomRateLabel")}
              <span className={`ml-2 text-xs font-mono font-bold px-1.5 py-0.5 rounded ${
                currency === "USD"
                  ? "bg-rose-100 text-rose-600"
                  : dark ? "bg-gray-700 text-gray-300" : "bg-gray-100 text-gray-500"
              }`}>
                {currency === "USD" ? "$ USD" : "៛ KHR"}
              </span>
            </Label>
            <NumInput
              value={rate}
              onChange={setRate}
              dark={dark}
              prefix={currencyPrefix}
              placeholder={currency === "USD" ? "0.00" : "0"}
            />

            <div className={`mt-3 p-3 rounded-xl text-xs ${
              dark
                ? "bg-red-900/20 text-red-400 border border-red-800/30"
                : "bg-red-50 text-red-700 border border-red-100"
            }`}>
              {tr("atNote")}
            </div>

            <div className="mt-3 flex items-center gap-2">
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded"
                style={{ backgroundColor: "#ef444420", color: "#ef4444" }}>
                {tr("atRateLabel")}: 2%
              </span>
            </div>
          </CalcCard>

          {/* Formula */}
          <CalcCard>
            <SectionTitle>{tr("formula")}</SectionTitle>
            <FormulaBox formula={tr("formula_at")} />
          </CalcCard>
        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-5">
          {result && (
            <>
              {/* Summary boxes */}
              <CalcCard>
                <div className="grid grid-cols-2 gap-3">
                  <ResultBox label={tr("atTaxBase")} value={fmtC(result.taxBase)} />
                  <ResultBox label={tr("atPayable")} value={fmtC(result.at)} accent />
                </div>
              </CalcCard>

              {/* Animated donut */}
              <DonutChart result={result} fmtC={fmtC} tr={tr} dark={dark} />

              {/* Calculation steps */}
              <CalcCard>
                <SectionTitle>{tr("atCalcSteps")}</SectionTitle>
                <ResultRow label={tr("atRoomRateInclVAT")} value={fmtC(result.rate)} />
                <ResultRow label={tr("atExclVAT")}         value={fmtC(result.exVAT)} />
                <ResultRow label={tr("atDivTaxBase")}      value={fmtC(result.taxBase)} />
                <ResultRow label={tr("atMulPayable")}      value={fmtC(result.at)} bold />
              </CalcCard>
            </>
          )}
        </div>

        {/* About AT — full width */}
        <div className="lg:col-span-2">
          <CalcCard>
            <SectionTitle>{tr("aboutAT")}</SectionTitle>
            <div className={`mt-3 text-sm leading-relaxed space-y-2 ${dark ? "text-gray-400" : "text-gray-600"}`}>
              <div className={`border-t pt-3 space-y-2 ${dark ? "border-gray-700" : "border-gray-100"}`}>
                {[
                  tr("atAboutLine1"),
                  tr("atAboutLine2"),
                  tr("atAboutLine3"),
                  tr("atAboutLine4"),
                ].map((line, i) => (
                  <div key={i} className="flex gap-2">
                    <span className={`mt-0.5 shrink-0 ${dark ? "text-red-400" : "text-red-500"}`}>•</span>
                    <span>{line}</span>
                  </div>
                ))}
              </div>
            </div>
          </CalcCard>
        </div>
      </div>

      {/* ── FAQ SECTION ── */}
      <div className={`mt-8 rounded-2xl border ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 pt-6 pb-2">
          <h2 className={`text-xl font-bold ${dark ? "text-white" : "text-gray-900"}`}>
            {tr("atFaqTitle")}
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