import React from 'react';
import { BookOpen, HelpCircle, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function TaxGuide() {
  const sections = [
    {
      title: "Intraday Trading Taxation",
      description: "Profits from intraday trading are considered 'Speculative Business Income'.",
      points: [
        "Taxed at your normal income tax slab rates.",
        "Losses can only be set off against other speculative profits.",
        "Losses can be carried forward for 4 years."
      ],
      color: "border-blue-500/20 bg-blue-500/5",
      iconColor: "text-blue-500"
    },
    {
      title: "F&O Trading Taxation",
      description: "Futures and Options trading is treated as 'Non-Speculative Business Income'.",
      points: [
        "Taxed at your normal income tax slab rates.",
        "Losses can be set off against any other income except salary.",
        "Losses can be carried forward for 8 years."
      ],
      color: "border-emerald-500/20 bg-emerald-500/5",
      iconColor: "text-emerald-500"
    },
    {
      title: "Equity Delivery (STCG)",
      description: "Short Term Capital Gains apply if you sell stocks held for less than 12 months.",
      points: [
        "Taxed at a flat rate of 20% (as per latest budget).",
        "Losses can be set off against STCG or LTCG.",
        "Losses can be carried forward for 8 years."
      ],
      color: "border-amber-500/20 bg-amber-500/5",
      iconColor: "text-amber-500"
    },
    {
      title: "Equity Delivery (LTCG)",
      description: "Long Term Capital Gains apply if you sell stocks held for more than 12 months.",
      points: [
        "Taxed at 12.5% for gains above ₹1.25 Lakhs per year.",
        "Gains up to ₹1.25 Lakhs are tax-free.",
        "Losses can only be set off against LTCG."
      ],
      color: "border-purple-500/20 bg-purple-500/5",
      iconColor: "text-purple-500"
    }
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Income Tax Guide for Traders</h1>
        <p className="text-zinc-400">Simple explanations of Indian taxation rules for stock market participants.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {sections.map((section, i) => (
          <div key={i} className={cn("p-8 rounded-2xl border flex flex-col h-full", section.color)}>
            <div className="flex items-center gap-3 mb-4">
              <BookOpen className={cn("w-6 h-6", section.iconColor)} />
              <h3 className="text-xl font-bold">{section.title}</h3>
            </div>
            <p className="text-zinc-300 mb-6 text-sm leading-relaxed">{section.description}</p>
            <ul className="space-y-3 mt-auto">
              {section.points.map((point, j) => (
                <li key={j} className="flex items-start gap-3 text-xs text-zinc-400">
                  <CheckCircle2 className={cn("w-4 h-4 shrink-0 mt-0.5", section.iconColor)} />
                  {point}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-2xl space-y-6">
        <div className="flex items-center gap-3">
          <HelpCircle className="w-6 h-6 text-emerald-500" />
          <h3 className="text-xl font-bold">Loss Adjustment (Set-off) Rules</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 bg-zinc-950 rounded-xl border border-zinc-800">
            <h4 className="font-bold text-sm mb-2">Salary Income</h4>
            <p className="text-xs text-zinc-500">Business losses (F&O/Intraday) CANNOT be adjusted against salary income.</p>
          </div>
          <div className="p-4 bg-zinc-950 rounded-xl border border-zinc-800">
            <h4 className="font-bold text-sm mb-2">Other Income</h4>
            <p className="text-xs text-zinc-500">F&O losses can be adjusted against rental income, interest, or other business profits.</p>
          </div>
          <div className="p-4 bg-zinc-950 rounded-xl border border-zinc-800">
            <h4 className="font-bold text-sm mb-2">Carry Forward</h4>
            <p className="text-xs text-zinc-500">You must file your ITR before the due date to carry forward losses to future years.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
