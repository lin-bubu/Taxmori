import { useState, useContext, useEffect } from "react";
import { AppContext } from "../context/AppContext";
import { CalcShell, CalcCard, Label, NumInput, Toggle, TabSwitch, CalcButton, ResultBox, ResultRow, FormulaBox, SectionTitle } from "../components/UI";
import { Calculator, ChevronDown, ChevronUp } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

const BRACKETS = [
  { min: 0,        max: 1500000,  rate: 0,    offset: 0       },
  { min: 1500001,  max: 2000000,  rate: 0.05, offset: 75000   },
  { min: 2000001,  max: 8500000,  rate: 0.10, offset: 175000  },
  { min: 8500001,  max: 12500000, rate: 0.15, offset: 600000  },
  { min: 12500001, max: Infinity, rate: 0.20, offset: 1225000 },
];

function calcProgressive(income) {
  const bracket = BRACKETS.find(b => income >= b.min && income <= b.max);
  if (!bracket) return { tax: 0, bkd: [] };
  const tax = Math.max(0, income * bracket.rate - bracket.offset);
  const bkd = tax > 0 ? [{ rate: bracket.rate, amount: income, tax }] : [];
  return { tax, bkd };
}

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

function InfoLine({ children, dark, bullet = "•" }) {
  return (
    <p className={`text-sm flex gap-2 ${dark ? "text-gray-400" : "text-gray-600"}`}>
      <span className={dark ? "text-blue-400" : "text-blue-500"}>{bullet}</span>
      <span>{children}</span>
    </p>
  );
}

function InfoSubHeader({ children, dark }) {
  return (
    <p className={`text-xs font-bold uppercase tracking-wider mt-4 mb-1 ${dark ? "text-gray-500" : "text-gray-400"}`}>
      {children}
    </p>
  );
}

