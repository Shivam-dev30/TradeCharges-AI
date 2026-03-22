import React from 'react';
import { 
  TrendingUp, 
  Calculator, 
  ShieldCheck, 
  MessageSquare, 
  ArrowUpRight,
  ArrowRight
} from 'lucide-react';
import { User } from 'firebase/auth';

interface DashboardProps {
  user: User | null;
  onNavigate: (tab: string) => void;
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}

export default function Dashboard({ user, onNavigate }: DashboardProps) {
  const stats = [
    { label: 'Calculations Today', value: '12', icon: Calculator, color: 'text-blue-500' },
    { label: 'Estimated Savings', value: '₹4,200', icon: TrendingUp, color: 'text-emerald-500' },
    { label: 'Audit Status', value: 'Not Required', icon: ShieldCheck, color: 'text-purple-500' },
  ];

  const features = [
    {
      id: 'charges',
      title: 'Charges Calculator',
      description: 'Calculate brokerage, STT, GST, and other charges for all segments.',
      icon: Calculator,
      bg: 'bg-blue-500/10',
      border: 'border-blue-500/20',
      text: 'text-blue-500'
    },
    {
      id: 'tax-calc',
      title: 'Tax Calculator',
      description: 'Estimate your income tax liability based on trading profits and other income.',
      icon: TrendingUp,
      bg: 'bg-emerald-500/10',
      border: 'border-emerald-500/20',
      text: 'text-emerald-500'
    },
    {
      id: 'chat',
      title: 'AI Assistant',
      description: 'Ask questions about Indian trading taxes and charges in simple language.',
      icon: MessageSquare,
      bg: 'bg-purple-500/10',
      border: 'border-purple-500/20',
      text: 'text-purple-500'
    }
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">
          Welcome back, {user?.displayName?.split(' ')[0] || 'Trader'}!
        </h1>
        <p className="text-zinc-400">Here's a summary of your trading tax and charges insights.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat, i) => (
          <div key={i} className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className={cn("p-2 rounded-lg bg-zinc-800", stat.color)}>
                <stat.icon className="w-5 h-5" />
              </div>
              <span className="text-xs font-medium text-zinc-500">Last 24h</span>
            </div>
            <p className="text-2xl font-bold">{stat.value}</p>
            <p className="text-sm text-zinc-500">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <h2 className="text-xl font-bold">Quick Tools</h2>
          <div className="grid grid-cols-1 gap-4">
            {features.map((feature) => (
              <button
                key={feature.id}
                onClick={() => onNavigate(feature.id)}
                className={cn(
                  "flex items-center gap-6 p-6 rounded-2xl border text-left transition-all hover:scale-[1.02]",
                  feature.bg, feature.border
                )}
              >
                <div className={cn("p-4 rounded-xl bg-zinc-950", feature.text)}>
                  <feature.icon className="w-8 h-8" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-lg">{feature.title}</h3>
                  <p className="text-sm text-zinc-400 mt-1">{feature.description}</p>
                </div>
                <ArrowRight className="w-6 h-6 text-zinc-500" />
              </button>
            ))}
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 flex flex-col justify-center items-center text-center space-y-6">
          <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center">
            <TrendingUp className="w-10 h-10 text-emerald-500" />
          </div>
          <div className="space-y-2">
            <h3 className="text-2xl font-bold">Know Your Real Profit</h3>
            <p className="text-zinc-400 max-w-sm">
              Don't let hidden charges eat your profits. Use our advanced calculators to see exactly where your money goes.
            </p>
          </div>
          <button 
            onClick={() => onNavigate('charges')}
            className="bg-emerald-500 text-zinc-950 px-8 py-3 rounded-xl font-bold hover:bg-emerald-400 transition-colors flex items-center gap-2"
          >
            Start Calculating <ArrowUpRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
