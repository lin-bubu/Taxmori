import { useContext } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AppProvider, AppContext } from "./context/AppContext";
import Navbar from "./components/Navbar";

import Home from "./pages/Home";
import TaxOnSalary from "./pages/TaxOnSalary";
import PrepaymentProfitTax from "./pages/PrepaymentProfitTax";
import PublicLightingTax from "./pages/PublicLightingTax";
import SpecificTax from "./pages/SpecificTax";
import AccommodationTax from "./pages/AccommodationTax";
import WithholdingTax from "./pages/WithholdingTax";
import ValueAddedTax from "./pages/Valueaddedtax";
import AnnualTax from "./pages/AnnualTax";
import PatentTax from "./pages/PatentTax";
import PropertyTax from "./pages/PropertyTax";
import UnusedLandTax from "./pages/UnusedLandTax";
import StampDuty from "./pages/StampDuty";
import CapitalGainsTax from "./pages/CapitalGainsTax";
import PublicityTax from "./pages/PublicityTax";

function AppContent() {
  const { dark } = useContext(AppContext);

  return (
    <div className={dark ? "dark" : ""}>
      <div className={`min-h-screen font-sans transition-colors duration-300 ${dark ? "bg-gray-950" : "bg-gray-50"}`}>
        <Navbar />
        <main>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/tos" element={<TaxOnSalary />} />
            <Route path="/ppt" element={<PrepaymentProfitTax />} />
            <Route path="/plt" element={<PublicLightingTax />} />
            <Route path="/stp" element={<SpecificTax />} />
            <Route path="/at" element={<AccommodationTax />} />
            <Route path="/wht" element={<WithholdingTax />} />
            <Route path="/vat" element={<ValueAddedTax />} />
            <Route path="/ati" element={<AnnualTax />} />
            <Route path="/patent" element={<PatentTax />} />
            <Route path="/property" element={<PropertyTax />} />
            <Route path="/unusedland" element={<UnusedLandTax />} />
            <Route path="/stamp" element={<StampDuty />} />
            <Route path="/cgt" element={<CapitalGainsTax />} />
            <Route path="/publicity" element={<PublicityTax />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter basename="/Taxmori">
        <AppContent />
      </BrowserRouter>
    </AppProvider>
  );
}