function Stepper({ value, onChange, min = 0, max = Infinity, dark }) {
  return (
    <div className="flex items-center gap-3">
      <button
        onClick={() => onChange(Math.max(min, value - 1))}
        className={`w-10 h-10 rounded-lg font-bold text-lg transition-colors ${dark ? "bg-gray-800 text-white hover:bg-gray-700" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
      >−</button>
      <span className={`text-xl font-bold w-8 text-center ${dark ? "text-white" : "text-gray-900"}`}>{value}</span>
      <button
        onClick={() => onChange(Math.min(max, value + 1))}
        className={`w-10 h-10 rounded-lg font-bold text-lg transition-colors ${dark ? "bg-gray-800 text-white hover:bg-gray-700" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
      >+</button>
    </div>
  );
}

export default function TaxOnSalary() {
  const { tr, fmt, dark } = useContext(AppContext);
  const [resident, setResident] = useState(true);
  const [salary, setSalary] = useState(0);
  const [salaryDisplay, setSalaryDisplay] = useState("");
  const [spouse, setSpouse] = useState(0);
  const [kids, setKids] = useState(0);

  // ── NEW: Fringe Benefit state
  const [fringeBenefits, setFringeBenefits] = useState(0);
  const [fringeBenefitsDisplay, setFringeBenefitsDisplay] = useState("");

  const [result, setResult] = useState(null);

  useEffect(() => { calculate(); }, [salary, spouse, kids, resident, fringeBenefits]);

  const calculate = () => {
    const gross = salary;
    let salaryTax = 0, spouseRebate = 0, childRebate = 0, deductions = 0, taxable = 0, bkd = [];

    if (resident) {
      spouseRebate = spouse * 150000;
      childRebate  = kids * 150000;
      deductions   = spouseRebate + childRebate;
      taxable      = Math.max(0, gross - deductions);
      const r      = calcProgressive(taxable);
      salaryTax    = r.tax;
      bkd          = r.bkd;
    } else {
      taxable   = gross;
      salaryTax = gross * 0.20;
      bkd       = [{ rate: 0.20, amount: gross, tax: salaryTax }];
    }

    // Fringe Benefit Tax — 20% flat for both resident & non-resident
    const fringeBenefitTax = fringeBenefits * 0.20;

    const totalTax = salaryTax + fringeBenefitTax;
    // Net = gross salary + fringe benefits received, minus all taxes
    const net      = gross + fringeBenefits - salaryTax - fringeBenefitTax;
    const effRate  = gross > 0 ? (salaryTax / gross) * 100 : 0;

    setResult({
      gross, spouseRebate, childRebate, deductions, taxable,
      salaryTax, fringeBenefits, fringeBenefitTax, totalTax,
      net, effRate, bkd,
    });
  };

  const handleSalaryChange = (e) => {
    const value = e.target.value.replace(/,/g, "");
    if (value === "" || /^\d+$/.test(value)) {
      const numValue = value === "" ? 0 : parseInt(value, 10);
      setSalary(numValue);
      setSalaryDisplay(value === "" ? "" : numValue.toLocaleString());
    }
  };

  // ── NEW: fringe benefit input handler
  const handleFringeChange = (e) => {
    const value = e.target.value.replace(/,/g, "");
    if (value === "" || /^\d+$/.test(value)) {
      const numValue = value === "" ? 0 : parseInt(value, 10);
      setFringeBenefits(numValue);
      setFringeBenefitsDisplay(value === "" ? "" : numValue.toLocaleString());
    }
  };

  // Total value flowing through the chart = gross + fringeBenefits (or 1 as placeholder)
  const chartBase = result ? (result.gross + result.fringeBenefits) || 1 : 1;

  const donutData = result ? [
    {
      name: tr("netSalary"),
      value: (result.gross + result.fringeBenefits) > 0 ? result.net : 1,
      color: "#10b981",
      percentage: (result.gross + result.fringeBenefits) > 0
        ? ((result.net / chartBase) * 100).toFixed(0) : 0,
    },
    {
      name: tr("tosSalaryTax"),
      value: (result.gross + result.fringeBenefits) > 0 ? result.salaryTax : 0,
      color: "#ef4444",
      percentage: (result.gross + result.fringeBenefits) > 0
        ? ((result.salaryTax / chartBase) * 100).toFixed(0) : 0,
    },
    ...(result.fringeBenefitTax > 0 ? [{
      name: tr("tosFringeBenefitTax"),
      value: result.fringeBenefitTax,
      color: "#8b5cf6",
      percentage: ((result.fringeBenefitTax / chartBase) * 100).toFixed(0),
    }] : []),
    ...(result.deductions > 0 ? [{
      name: tr("deductions"),
      value: result.deductions,
      color: "#f59e0b",
      percentage: ((result.deductions / chartBase) * 100).toFixed(0),
    }] : []),
  ] : [];

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const data = payload[0].payload;
    return (
      <div className={`px-3 py-2 rounded-xl shadow-lg text-xs font-semibold border ${dark ? "bg-gray-800 border-gray-700 text-white" : "bg-white border-gray-100 text-gray-800"}`}>
        <p>{data.name}</p>
        <p className="font-black mt-0.5" style={{ color: data.color }}>{data.percentage}%</p>
        <p className={`text-xs mt-1 ${dark ? "text-gray-500" : "text-gray-400"}`}>{fmt(data.value === 1 ? 0 : data.value)}</p>
      </div>
    );
  };

  const bracketRows = [
    { range: "0 – 1,500,000",          rate: "0%",  formula: tr("tosBracketF1") },
    { range: "1,500,001 – 2,000,000",  rate: "5%",  formula: tr("tosBracketF2") },
    { range: "2,000,001 – 8,500,000",  rate: "10%", formula: tr("tosBracketF3") },
    { range: "8,500,001 – 12,500,000", rate: "15%", formula: tr("tosBracketF4") },
    { range: "> 12,500,000",           rate: "20%", formula: tr("tosBracketF5") },
  ];

  const faqItems = [
    { q: tr("tosFaqQ1"), a: tr("tosFaqA1") },
    { q: tr("tosFaqQ2"), a: tr("tosFaqA2") },
    { q: tr("tosFaqQ3"), a: tr("tosFaqA3") },
    { q: tr("tosFaqQ4"), a: tr("tosFaqA4") },
    { q: tr("tosFaqQ5"), a: tr("tosFaqA5") },
    // ── NEW: FAQ item for Fringe Benefit
    { q: tr("tosFaqQ6"), a: tr("tosFaqA6") },
  ];

  return (
    <CalcShell title={tr("tos")} badge="TOS" color="#3b82f6" lightBg="#eff6ff" darkBg="#1e3a5f" icon={Calculator}>

      {/* ── DESCRIPTION BANNER ── */}
      <div className={`mb-5 px-6 py-4 rounded-2xl ${dark ? "bg-gray-800/60" : "bg-blue-50"}`}>
        <p className={`text-sm leading-relaxed ${dark ? "text-gray-300" : "text-gray-600"}`}>
          {tr("tosDescription")}
        </p>
      </div>

      {/* ── MAIN GRID ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* LEFT COLUMN */}
        <div className="space-y-5">

          <CalcCard>
            <SectionTitle>{tr("tosEmployeeType")}</SectionTitle>
            <TabSwitch
              value={resident ? "resident" : "nonresident"}
              onChange={v => setResident(v === "resident")}
              options={[
                { value: "resident",    label: tr("resident") },
                { value: "nonresident", label: tr("nonResident") },
              ]}
            />
          </CalcCard>

          <CalcCard>
            <h3 className={`text-2xl font-bold mb-4 ${dark ? "text-white" : "text-gray-900"}`}>
              {tr("tosEnterSalary")}
            </h3>
            <div>
              <Label>{tr("tosMonthlySalaryKHR")}</Label>
              <input
                type="text"
                value={salaryDisplay}
                onChange={handleSalaryChange}
                placeholder="0"
                className={`w-full px-4 py-3 rounded-xl text-lg font-semibold transition-colors border-2 outline-none ${
                  dark
                    ? "bg-gray-800 text-white border-gray-700 focus:border-blue-500"
                    : "bg-gray-50 text-gray-900 border-gray-200 focus:border-blue-500"
                }`}
              />
            </div>
          </CalcCard>

          {resident && (
            <CalcCard>
              <h3 className={`text-2xl font-bold mb-4 ${dark ? "text-white" : "text-gray-900"}`}>
                {tr("tosDeductions")}
              </h3>
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`text-base font-semibold ${dark ? "text-white" : "text-gray-900"}`}>
                      {tr("tosDependentChildren")}
                    </p>
                    <p className={`text-sm ${dark ? "text-gray-500" : "text-gray-500"}`}>
                      {tr("tosChildrenHint")}
                    </p>
                  </div>
                  <Stepper value={kids} onChange={setKids} dark={dark} />
                </div>
                <div className="flex items-center justify-between">
                  <p className={`text-base font-semibold ${dark ? "text-white" : "text-gray-900"}`}>
                    {tr("tosDependentSpouse")}
                  </p>
                  <Stepper value={spouse} onChange={setSpouse} max={1} dark={dark} />
                </div>
              </div>
            </CalcCard>
          )}

          {/* ── Fringe Benefit Tax Card ── */}
          <CalcCard>
            <h3 className={`text-2xl font-bold mb-1 ${dark ? "text-white" : "text-gray-900"}`}>
              {tr("tosFringeBenefitTitle")}
            </h3>
            <p className={`text-sm mb-4 ${dark ? "text-gray-400" : "text-gray-500"}`}>
              {tr("tosFringeBenefitHint")}
            </p>
            <div>
              <Label>{tr("tosFringeBenefitValueKHR")}</Label>
              <input
                type="text"
                value={fringeBenefitsDisplay}
                onChange={handleFringeChange}
                placeholder="0"
                className={`w-full px-4 py-3 rounded-xl text-lg font-semibold transition-colors border-2 outline-none ${
                  dark
                    ? "bg-gray-800 text-white border-gray-700 focus:border-blue-500"
                    : "bg-gray-50 text-gray-900 border-gray-200 focus:border-blue-500"
                }`}
              />
            </div>
          </CalcCard>

        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-5">

          {result && (
            <>
              {/* Donut chart */}
              <CalcCard>
                <SectionTitle>{tr("tosSalaryBreakdown")}</SectionTitle>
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
                          paddingAngle={result.gross > 0 ? 2 : 0}
                          dataKey="value"
                        >
                          {donutData.map((entry, i) => (
                            <Cell key={i} fill={entry.color} strokeWidth={0} />
                          ))}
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

              {/* Unified Breakdown card */}
              <CalcCard>
                <SectionTitle>{tr("tosBreakdown")}</SectionTitle>

                {/* ── Salary section ── */}
                <ResultRow label={tr("grossSalary")}   value={fmt(result.gross)} />
                {result.spouseRebate > 0 && <ResultRow label={tr("spouseRebate")} value={`– ${fmt(result.spouseRebate)}`} />}
                {result.childRebate  > 0 && <ResultRow label={`${tr("childRebate")} ×${kids}`} value={`– ${fmt(result.childRebate)}`} />}
                {resident            && <ResultRow label={tr("deductions")}   value={fmt(result.deductions)} />}
                <ResultRow label={tr("taxableIncome")} value={fmt(result.taxable)} />
                <ResultRow label={tr("tosSalaryTax")}  value={fmt(result.salaryTax)} bold />

                {/* ── FBT section ── */}
                <ResultRow label={tr("tosFringeBenefitValue")} value={fmt(result.fringeBenefits)} />
                <ResultRow label={tr("tosFringeBenefitRate")}  value="20%" />
                <ResultRow label={tr("tosFringeBenefitTax")}   value={fmt(result.fringeBenefitTax)} bold />

                {/* ── Divider ── */}
                <div className={`my-3 border-t ${dark ? "border-gray-700" : "border-gray-200"}`} />

                {/* ── Net salary (gross + fringe − all taxes) ── */}
                <ResultRow label={tr("netSalary")} value={fmt(result.net)} bold />
              </CalcCard>


            </>
          )}

        </div>
      </div>

      {/* ── FULL-WIDTH TAX BRACKET TABLE ── */}
      <div className={`mt-6 rounded-2xl border overflow-hidden ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 py-4">
          <h2 className={`text-sm font-bold uppercase tracking-wider ${dark ? "text-gray-500" : "text-gray-400"}`}>
            {tr("tosTaxBrackets")}
          </h2>
        </div>
        <table className="w-full">
          <thead>
            <tr className={`text-xs font-bold uppercase tracking-wider border-t ${dark ? "border-gray-800 text-gray-500" : "border-gray-100 text-gray-400"}`}>
              <th className="px-6 py-3 text-left">{tr("tosBracketIncome")}</th>
              <th className="px-6 py-3 text-center">{tr("tosBracketRate")}</th>
              <th className="px-6 py-3 text-left">{tr("tosBracketFormula")}</th>
            </tr>
          </thead>
          <tbody>
            {bracketRows.map((b, i) => (
              <tr
                key={i}
                className={`border-t text-sm transition-colors ${
                  dark
                    ? "border-gray-800 hover:bg-gray-800/50"
                    : "border-gray-100 hover:bg-gray-50"
                }`}
              >
                <td className={`px-6 py-4 ${dark ? "text-gray-300" : "text-gray-700"}`}>{b.range}</td>
                <td className="px-6 py-4 text-center">
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                    b.rate === "0%"
                      ? dark ? "bg-gray-800 text-gray-400" : "bg-gray-100 text-gray-500"
                      : dark ? "bg-blue-900/40 text-blue-300" : "bg-blue-50 text-blue-700"
                  }`}>{b.rate}</span>
                </td>
                <td className={`px-6 py-4 font-mono text-sm ${dark ? "text-gray-400" : "text-gray-500"}`}>{b.formula}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className={`px-6 py-3 border-t text-xs ${dark ? "border-gray-800 text-gray-600" : "border-gray-100 text-gray-400"}`}>
          {tr("tosBracketNote")}
        </div>
      </div>

      {/* ── FULL-WIDTH FAQ SECTION ── */}
      <div className={`mt-8 rounded-2xl border ${dark ? "bg-gray-900 border-gray-800" : "bg-white border-gray-200"}`}>
        <div className="px-6 pt-6 pb-2">
          <h2 className={`text-xl font-bold ${dark ? "text-white" : "text-gray-900"}`}>
            {tr("tosFaqTitle")}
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