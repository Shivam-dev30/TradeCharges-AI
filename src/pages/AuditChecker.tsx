import React, { useState } from 'react';
import { ShieldCheck, AlertCircle, CheckCircle2, Info } from 'lucide-react';

export default function AuditChecker() {
  const [turnover, setTurnover] = useState<number>(0);
  const [profit, setProfit] = useState<number>(0);
  const [digitalTransactions, setDigitalTransactions] = useState(true);

  const checkAudit = () => {
    if (turnover === 0) return null;

    // Simplified Audit Rules for FY 24-25
    // 1. If turnover > 10 Cr (and 95% transactions are digital), audit is required.
    // 2. If turnover > 2 Cr (and not opting for presumptive taxation), audit may be required.
    // 3. If declaring profit < 6% of turnover and income > basic exemption, audit is required.
    
    let required = false;
    let reason = "";

    if (turnover > 100000000) {
      required = true;
      reason = "Your turnover exceeds ₹10 Crores.";
    } else if (profit < 0 && turnover > 2000000) {
      required = true;
      reason = "You have a loss and turnover exceeds ₹2 Crores.";
    } else if (profit < (turnover * 0.06) && turnover > 2000000) {
      required = true;
      reason = "Your declared profit is less than 6% of turnover and turnover exceeds ₹2 Crores.";
    } else {
      required = false;
      reason = "Based on these inputs, a tax audit is likely not required under Section 44AB.";
    }

    return { required, reason };
  };

  const result = checkAudit();

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Tax Audit Eligibility Checker</h1>
        <p className="text-zinc-400">Find out if you need a mandatory tax audit for your trading activities.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-2xl space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-400">Annual Trading Turnover (₹)</label>
              <input 
                type="number" 
                value={turnover || ''}
                onChange={(e) => setTurnover(Number(e.target.value))}
                placeholder="₹ 0"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 focus:ring-2 focus:ring-emerald-500 outline-none"
              />
              <p className="text-[10px] text-zinc-500 italic">Turnover = Sum of absolute profit and loss for F&O.</p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-400">Net Profit/Loss (₹)</label>
              <input 
                type="number" 
                value={profit || ''}
                onChange={(e) => setProfit(Number(e.target.value))}
                placeholder="₹ 0"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <div className="flex items-center justify-between p-4 bg-zinc-950 rounded-xl border border-zinc-800">
              <div className="space-y-1">
                <p className="text-sm font-medium">Digital Transactions</p>
                <p className="text-xs text-zinc-500">Are 95% of your transactions via digital modes?</p>
              </div>
              <button 
                onClick={() => setDigitalTransactions(!digitalTransactions)}
                className={cn(
                  "w-12 h-6 rounded-full transition-colors relative",
                  digitalTransactions ? "bg-emerald-500" : "bg-zinc-700"
                )}
              >
                <div className={cn(
                  "absolute top-1 w-4 h-4 bg-white rounded-full transition-all",
                  digitalTransactions ? "left-7" : "left-1"
                )}></div>
              </button>
            </div>
          </div>

          <div className="p-4 bg-blue-500/5 border border-blue-500/20 rounded-xl flex gap-3">
            <Info className="w-5 h-5 text-blue-500 shrink-0" />
            <p className="text-xs text-zinc-400 leading-relaxed">
              Tax audit rules are complex. This tool uses simplified logic for retail traders. Always verify with a professional.
            </p>
          </div>
        </div>

        <div className="flex flex-col">
          {!result ? (
            <div className="flex-1 bg-zinc-900/50 border border-dashed border-zinc-800 rounded-2xl flex flex-col items-center justify-center p-12 text-center space-y-4">
              <ShieldCheck className="w-16 h-16 text-zinc-800" />
              <p className="text-zinc-500">Enter your turnover and profit to check eligibility.</p>
            </div>
          ) : (
            <div className={cn(
              "flex-1 p-8 rounded-2xl border flex flex-col items-center justify-center text-center space-y-6",
              result.required ? "bg-red-500/5 border-red-500/20" : "bg-emerald-500/5 border-emerald-500/20"
            )}>
              <div className={cn(
                "w-20 h-20 rounded-full flex items-center justify-center",
                result.required ? "bg-red-500/20" : "bg-emerald-500/20"
              )}>
                {result.required ? <AlertCircle className="w-10 h-10 text-red-500" /> : <CheckCircle2 className="w-10 h-10 text-emerald-500" />}
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-bold">
                  {result.required ? "Audit May Be Required" : "Audit Likely Not Required"}
                </h3>
                <p className="text-zinc-400 max-w-sm">
                  {result.reason}
                </p>
              </div>
              <div className="pt-6 border-t border-zinc-800 w-full text-left">
                <h4 className="text-sm font-bold mb-3">Why this matters?</h4>
                <p className="text-xs text-zinc-500 leading-relaxed">
                  Under Section 44AB of the Income Tax Act, certain traders must get their accounts audited by a Chartered Accountant. Failure to do so can result in penalties of up to ₹1.5 Lakhs.
                </p>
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
