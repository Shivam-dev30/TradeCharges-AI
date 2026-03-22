# TradeCharges AI - Trading Tax Calculator

A high-performance, professional-grade trading tax calculator designed for Indian stock market traders. This application processes segment-wise reports (Excel/CSV) from various brokers to provide a detailed breakdown of profits, turnover, and tax liabilities.

## 🚀 Features

- **Automated Report Processing**: Upload your broker's Excel or CSV reports for instant analysis.
- **Segment-wise Breakdown**: Detailed calculation for **STCG**, **LTCG**, and **Intraday (Speculative)** trades.
- **Accurate Tax Estimation**: Built-in logic for Indian Income Tax slabs and trading tax rules.
- **Turnover Analysis**: Automatic calculation of trading turnover for tax audit compliance checks.
- **Interactive Visualizations**: Real-time charts and summary cards for a quick overview of your trading performance.
- **Privacy First**: All processing is done locally in your browser; your sensitive financial data never leaves your machine.

## 🛠️ Tech Stack

- **Frontend**: React 18+ with TypeScript
- **Styling**: Tailwind CSS
- **Data Processing**: SheetJS (XLSX)
- **Charts**: Recharts / D3.js
- **Icons**: Lucide React

## 💻 Getting Started

Follow these instructions to set up and run the project locally on your machine using **VS Code**.

### Prerequisites

Ensure you have the following installed:
- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- [npm](https://www.npmjs.com/) (comes with Node.js)
- [Visual Studio Code](https://code.visualstudio.com/)

### Installation

1. **Clone the Repository**:
   ```bash
   git clone https://github.com/YOUR_USERNAME/TradeCharges-AI.git
   cd TradeCharges-AI
   ```

2. **Open in VS Code**:
   ```bash
   code .
   ```

3. **Install Dependencies**:
   Open the integrated terminal in VS Code (`Ctrl + ` `) and run:
   ```bash
   npm install
   ```

### Running the Application

To start the development server:

1. In the VS Code terminal, run:
   ```bash
   npm run dev
   ```
2. The application will be available at `http://localhost:3000` (or the port specified in your terminal).
3. Open the URL in your browser to start using the calculator.

## 📁 Project Structure

```text
├── src/
│   ├── components/    # Reusable UI components
│   ├── pages/         # Main application pages
│   ├── services/      # Data processing and tax logic
│   ├── App.tsx        # Main application entry point
│   └── index.css      # Global styles and Tailwind configuration
├── public/            # Static assets
└── package.json       # Project dependencies and scripts
```

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

*Built with precision for the modern Indian trader.*
