import { useState, useContext, useEffect } from "react";
import { AppContext } from "../context/AppContext";
import {
  CalcShell, CalcCard, Label, ResultBox, ResultRow,
  FormulaBox, SectionTitle, TabSwitch
} from "../components/UI";
import { Megaphone, ChevronDown, ChevronUp } from "lucide-react";

// ── Comma-formatted number input ──────────────────────────────
function NumInput({ value, onChange, placeholder = "0", dark, suffix }) {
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
      <input
        type="text"
        inputMode="numeric"
        value={display}
        onChange={handleChange}
        placeholder={placeholder}
        className={`w-full px-4 py-3 rounded-xl text-lg font-semibold transition-colors border-2 outline-none
          ${dark
            ? "bg-gray-800 text-white border-gray-700 focus:border-orange-500"
            : "bg-gray-50 text-gray-900 border-gray-200 focus:border-orange-500"
          }`}
      />
      {suffix && (
        <span className={`absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold select-none ${dark ? "text-gray-500" : "text-gray-400"}`}>
          {suffix}
        </span>
      )}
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

// ── Billboard type definitions ────────────────────────────────
// Rates in Riel per dm² per year (or per poster for posters)
const BILLBOARD_TYPES = [
  {
    key: "signboard_non_lit",
    category: "signboard",
    illuminated: false,
    rateMin: 100,
    rateMax: 150,
    rateMid: 125,
    unit: "dm2",
  },
  {
    key: "signboard_lit",
    category: "signboard",
    illuminated: true,
    rateMin: 200,
    rateMax: 250,
    rateMid: 225,
    unit: "dm2",
  },
  {
    key: "adboard_non_lit",
    category: "adboard",
    illuminated: false,
    rateMin: 500,
    rateMax: 700,
    rateMid: 600,
    unit: "dm2",
  },
  {
    key: "adboard_lit",
    category: "adboard",
    illuminated: true,
    rateMin: 700,
    rateMax: 1000,
    rateMid: 850,
    unit: "dm2",
  },
  {
    key: "vehicle",
    category: "vehicle",
    illuminated: false,
    rateMin: 1500,
    rateMax: 1500,
    rateMid: 1500,
    unit: "dm2",
  },
  {
    key: "poster_paper",
    category: "poster",
    illuminated: false,
    rateMin: 500,
    rateMax: 700,
    rateMid: 600,
    unit: "poster",
  },
  {
    key: "poster_rubber",
    category: "poster",
    illuminated: false,
    rateMin: 700,
    rateMax: 1000,
    rateMid: 850,
    unit: "poster",
  },
];

// ── Utility ──────────────────────────────────────────────────
function formatRiel(v) {
  return Math.round(v).toLocaleString("en-US") + " ៛";
}

export default function PublicityTax() {
  const { tr, fmt, dark } = useContext(AppContext);

  const [typeKey, setTypeKey]             = useState("signboard_non_lit");
  const [area, setArea]                   = useState(0);
  const [quantity, setQuantity]           = useState(1);
  const [hasForeignLang, setHasForeignLang] = useState(false);
  const [foreignCharCount, setForeignCharCount] = useState(0);
  const [foreignCharHeight, setForeignCharHeight] = useState(0); // in dm
  const [result, setResult]               = useState(null);

  const selectedType = BILLBOARD_TYPES.find(t => t.key === typeKey);
  const isPerPoster  = selectedType?.unit === "poster";

  // ── Auto-calculate ────────────────────────────────────────
  useEffect(() => {
    const qty = Math.max(1, quantity || 1);
    const rate = selectedType?.rateMid ?? 0;

    let baseTax = 0;
    if (isPerPoster) {
      baseTax = rate * qty;
    } else {
      const dm2 = area || 0;
      baseTax = rate * dm2 * qty;
    }

    // Foreign language surcharge: rate × 3 (apply to base, so surcharge = baseTax × 2)
    // Interpretation: if foreign language, entire rate is tripled → surcharge = baseTax * 2
    const foreignSurcharge = hasForeignLang ? baseTax * 2 : 0;

    const totalTax = baseTax + foreignSurcharge;

    setResult({
      baseTax,
      foreignSurcharge,
      totalTax,
      rate,
      qty,
      area: area || 0,
      isPerPoster,
      hasForeignLang,
    });
  }, [typeKey, area, quantity, hasForeignLang, foreignCharCount, foreignCharHeight, selectedType, isPerPoster]);

  const exemptionRows = [
    { category: tr("abtExemptGovCategory"),   detail: tr("abtExemptGovDetail") },
    { category: tr("abtExemptDiploCategory"), detail: tr("abtExemptDiploDetail") },
    { category: tr("abtExemptPublicCategory"),detail: tr("abtExemptPublicDetail") },
  ];

  const faqItems = [
    { q: tr("abtFaqQ1"), a: tr("abtFaqA1") },
    { q: tr("abtFaqQ2"), a: tr("abtFaqA2") },
    { q: tr("abtFaqQ3"), a: tr("abtFaqA3") },
    { q: tr("abtFaqQ4"), a: tr("abtFaqA4") },
    { q: tr("abtFaqQ5"), a: tr("abtFaqA5") },
  ];

  const donutSegments = result && result.totalTax > 0 ? (() => {
    const base = result.baseTax;
    const surcharge = result.foreignSurcharge;
    const total = result.totalTax;
    const baseP = (base / total) * 100;
    const surchP = (surcharge / total) * 100;

    let currentAngle = -90;
    const radius = 80;
    const innerR = 50;
    const cx = 100, cy = 100;

    const arc = (pct, color) => {
      if (pct <= 0) return null;
      const angle = (pct / 100) * 360;
      const start = currentAngle;
      const end   = currentAngle + angle;
      const x1 = cx + radius * Math.cos((start * Math.PI) / 180);
      const y1 = cy + radius * Math.sin((start * Math.PI) / 180);
      const x2 = cx + radius * Math.cos((end   * Math.PI) / 180);
      const y2 = cy + radius * Math.sin((end   * Math.PI) / 180);
      const x3 = cx + innerR * Math.cos((end   * Math.PI) / 180);
      const y3 = cy + innerR * Math.sin((end   * Math.PI) / 180);
      const x4 = cx + innerR * Math.cos((start * Math.PI) / 180);
      const y4 = cy + innerR * Math.sin((start * Math.PI) / 180);
      const lg = angle > 180 ? 1 : 0;
      currentAngle = end;
      return (
        <path
          d={`M ${x1} ${y1} A ${radius} ${radius} 0 ${lg} 1 ${x2} ${y2} L ${x3} ${y3} A ${innerR} ${innerR} 0 ${lg} 0 ${x4} ${y4} Z`}
          fill={color}
        />
      );
    };

    return { baseP, surchP, arc };
  })() : null;

  return (
    <CalcShell title={tr("abt")} badge="ABT" color="#f97316" lightBg="#fff7ed" darkBg="#431407" icon={Megaphone}>

      {/* Description banner */}
      <div className={`mb-5 px-6 py-4 rounded-2xl ${dark ? "bg-gray-800/60" : "bg-orange-50"}`}>
        <p className={`text-sm leading-relaxed ${dark ? "text-gray-300" : "text-gray-600"}`}>
          {tr("abtDescription")}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* ── LEFT COLUMN ── */}
        <div className="space-y-5">

          {/* Billboard type selector */}
          <CalcCard>
            <SectionTitle>{tr("abtBillboardType")}</SectionTitle>
            <div className="space-y-2">
              {BILLBOARD_TYPES.map(({ key, rateMin, rateMax, unit, illuminated }) => (
                <button
                  key={key}
                  onClick={() => setTypeKey(key)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-left transition-all
                    ${typeKey === key
                      ? dark ? "bg-orange-900/20 border-orange-700/40" : "bg-orange-50 border-orange-200"
                      : dark ? "border-gray-800 hover:border-gray-700" : "border-gray-100 hover:border-gray-200"
                    }`}
                >
                  <div>
                    <p className={`text-sm font-semibold ${dark ? "text-white" : "text-gray-800"}`}>
                      {tr(`abtType_${key}`)}
                    </p>
                    <p className={`text-xs mt-0.5 ${dark ? "text-gray-500" : "text-gray-400"}`}>
                      {tr(`abtTypeHint_${key}`)}
                    </p>
                  </div>
                  <span className="text-sm font-black ml-3 flex-shrink-0 text-orange-500">
                    {unit === "poster"
                      ? `${rateMin.toLocaleString()}–${rateMax.toLocaleString()} ៛/${tr("abtPerPoster")}`
                      : `${rateMin}–${rateMax} ៛/dm²`
                    }
                  </span>
                </button>
              ))}
            </div>
          </CalcCard>

          {/* Area / Quantity inputs */}
          <CalcCard>
            <SectionTitle>{tr("abtDimensions")}</SectionTitle>
            <div className="space-y-4">
              {!isPerPoster && (
                <div>
                  <Label>{tr("abtArea")} (dm²)</Label>
                  <NumInput
                    value={area}
                    onChange={setArea}
                    dark={dark}
                    suffix="dm²"
                    placeholder="0"
                  />
                  <p className={`mt-1 text-xs ${dark ? "text-gray-500" : "text-gray-400"}`}>
                    {tr("abtAreaHint")}
                  </p>
                </div>
              )}
              <div>
                <Label>{isPerPoster ? tr("abtPosterCount") : tr("abtQuantity")}</Label>
                <NumInput
                  value={quantity}
                  onChange={setQuantity}
                  dark={dark}
                  placeholder="1"
                />
              </div>
            </div>
          </CalcCard>

          {/* Foreign language toggle */}
          <CalcCard>
            <SectionTitle>{tr("abtForeignLang")}</SectionTitle>
            <div className={`flex items-center justify-between p-3 rounded-xl ${dark ? "bg-gray-800" : "bg-gray-50"}`}>
              <div>
                <p className={`text-sm font-semibold ${dark ? "text-white" : "text-gray-800"}`}>{tr("abtHasForeignLang")}</p>
                <p className={`text-xs mt-0.5 ${dark ? "text-gray-500" : "text-gray-400"}`}>{tr("abtForeignLangHint")}</p>
              </div>
              <button
                onClick={() => setHasForeignLang(v => !v)}
                className={`relative w-12 h-6 rounded-full transition-colors flex-shrink-0 ${
                  hasForeignLang
                    ? "bg-orange-500"
                    : dark ? "bg-gray-700" : "bg-gray-300"
                }`}
              >
                <span className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${hasForeignLang ? "translate-x-7" : "translate-x-1"}`} />
              </button>
            </div>
            {hasForeignLang && (
              <div className={`mt-3 p-3 rounded-xl text-xs ${dark ? "bg-orange-900/20 text-orange-400 border border-orange-800/30" : "bg-orange-50 text-orange-700 border border-orange-100"}`}>
                <strong>{tr("abtForeignSurchargeNote")}:</strong> {tr("abtForeignSurchargeDetail")}
              </div>
            )}
          </CalcCard>

          {/* Formula */}
          <CalcCard>
            <SectionTitle>{tr("formula")}</SectionTitle>
            <FormulaBox formula={isPerPoster ? tr("abtFormulaPosters") : tr("abtFormulaArea")} />
          </CalcCard>
        </div>

        {/* ── RIGHT COLUMN ── */}
        <div className="space-y-5">

          {/* Result boxes */}
          <div className="grid grid-cols-2 gap-3">
            <CalcCard>
              <ResultBox label={tr("abtBaseTax")}   value={fmt(result?.baseTax ?? 0)} />
            </CalcCard>
            <CalcCard>
              <ResultBox label={tr("abtTotalTax")}  value={fmt(result?.totalTax ?? 0)} accent />
            </CalcCard>
          </div>

          {/* Donut chart */}
          <CalcCard>
            <SectionTitle>{tr("abtTaxBreakdownChart")}</SectionTitle>
            <div className="flex items-center justify-center py-6">
              <svg viewBox="0 0 200 200" className="w-48 h-48">
                {result && result.totalTax > 0 && donutSegments ? (() => {
                  const { baseP, surchP, arc } = donutSegments;
                  return (
                    <>
                      {arc(baseP, "#f97316")}
                      {surchP > 0 && arc(surchP, "#dc2626")}
                    </>
                  );
                })() : (
                  <circle cx="100" cy="100" r="80" fill={dark ? "#374151" : "#e5e7eb"} />
                )}
                <circle cx="100" cy="100" r="50" fill={dark ? "#111827" : "#fff"} />
                <text x="100" y="96" textAnchor="middle" fontSize="10" fill={dark ? "#9ca3af" : "#6b7280"}>
                  {tr("abtTotalTax")}
                </text>
                <text x="100" y="112" textAnchor="middle" fontSize="9" fontWeight="bold" fill={dark ? "#f97316" : "#f97316"}>
                  {result && result.totalTax > 0 ? Math.round(result.totalTax).toLocaleString() + " ៛" : "—"}
                </text>
              </svg>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded bg-orange-500"></div>
                  <span>{tr("abtBaseTax")}</span>
                </div>
                <span className="font-semibold">{fmt(result?.baseTax ?? 0)}</span>
              </div>
              {hasForeignLang && (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded bg-red-600"></div>
                    <span>{tr("abtForeignSurcharge")}</span>
                  </div>
                  <span className="font-semibold">{fmt(result?.foreignSurcharge ?? 0)}</span>
                </div>
              )}
            </div>
          </CalcCard>

          {/* Breakdown table */}
          <CalcCard>
            <SectionTitle>{tr("breakdown")}</SectionTitle>
            {!isPerPoster && <ResultRow label={tr("abtArea")}            value={`${(result?.area ?? 0).toLocaleString()} dm²`} />}
            <ResultRow label={isPerPoster ? tr("abtPosterCount") : tr("abtQuantity")} value={(result?.qty ?? 1).toLocaleString()} />
            <ResultRow label={tr("abtRate")}             value={`${(result?.rate ?? 0).toLocaleString()} ៛/${isPerPoster ? tr("abtPerPoster") : "dm²"}`} />
            <ResultRow label={tr("abtBaseTax")}          value={fmt(result?.baseTax ?? 0)} />
            {hasForeignLang && (
              <ResultRow label={tr("abtForeignSurcharge")} value={`+ ${fmt(result?.foreignSurcharge ?? 0)}`} />
            )}
            <ResultRow label={tr("abtTotalTax")}         value={fmt(result?.totalTax ?? 0)} bold />
          </CalcCard>

          {/* Deadline notice */}
          <div className={`px-5 py-4 rounded-2xl border ${dark ? "bg-red-950/30 border-red-900/40 text-red-400" : "bg-red-50 border-red-100 text-red-700"}`}>
            <p className="text-xs font-bold uppercase tracking-wider mb-1">{tr("abtDeadlineLabel")}</p>
            <p className="text-sm font-semibold">{tr("abtDeadline")}</p>
            <p className={`text-xs mt-1 ${dark ? "text-red-500" : "text-red-500"}`}>{tr("abtDeadlineNote")}</p>
          </div>
        </div>
      </div>

      {/* ── FULL-WIDTH EXEMPTIONS TABLE ── */}
      <div className={`mt-6 rounded-2xl border overflow-hidden ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 py-4">
          <h2 className={`text-sm font-bold uppercase tracking-wider ${dark ? "text-gray-500" : "text-gray-400"}`}>
            {tr("abtExemptionsTitle")}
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
                className={`border-t text-sm transition-colors ${dark ? "border-gray-800 hover:bg-gray-800/50" : "border-gray-100 hover:bg-gray-50"}`}
              >
                <td className={`px-6 py-4 font-semibold ${dark ? "text-gray-300" : "text-gray-700"}`}>{row.category}</td>
                <td className={`px-6 py-4 ${dark ? "text-gray-400" : "text-gray-500"}`}>{row.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className={`px-6 py-3 border-t text-xs ${dark ? "border-gray-800 text-gray-600" : "border-gray-100 text-gray-400"}`}>
          {tr("abtExemptNote")}
        </div>
      </div>

      {/* ── FULL-WIDTH ABOUT SECTION ── */}
      <div className={`mt-6 rounded-2xl border overflow-hidden ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 py-4">
          <h2 className={`text-sm font-bold uppercase tracking-wider ${dark ? "text-gray-500" : "text-gray-400"}`}>
            {tr("abtAboutTitle")}
          </h2>
        </div>
        <div className={`px-6 pb-5 grid grid-cols-1 gap-x-10 gap-y-2 border-t text-sm leading-relaxed ${dark ? "border-gray-800 text-gray-400" : "border-gray-100 text-gray-600"}`}>
          {[tr("abtAbout1"), tr("abtAbout2"), tr("abtAbout3"), tr("abtAbout4")].map((line, i) => (
            <div key={i} className="flex gap-2 pt-3">
              <span className={`mt-0.5 shrink-0 ${dark ? "text-orange-400" : "text-orange-500"}`}>•</span>
              <span>{line}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── FULL-WIDTH FAQ ── */}
      <div className={`mt-8 rounded-2xl border ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 pt-6 pb-2">
          <h2 className={`text-xl font-bold ${dark ? "text-white" : "text-gray-900"}`}>
            {tr("abtFaqTitle")}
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