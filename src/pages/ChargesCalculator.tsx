import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { 
  Calculator, 
  Info, 
  ArrowRight, 
  ChevronDown,
  PieChart as PieChartIcon,
  Table as TableIcon,
  Search,
  Loader2,
  TrendingUp
} from 'lucide-react';
import { Segment, calculateCharges, TradeCharges } from '../lib/calculations';
import { searchStocks, getStockPrice, StockSearchResult } from '../lib/marketData';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

export default function ChargesCalculator({ user }: { user: User | null }) {
  const [segment, setSegment] = useState<Segment>('delivery');
  const [buyPrice, setBuyPrice] = useState<number>(0);
  const [sellPrice, setSellPrice] = useState<number>(0);
  const [quantity, setQuantity] = useState<number>(0);
  const [results, setResults] = useState<TradeCharges | null>(null);
  
  // Stock Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<StockSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [selectedStock, setSelectedStock] = useState<StockSearchResult | null>(null);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (searchQuery.length >= 2) {
        setIsSearching(true);
        const results = await searchStocks(searchQuery);
        // Filter for Indian exchanges (NSE, NSI, BSE)
        setSearchResults(results.filter(r => 
          r.exchange === 'NSI' || r.exchange === 'NSE' || r.exchange === 'BSE'
        ));
        setIsSearching(false);
        setShowResults(true);
      } else {
        setSearchResults([]);
        setShowResults(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSelectStock = async (stock: StockSearchResult) => {
    setSelectedStock(stock);
    setSearchQuery(stock.shortname || stock.symbol);
    setShowResults(false);
    
    const priceData = await getStockPrice(stock.symbol);
    if (priceData) {
      setBuyPrice(priceData.price);
      // Default sell price to current price + 1% for convenience
      setSellPrice(Number((priceData.price * 1.01).toFixed(2)));
    }
  };

  useEffect(() => {
    if (buyPrice > 0 && sellPrice > 0 && quantity > 0) {
      setResults(calculateCharges(segment, buyPrice, sellPrice, quantity));
    } else {
      setResults(null);
    }
  }, [segment, buyPrice, sellPrice, quantity]);

  const chartData = results ? [
    { name: 'Brokerage', value: results.brokerage },
    { name: 'STT', value: results.stt },
    { name: 'Exchange', value: results.exchangeCharges },
    { name: 'SEBI', value: results.sebiCharges },
    { name: 'GST', value: results.gst },
    { name: 'Stamp Duty', value: results.stampDuty },
    { name: 'DP Charges', value: results.dpCharges },
    { name: 'IPFT', value: results.ipft },
  ].filter(d => d.value > 0) : [];

  const COLORS = ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444', '#ec4899', '#06b6d4', '#84cc16'];

  const segmentLabels: Record<Segment, string> = {
    delivery: 'Equity Delivery',
    intraday: 'Equity Intraday',
    fno_futures: 'Equity Futures',
    fno_options: 'Equity Options',
    commodity_futures: 'Commodity Futures',
    commodity_options: 'Commodity Options'
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Trading Charges Calculator</h1>
        <p className="text-zinc-400">Calculate real profit after brokerage, STT, GST, and other fees.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Inputs */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-400">Search Stock (NSE/BSE)</label>
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">
                  {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                </div>
                <input 
                  type="text" 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setShowResults(searchResults.length > 0)}
                  placeholder="e.g. RELIANCE, TCS"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 pl-10 focus:ring-2 focus:ring-emerald-500 outline-none"
                />
                
                {showResults && searchResults.length > 0 && (
                  <div className="absolute z-50 top-full left-0 right-0 mt-2 bg-zinc-900 border border-zinc-800 rounded-xl shadow-2xl overflow-hidden max-h-60 overflow-y-auto">
                    {searchResults.map((stock) => (
                      <button
                        key={stock.symbol}
                        onClick={() => handleSelectStock(stock)}
                        className="w-full text-left p-3 hover:bg-zinc-800 border-b border-zinc-800 last:border-0 transition-colors flex justify-between items-center"
                      >
                        <div>
                          <p className="font-bold text-sm">{stock.symbol.replace('.NS', '').replace('.BO', '')}</p>
                          <p className="text-xs text-zinc-500 truncate max-w-[150px]">{stock.shortname}</p>
                        </div>
                        <span className="text-[10px] bg-zinc-800 px-1.5 py-0.5 rounded text-zinc-400 uppercase">
                          {stock.exchange === 'NSI' || stock.exchange === 'NSE' ? 'NSE' : 'BSE'}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-400">Trading Segment</label>
              <div className="relative">
                <select 
                  value={segment}
                  onChange={(e) => setSegment(e.target.value as Segment)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 appearance-none focus:ring-2 focus:ring-emerald-500 outline-none"
                >
                  {Object.entries(segmentLabels).map(([val, label]) => (
                    <option key={val} value={val}>{label}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500 pointer-events-none" />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-400 flex justify-between">
                <span>Buy Price (₹)</span>
                {selectedStock && (
                  <span className="text-[10px] text-emerald-500 flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" /> Live
                  </span>
                )}
              </label>
              <input 
                type="number" 
                value={buyPrice || ''}
                onChange={(e) => setBuyPrice(Number(e.target.value))}
                placeholder="0.00"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-400">Sell Price (₹)</label>
              <input 
                type="number" 
                value={sellPrice || ''}
                onChange={(e) => setSellPrice(Number(e.target.value))}
                placeholder="0.00"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-400">Quantity</label>
              <input 
                type="number" 
                value={quantity || ''}
                onChange={(e) => setQuantity(Number(e.target.value))}
                placeholder="0"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>
          </div>

          <div className="bg-emerald-500/5 border border-emerald-500/20 p-6 rounded-2xl">
            <div className="flex items-center gap-3 mb-2">
              <Info className="w-5 h-5 text-emerald-500" />
              <h3 className="font-bold text-emerald-500">Break-even Analysis</h3>
            </div>
            {results ? (
              <p className="text-sm text-zinc-300 leading-relaxed">
                You need a minimum gain of <span className="font-bold text-emerald-500">₹{results.breakEven.toFixed(2)}</span> per share to recover your trading charges.
              </p>
            ) : (
              <p className="text-sm text-zinc-500">Enter trade details to see break-even price.</p>
            )}
          </div>
        </div>

        {/* Results */}
        <div className="lg:col-span-2 space-y-6">
          {!results ? (
            <div className="h-full bg-zinc-900/50 border border-dashed border-zinc-800 rounded-2xl flex flex-col items-center justify-center p-12 text-center space-y-4">
              <div className="p-4 bg-zinc-800 rounded-full">
                <Calculator className="w-12 h-12 text-zinc-600" />
              </div>
              <div>
                <h3 className="text-xl font-bold">Ready to Calculate</h3>
                <p className="text-zinc-500 max-w-xs mx-auto">Enter your trade details on the left to see a detailed breakdown of charges and net profit.</p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl">
                  <p className="text-sm text-zinc-500 mb-1">Gross Profit/Loss</p>
                  <p className={cn("text-3xl font-bold", results.grossProfit >= 0 ? "text-emerald-500" : "text-red-500")}>
                    ₹{results.grossProfit.toLocaleString()}
                  </p>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl">
                  <p className="text-sm text-zinc-500 mb-1">Net Profit After Charges</p>
                  <p className={cn("text-3xl font-bold", results.netProfit >= 0 ? "text-emerald-500" : "text-red-500")}>
                    ₹{results.netProfit.toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl">
                  <div className="flex items-center gap-2 mb-6">
                    <PieChartIcon className="w-5 h-5 text-zinc-400" />
                    <h3 className="font-bold">Charges Breakdown</h3>
                  </div>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={chartData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '8px' }}
                          itemStyle={{ color: '#f4f4f5' }}
                        />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl">
                  <div className="flex items-center gap-2 mb-6">
                    <TableIcon className="w-5 h-5 text-zinc-400" />
                    <h3 className="font-bold">Detailed Table</h3>
                  </div>
                  <div className="space-y-3">
                    {[
                      { label: 'Brokerage', value: results.brokerage },
                      { label: 'STT (Securities Tax)', value: results.stt },
                      { label: 'Exchange Charges', value: results.exchangeCharges },
                      { label: 'SEBI Charges', value: results.sebiCharges },
                      { label: 'GST (18%)', value: results.gst },
                      { label: 'Stamp Duty', value: results.stampDuty },
                      { label: 'DP Charges', value: results.dpCharges },
                      { label: 'IPFT', value: results.ipft },
                    ].filter(item => item.value > 0).map((item, i) => (
                      <div key={i} className="flex justify-between text-sm">
                        <span className="text-zinc-400">{item.label}</span>
                        <span className="font-medium">₹{item.value.toFixed(2)}</span>
                      </div>
                    ))}
                    <div className="pt-3 border-t border-zinc-800 flex justify-between font-bold">
                      <span>Total Charges</span>
                      <span className="text-red-400">₹{results.totalCharges.toFixed(2)}</span>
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
