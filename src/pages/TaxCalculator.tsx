import React, { useState, useEffect, useRef } from 'react';
import { 
  Calculator, 
  Info, 
  AlertTriangle, 
  ChevronRight, 
  Upload, 
  FileText, 
  CheckCircle2, 
  X,
  TrendingUp,
  TrendingDown,
  BarChart3,
  Download
} from 'lucide-react';
import { calculateIncomeTax } from '../lib/calculations';
import * as XLSX from 'xlsx';

interface SegmentReport {
  grossProfit: number;
  profit: number;
  loss: number;
  netProfit: number;
  turnover: number;
  stcg: number;
  ltcg: number;
  intraday: number;
  charges: number;
  trades: any[];
  fileName: string;
}

export default function TaxCalculator({ user }: { user: any }) {
  const [income, setIncome] = useState<number>(0);
  const [otherIncome, setOtherIncome] = useState<number>(0);
  const [regime, setRegime] = useState<'old' | 'new'>('new');
  const [taxResult, setTaxResult] = useState<{ tax: number } | null>(null);

  // Report States
  const [reports, setReports] = useState<{
    cash: SegmentReport | null;
    fno: SegmentReport | null;
    commodity: SegmentReport | null;
  }>({
    cash: null,
    fno: null,
    commodity: null
  });

  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeUploadSegment, setActiveUploadSegment] = useState<'cash' | 'fno' | 'commodity' | null>(null);

  useEffect(() => {
    const tradingProfit = (reports.cash?.netProfit || 0) + (reports.fno?.netProfit || 0) + (reports.commodity?.netProfit || 0);
    setIncome(tradingProfit);
  }, [reports]);

  useEffect(() => {
    const total = income + otherIncome;
    if (total !== 0 || otherIncome > 0) {
      // For tax calculation, we treat net loss as 0 income for simplicity in slab calculation
      // but in real world losses can be carried forward.
      const taxableIncome = Math.max(0, total);
      setTaxResult(calculateIncomeTax(taxableIncome, regime));
    } else {
      setTaxResult(null);
    }
  }, [income, otherIncome, regime]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeUploadSegment) return;

    setIsProcessing(true);
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        
        let allData: any[] = [];
        let summaryData: any = {};

        // Iterate through all sheets to find data
        wb.SheetNames.forEach(name => {
          const ws = wb.Sheets[name];
          const sheetData = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];
          
          // Manually scan for summary patterns in this sheet
          sheetData.forEach((row, rowIndex) => {
            if (!Array.isArray(row)) return;
            
            row.forEach((cell, colIndex) => {
              if (typeof cell !== 'string') return;
              const cellLower = cell.toLowerCase();
              
              // Keywords to look for
              const pnlKeywords = ['short term', 'stcg', 'long term', 'ltcg', 'intraday', 'speculative', 'realised p&l', 'realized p&l'];
              const otherKeywords = ['turnover', 'charges', 'brokerage', 'stt', 'gst', 'stamp duty', 'total'];
              const allKeywords = [...pnlKeywords, ...otherKeywords];
              
              if (allKeywords.some(kw => cellLower.includes(kw))) {
                // If it's a P&L keyword, make sure it doesn't contain "turnover" or "charges"
                if (pnlKeywords.some(kw => cellLower.includes(kw)) && 
                    (cellLower.includes('turnover') || cellLower.includes('charges') || cellLower.includes('tax'))) {
                  // Skip this as a P&L entry, it's likely a turnover or charges entry
                } else {
                  // Look for a number in the same row (usually to the right)
                  // or in the row below
                  let foundValue: number | null = null;
                  
                  // Check cells to the right in the same row
                  for (let i = colIndex + 1; i < row.length; i++) {
                    const val = parseFloat(String(row[i]).replace(/[^0-9.-]/g, ''));
                    if (!isNaN(val) && String(row[i]).trim() !== '') {
                      foundValue = val;
                      break;
                    }
                  }
                  
                  // If not found, check the row below in the same column
                  if (foundValue === null && sheetData[rowIndex + 1]) {
                    const val = parseFloat(String(sheetData[rowIndex + 1][colIndex]).replace(/[^0-9.-]/g, ''));
                    if (!isNaN(val)) {
                      foundValue = val;
                    }
                  }

                  if (foundValue !== null) {
                    // Store with full key to allow better filtering later
                    summaryData[cellLower] = foundValue;
                  }
                }
              }
            });
          });

          // Also collect all rows for trade-by-trade processing
          const rows = XLSX.utils.sheet_to_json(ws);
          allData = [...allData, ...rows];
        });
        
        const processed = processBrokerData(allData, activeUploadSegment, file.name, summaryData);
        setReports(prev => ({
          ...prev,
          [activeUploadSegment]: processed
        }));
      } catch (error) {
        console.error("Error processing file:", error);
        alert("Failed to process file. Please ensure it's a valid Excel report.");
      } finally {
        setIsProcessing(false);
        setActiveUploadSegment(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsBinaryString(file);
  };

  const processBrokerData = (data: any[], segment: string, fileName: string, summaryData?: any): SegmentReport => {
    let profit = 0;
    let loss = 0;
    let turnover = 0;
    let stcg = 0;
    let ltcg = 0;
    let intraday = 0;
    let charges = 0;

    // 1. Check if we found summary data directly (common in Groww/Zerodha reports)
    if (summaryData && Object.keys(summaryData).length > 0) {
      const sKeys = Object.keys(summaryData);
      
      // Improved findVal to prioritize specific matches and handle exclusions
      const findVal = (keywords: string[], exclude: string[] = []) => {
        const normalizedSKeys = sKeys.map(k => ({
          original: k,
          normalized: k.toLowerCase().trim().replace(/\s+/g, ' ')
        }));

        const pnlKeywords = ['p&l', 'realized', 'realised', 'profit', 'loss', 'net', 'amount', 'gain'];
        
        // Find all potential matches
        const allMatches = normalizedSKeys.filter(nk => 
          keywords.some(kw => nk.normalized.includes(kw.toLowerCase())) && 
          !exclude.some(ex => nk.normalized.includes(ex.toLowerCase()))
        );

        if (allMatches.length === 0) return 0;

        // Sort matches to find the best one:
        // 1. Prioritize those containing P&L keywords (realised, profit, etc.)
        // 2. Prioritize exact matches for the provided keywords
        // 3. Prioritize longer/more specific keys
        allMatches.sort((a, b) => {
          const aIsPnl = pnlKeywords.some(pkw => a.normalized.includes(pkw));
          const bIsPnl = pnlKeywords.some(pkw => b.normalized.includes(pkw));
          
          if (aIsPnl && !bIsPnl) return -1;
          if (!aIsPnl && bIsPnl) return 1;
          
          const aIsExact = keywords.some(kw => a.normalized === kw.toLowerCase().trim());
          const bIsExact = keywords.some(kw => b.normalized === kw.toLowerCase().trim());
          
          if (aIsExact && !bIsExact) return -1;
          if (!aIsExact && bIsExact) return 1;
          
          return b.normalized.length - a.normalized.length;
        });

        return summaryData[allMatches[0].original];
      };

      stcg = findVal(['short term', 'stcg', 'short_term'], ['turnover', 'charges', 'tax', 'buy', 'sell', 'value', 'quantity', 'total']);
      ltcg = findVal(['long term', 'ltcg', 'long_term'], ['turnover', 'charges', 'tax', 'buy', 'sell', 'value', 'quantity', 'total']);
      intraday = findVal(['intraday realised', 'intraday p&l', 'intraday profit', 'speculative realised', 'speculative p&l', 'intraday', 'speculative'], ['turnover', 'charges', 'tax', 'buy', 'sell', 'value', 'total', 'quantity']);
      const totalTurnover = findVal(['turnover', 'total turnover'], ['p&l', 'profit', 'loss', 'charges']);
      
      // For charges, we specifically want the "Total" or "Total Charges" 
      // and want to avoid "Exchange Transaction Charges" or "SEBI Charges"
      charges = findVal(
        ['total charges', 'total tax and charges', 'total', 'charges'], 
        ['p&l', 'profit', 'loss', 'turnover', 'exchange', 'sebi', 'stt', 'gst', 'stamp', 'ipft', 'dp', 'pledge', 'unpledge', 'short', 'long', 'intra', 'realised']
      );

      if (stcg !== 0 || ltcg !== 0 || intraday !== 0) {
        const grossPnl = stcg + ltcg + intraday;
        return {
          grossProfit: grossPnl,
          profit: (stcg > 0 ? stcg : 0) + (ltcg > 0 ? ltcg : 0) + (intraday > 0 ? intraday : 0),
          loss: (stcg < 0 ? Math.abs(stcg) : 0) + (ltcg < 0 ? Math.abs(ltcg) : 0) + (intraday < 0 ? Math.abs(intraday) : 0),
          netProfit: grossPnl - charges,
          turnover: totalTurnover || Math.abs(grossPnl),
          stcg,
          ltcg,
          intraday,
          charges,
          trades: data,
          fileName
        };
      }
    }

    // 2. Fallback to row-by-row processing
    const validData = data.filter(row => {
      const keys = Object.keys(row);
      return keys.length > 2; // Basic check for data rows
    });

    validData.forEach(row => {
      const keys = Object.keys(row);
      
      // 1. Try to find P&L column
      const pnlKey = keys.find(k => {
        const key = k.toLowerCase().replace(/[^a-z0-9]/g, '');
        return key.includes('pnl') || 
               key.includes('profitloss') || 
               key.includes('realized') ||
               key.includes('realised') ||
               key.includes('netprofit') ||
               key.includes('netloss');
      });

      // 2. Try to find Buy/Sell values if P&L is missing
      const sellKey = keys.find(k => {
        const key = k.toLowerCase().replace(/[^a-z0-9]/g, '');
        return key.includes('sellvalue') || key.includes('salesvalue') || key.includes('sellamount');
      });

      const buyKey = keys.find(k => {
        const key = k.toLowerCase().replace(/[^a-z0-9]/g, '');
        return key.includes('buyvalue') || key.includes('purchasevalue') || key.includes('buyamount');
      });

      if (validData.indexOf(row) === 0) {
        console.log(`Processing ${segment} report. Found keys:`, { pnlKey, sellKey, buyKey });
      }

      let pnl = 0;
      if (pnlKey) {
        pnl = parseFloat(String(row[pnlKey]).replace(/,/g, '')) || 0;
      } else if (sellKey && buyKey) {
        const sellVal = parseFloat(String(row[sellKey]).replace(/,/g, '')) || 0;
        const buyVal = parseFloat(String(row[buyKey]).replace(/,/g, '')) || 0;
        pnl = sellVal - buyVal;
      }
      
      if (pnl > 0) profit += pnl;
      else loss += Math.abs(pnl);

      // Turnover calculation
      if (segment === 'cash') {
        // For Cash, turnover is usually sum of sell values
        const sellVal = sellKey ? parseFloat(String(row[sellKey]).replace(/,/g, '')) || 0 : Math.abs(pnl);
        turnover += sellVal;
      } else {
        // For F&O and Commodity, turnover is sum of absolute P&L
        turnover += Math.abs(pnl);
      }
    });

    return {
      grossProfit: profit - loss,
      profit,
      loss,
      netProfit: profit - loss,
      turnover,
      stcg: segment === 'cash' ? profit - loss : 0,
      ltcg: 0,
      intraday: 0,
      charges: 0,
      trades: validData,
      fileName
    };
  };

  const removeReport = (segment: 'cash' | 'fno' | 'commodity') => {
    setReports(prev => ({
      ...prev,
      [segment]: null
    }));
  };

  const totalNetProfit = (reports.cash?.netProfit || 0) + (reports.fno?.netProfit || 0) + (reports.commodity?.netProfit || 0);
  const totalGrossProfit = (reports.cash?.grossProfit || 0) + (reports.fno?.grossProfit || 0) + (reports.commodity?.grossProfit || 0);
  const totalTurnover = (reports.cash?.turnover || 0) + (reports.fno?.turnover || 0) + (reports.commodity?.turnover || 0);
  const totalCharges = (reports.cash?.charges || 0) + (reports.fno?.charges || 0) + (reports.commodity?.charges || 0);

  // Advanced Tax Calculation based on user request
  const calculateAdvancedTax = () => {
    let tax = 0;
    
    // Tax is applicable on profit after charges
    // We need to distribute charges proportionally or subtract from specific segments
    // Usually, STCG/LTCG in reports is already net of brokerage but gross of STT/GST in some cases.
    // To be safe and follow user request: we apply tax on (Segment Profit - Segment Charges)
    
    // 1. STCG (20%)
    const cashCharges = reports.cash?.charges || 0;
    const stcgRaw = reports.cash?.stcg || 0;
    const ltcgRaw = reports.cash?.ltcg || 0;
    const intraRaw = reports.cash?.intraday || 0;
    
    // Pro-rata charges distribution for Cash segment
    const totalCashGross = Math.abs(stcgRaw) + Math.abs(ltcgRaw) + Math.abs(intraRaw);
    const stcgWeight = totalCashGross > 0 ? Math.abs(stcgRaw) / totalCashGross : 0;
    const ltcgWeight = totalCashGross > 0 ? Math.abs(ltcgRaw) / totalCashGross : 0;
    const intraWeight = totalCashGross > 0 ? Math.abs(intraRaw) / totalCashGross : 0;

    const stcgNet = Math.max(0, stcgRaw - (cashCharges * stcgWeight));
    tax += stcgNet * 0.20;

    // 2. LTCG (12.5% with 1.25L exemption)
    const ltcgNet = Math.max(0, ltcgRaw - (cashCharges * ltcgWeight));
    const taxableLtcg = Math.max(0, ltcgNet - 125000);
    tax += taxableLtcg * 0.125;

    // 3. Business Income (Intraday + F&O + Commodity + Other Income)
    // Intraday is speculative business income
    const intraNet = intraRaw - (cashCharges * intraWeight);
    const fnoNet = (reports.fno?.netProfit || 0);
    const commNet = (reports.commodity?.netProfit || 0);
    
    const businessIncome = Math.max(0, intraNet + fnoNet + commNet + otherIncome);
    
    const slabTax = calculateIncomeTax(businessIncome, regime).tax;
    tax += slabTax;

    return tax;
  };

  const estimatedTax = calculateAdvancedTax();
  const profitAfterTax = totalNetProfit - estimatedTax;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Trading Tax Calculator</h1>
        <p className="text-zinc-400">Upload your broker reports to calculate segment-wise profit, turnover, and estimated tax.</p>
      </div>

      <input 
        type="file" 
        ref={fileInputRef}
        onChange={handleFileUpload}
        className="hidden"
        accept=".xlsx, .xls, .csv"
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Uploads & Manual Inputs */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-6">
            <h3 className="font-bold flex items-center gap-2">
              <Upload className="w-5 h-5 text-emerald-500" /> Upload Reports
            </h3>
            
            <div className="space-y-3">
              {(['cash', 'fno', 'commodity'] as const).map((seg) => (
                <div key={seg} className="relative">
                  {reports[seg] ? (
                    <div className="p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-xl flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                        <div>
                          <p className="text-sm font-bold capitalize">{seg} Report</p>
                          <p className="text-[10px] text-zinc-500 truncate max-w-[150px]">{reports[seg]?.fileName}</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => removeReport(seg)}
                        className="p-1 hover:bg-zinc-800 rounded-lg text-zinc-500 hover:text-red-500 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <button 
                      onClick={() => {
                        setActiveUploadSegment(seg);
                        fileInputRef.current?.click();
                      }}
                      disabled={isProcessing}
                      className="w-full p-4 bg-zinc-950 border border-zinc-800 border-dashed rounded-xl hover:border-emerald-500/50 hover:bg-zinc-900 transition-all text-left flex items-center justify-between group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-zinc-900 rounded-lg group-hover:bg-emerald-500/10 transition-colors">
                          <FileText className="w-5 h-5 text-zinc-500 group-hover:text-emerald-500" />
                        </div>
                        <span className="text-sm font-medium text-zinc-400 group-hover:text-zinc-200 capitalize">Upload {seg} Report</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-zinc-600 group-hover:text-emerald-500" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-zinc-800 space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-400">Other Income (Salary/Business)</label>
                <input 
                  type="number" 
                  value={otherIncome || ''}
                  onChange={(e) => setOtherIncome(Number(e.target.value))}
                  placeholder="₹ 0"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-400">Tax Regime</label>
                <div className="grid grid-cols-2 gap-2">
                  <button 
                    onClick={() => setRegime('new')}
                    className={cn(
                      "p-3 rounded-xl border transition-all font-medium text-sm",
                      regime === 'new' ? "bg-emerald-500/10 border-emerald-500 text-emerald-500" : "bg-zinc-950 border-zinc-800 text-zinc-400"
                    )}
                  >
                    New Regime
                  </button>
                  <button 
                    onClick={() => setRegime('old')}
                    className={cn(
                      "p-3 rounded-xl border transition-all font-medium text-sm",
                      regime === 'old' ? "bg-emerald-500/10 border-emerald-500 text-emerald-500" : "bg-zinc-950 border-zinc-800 text-zinc-400"
                    )}
                  >
                    Old Regime
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-amber-500/5 border border-amber-500/20 p-6 rounded-2xl">
            <div className="flex items-center gap-3 mb-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              <h3 className="font-bold text-amber-500">Tax Audit Note</h3>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              If your trading turnover exceeds ₹10 Crores (or ₹2 Crores if cash transactions {'>'} 5%), a Tax Audit by a CA is mandatory. Turnover for F&O is calculated as the sum of absolute profit and loss.
            </p>
          </div>
        </div>

        {/* Right Column: Results & Analysis */}
        <div className="lg:col-span-2 space-y-6">
          {!taxResult && !reports.cash && !reports.fno && !reports.commodity ? (
            <div className="h-full bg-zinc-900/50 border border-dashed border-zinc-800 rounded-2xl flex flex-col items-center justify-center p-12 text-center space-y-4">
              <div className="p-4 bg-zinc-800 rounded-full">
                <Calculator className="w-12 h-12 text-zinc-600" />
              </div>
              <div>
                <h3 className="text-xl font-bold">Trading Tax Analysis</h3>
                <p className="text-zinc-500 max-w-xs mx-auto">Upload your segment-wise reports to see a detailed breakdown of profit, turnover, and tax liability.</p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl">
                  <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Gross P&L (Before Charges)</p>
                  <p className={cn("text-2xl font-bold", totalGrossProfit >= 0 ? "text-emerald-500" : "text-red-500")}>
                    ₹{totalGrossProfit.toLocaleString()}
                  </p>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl">
                  <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Total Charges</p>
                  <p className="text-2xl font-bold text-red-400">
                    ₹{totalCharges.toLocaleString()}
                  </p>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl">
                  <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Net P&L (After Charges)</p>
                  <p className={cn("text-2xl font-bold", totalNetProfit >= 0 ? "text-emerald-500" : "text-red-500")}>
                    ₹{totalNetProfit.toLocaleString()}
                  </p>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl">
                  <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Est. Tax</p>
                  <p className="text-2xl font-bold text-amber-500">
                    ₹{estimatedTax.toLocaleString()}
                  </p>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl">
                  <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">After Tax P&L</p>
                  <p className={cn("text-2xl font-bold", profitAfterTax >= 0 ? "text-emerald-500" : "text-red-500")}>
                    ₹{profitAfterTax.toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Segment Breakdown */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
                <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
                  <h3 className="font-bold flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-zinc-400" /> Segment-wise Breakdown
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-zinc-950 text-zinc-500 text-xs uppercase tracking-wider">
                        <th className="px-6 py-4 font-medium">Segment</th>
                        <th className="px-6 py-4 font-medium">STCG</th>
                        <th className="px-6 py-4 font-medium">LTCG</th>
                        <th className="px-6 py-4 font-medium">Intraday</th>
                        <th className="px-6 py-4 font-medium">Charges</th>
                        <th className="px-6 py-4 font-medium">Net P&L</th>
                        <th className="px-6 py-4 font-medium">Tax Treatment</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800">
                      {(['cash', 'fno', 'commodity'] as const).map((seg) => {
                        const report = reports[seg];
                        if (!report) return null;
                        return (
                          <tr key={seg} className="text-sm hover:bg-zinc-800/50 transition-colors">
                            <td className="px-6 py-4 font-bold capitalize">{seg}</td>
                            <td className="px-6 py-4 text-zinc-300">₹{report.stcg.toLocaleString()}</td>
                            <td className="px-6 py-4 text-zinc-300">₹{report.ltcg.toLocaleString()}</td>
                            <td className="px-6 py-4 text-zinc-300">₹{report.intraday.toLocaleString()}</td>
                            <td className="px-6 py-4 text-red-400">₹{report.charges.toLocaleString()}</td>
                            <td className={cn("px-6 py-4 font-bold", report.netProfit >= 0 ? "text-emerald-500" : "text-red-500")}>
                              ₹{report.netProfit.toLocaleString()}
                            </td>
                            <td className="px-6 py-4 text-zinc-500 text-xs italic">
                              {seg === 'cash' ? 'STCG (20%) / LTCG (12.5%) / Speculative (Slab)' : 'Business Income (Slab)'}
                            </td>
                          </tr>
                        );
                      })}
                      {Object.values(reports).every(r => !r) && (
                        <tr>
                          <td colSpan={6} className="px-6 py-12 text-center text-zinc-500 italic">
                            No reports uploaded yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Tax Insights */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl">
                  <h3 className="font-bold mb-4 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-emerald-500" /> Tax Liability Details
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-400">Taxable Trading Income</span>
                      <span className="font-medium">₹{Math.max(0, totalNetProfit).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-400">Other Income</span>
                      <span className="font-medium">₹{otherIncome.toLocaleString()}</span>
                    </div>
                    <div className="pt-3 border-t border-zinc-800 flex justify-between font-bold">
                      <span>Total Tax Payable</span>
                      <span className="text-emerald-500">₹{estimatedTax.toLocaleString()}</span>
                    </div>
                    <p className="text-[10px] text-zinc-500 mt-4 italic">
                      * Calculated using {regime} regime slabs for business income, 20% for STCG, and 12.5% for LTCG (above 1.25L).
                    </p>
                  </div>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl">
                  <h3 className="font-bold mb-4 flex items-center gap-2">
                    <Info className="w-5 h-5 text-zinc-400" /> Important Reminders
                  </h3>
                  <div className="space-y-4">
                    <div className="p-3 bg-zinc-950 rounded-xl border border-zinc-800">
                      <h4 className="font-bold text-xs mb-1">Loss Set-off</h4>
                      <p className="text-[10px] text-zinc-500">
                        F&O losses can be set off against any income except salary. Speculative (Intraday) losses can only be set off against speculative profits.
                      </p>
                    </div>
                    <div className="p-3 bg-zinc-950 rounded-xl border border-zinc-800">
                      <h4 className="font-bold text-xs mb-1">Filing Deadline</h4>
                      <p className="text-[10px] text-zinc-500">
                        The deadline for non-audit cases is usually July 31st. For audit cases, it's October 31st.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
