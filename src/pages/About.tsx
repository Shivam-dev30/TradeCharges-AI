import React from 'react';
import { TrendingUp, ShieldCheck, Github, Twitter, Mail, Globe } from 'lucide-react';

export default function About() {
  return (
    <div className="max-w-3xl mx-auto space-y-12 py-8">
      <div className="text-center space-y-4">
        <div className="w-20 h-20 bg-emerald-500 rounded-3xl flex items-center justify-center mx-auto shadow-xl shadow-emerald-500/20">
          <TrendingUp className="text-zinc-950 w-12 h-12" />
        </div>
        <h1 className="text-4xl font-bold tracking-tight">TradeCharges AI</h1>
        <p className="text-xl text-zinc-400">Empowering Indian traders with transparency and clarity.</p>
      </div>

      <div className="prose prose-invert max-w-none space-y-8">
        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-emerald-500">Our Mission</h2>
          <p className="text-zinc-300 leading-relaxed">
            Trading in the Indian stock market can be complex, especially when it comes to understanding where your money goes. Between brokerage, STT, GST, and SEBI charges, it's easy to lose track of your real net profit. 
          </p>
          <p className="text-zinc-300 leading-relaxed">
            TradeCharges AI was built to solve this problem. We provide deterministic, accurate calculators combined with an AI assistant that explains financial jargon in simple, beginner-friendly language.
          </p>
        </section>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-3">
            <h3 className="font-bold flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-500" /> Compliance First
            </h3>
            <p className="text-xs text-zinc-500 leading-relaxed">
              We strictly adhere to educational guidelines. We do not provide investment advice, stock tips, or tax evasion strategies.
            </p>
          </div>
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-3">
            <h3 className="font-bold flex items-center gap-2">
              <Globe className="w-5 h-5 text-blue-500" /> Built for India
            </h3>
            <p className="text-xs text-zinc-500 leading-relaxed">
              Our tax engines and charge calculators are specifically tailored for NSE, BSE, and MCX segments as per Indian laws.
            </p>
          </div>
        </div>

        <section className="space-y-4 pt-8 border-t border-zinc-800">
          <h2 className="text-2xl font-bold">Important Disclaimer</h2>
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl">
            <p className="text-sm text-zinc-400 leading-relaxed italic">
              "TradeCharges AI is an educational tool. All calculations are estimates based on standard rates and slabs. Financial markets involve risk. Taxation rules can change. Always consult with a certified financial advisor or chartered accountant before making investment or tax-related decisions."
            </p>
          </div>
        </section>

        <footer className="flex flex-col items-center gap-6 pt-12">
          <div className="flex gap-4">
            <button className="p-3 rounded-full bg-zinc-900 border border-zinc-800 hover:text-emerald-500 transition-colors">
              <Twitter className="w-5 h-5" />
            </button>
            <button className="p-3 rounded-full bg-zinc-900 border border-zinc-800 hover:text-emerald-500 transition-colors">
              <Github className="w-5 h-5" />
            </button>
            <button className="p-3 rounded-full bg-zinc-900 border border-zinc-800 hover:text-emerald-500 transition-colors">
              <Mail className="w-5 h-5" />
            </button>
          </div>
          <p className="text-zinc-600 text-xs">© 2026 TradeCharges AI. All rights reserved.</p>
        </footer>
      </div>
    </div>
  );
}
