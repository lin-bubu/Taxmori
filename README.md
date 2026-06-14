# 🇰🇭 Cambodia Tax Calculator System (Taxmori)

A modern web-based Cambodia Tax Calculator built with React and Vite. The application helps users calculate major Cambodian taxes through an intuitive interface with bilingual support (Khmer/English), dark mode, and responsive design.

---

## 🚀 Features

* 🇰🇭 Khmer & English language support
* 🌙 Dark / Light mode
* 💱 USD / KHR currency support
* 📱 Mobile-friendly responsive design
* 🧮 Tax calculation performed directly in the frontend
* ⚡ Fast and lightweight (no backend required)
* 📚 Information and calculation tools for major Cambodian taxes

---

## 🏗️ Project Structure

```text
Taxmori/
├── public/
├── src/
│   ├── components/
│   │   └── Navbar.jsx
│   ├── context/
│   │   └── AppContext.jsx
│   ├── pages/
│   │   ├── Home.jsx
│   │   ├── TaxOnSalary.jsx
│   │   ├── PrepaymentProfitTax.jsx
│   │   ├── PublicLightingTax.jsx
│   │   ├── SpecificTax.jsx
│   │   ├── AccommodationTax.jsx
│   │   ├── WithholdingTax.jsx
│   │   ├── ValueAddedTax.jsx
│   │   ├── AnnualTax.jsx
│   │   ├── PatentTax.jsx
│   │   ├── PropertyTax.jsx
│   │   ├── UnusedLandTax.jsx
│   │   ├── StampDuty.jsx
│   │   ├── CapitalGainsTax.jsx
│   │   └── PublicityTax.jsx
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── package.json
├── vite.config.js
└── README.md
```

---

## 🚀 Installation

### Prerequisites

* Node.js 18+
* npm

### Run Locally

```bash
git clone <repository-url>
cd Taxmori

npm install
npm run dev
```

Application will be available at:

```text
http://localhost:5173
```

### Build for Production

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

---

## 🧮 Supported Tax Calculators

| Tax Type                    | Description                             |
| --------------------------- | --------------------------------------- |
| Tax on Salary (TOS)         | Salary tax calculation                  |
| Prepayment Profit Tax (PPT) | Monthly profit tax prepayment           |
| Public Lighting Tax (PLT)   | Public lighting tax                     |
| Specific Tax (STP)          | Specific tax on selected goods/services |
| Accommodation Tax (AT)      | Hotel and accommodation tax             |
| Withholding Tax (WHT)       | Withholding tax calculation             |
| Value Added Tax (VAT)       | VAT calculation                         |
| Annual Tax on Income (ATI)  | Annual income tax                       |
| Patent Tax                  | Business patent tax                     |
| Property Tax                | Tax on immovable property               |
| Unused Land Tax             | Tax on unused land                      |
| Stamp Duty                  | Stamp tax calculation                   |
| Capital Gains Tax (CGT)     | Capital gains tax                       |
| Publicity Tax               | Advertising and publicity tax           |

---

## 🛠️ Technology Stack

| Category         | Technology        |
| ---------------- | ----------------- |
| Frontend         | React 18          |
| Build Tool       | Vite              |
| Routing          | React Router DOM  |
| Styling          | Tailwind CSS      |
| State Management | React Context API |
| Language         | JavaScript (JSX)  |

---

## 📌 Application Routes

| Route       | Page                  |
| ----------- | --------------------- |
| /           | Home                  |
| /tos        | Tax on Salary         |
| /ppt        | Prepayment Profit Tax |
| /plt        | Public Lighting Tax   |
| /stp        | Specific Tax          |
| /at         | Accommodation Tax     |
| /wht        | Withholding Tax       |
| /vat        | Value Added Tax       |
| /ati        | Annual Tax            |
| /patent     | Patent Tax            |
| /property   | Property Tax          |
| /unusedland | Unused Land Tax       |
| /stamp      | Stamp Duty            |
| /cgt        | Capital Gains Tax     |
| /publicity  | Publicity Tax         |

---

## 📄 Notes

* All tax calculations are performed on the client side.
* No backend server is required.
* No database is required.
* No user account or authentication is required.
* Tax rates and rules are based on publicly available Cambodian tax information.

---

## 👨‍💻 Developed For

Students, businesses, accountants, and anyone interested in understanding Cambodian tax calculations.
