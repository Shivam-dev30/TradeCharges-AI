export type Segment = 'delivery' | 'intraday' | 'fno_futures' | 'fno_options' | 'commodity_futures' | 'commodity_options';

export interface TradeCharges {
  brokerage: number;
  stt: number;
  exchangeCharges: number;
  sebiCharges: number;
  gst: number;
  stampDuty: number;
  dpCharges: number;
  ipft: number;
  totalCharges: number;
  grossProfit: number;
  netProfit: number;
  breakEven: number;
}

export const calculateCharges = (
  segment: Segment,
  buyPrice: number,
  sellPrice: number,
  quantity: number
): TradeCharges => {
  const turnover = (buyPrice + sellPrice) * quantity;
  const buyValue = buyPrice * quantity;
  const sellValue = sellPrice * quantity;
  const grossProfit = sellValue - buyValue;

  let brokerage = 0;
  let stt = 0;
  let exchangeCharges = 0;
  let sebiCharges = 0;
  let stampDuty = 0;
  let dpCharges = 0;
  let ipft = 0;

  // Updated rates based on Groww/Modern Discount Broker guidelines
  switch (segment) {
    case 'delivery':
      // Equity Trading: min(20, 0.1%) per order, min Rs. 5
      const buyBrokerageDel = Math.max(5, Math.min(20, buyValue * 0.001));
      const sellBrokerageDel = Math.max(5, Math.min(20, sellValue * 0.001));
      brokerage = buyBrokerageDel + sellBrokerageDel;
      // Regulatory Cap: max 2.5% for delivery
      brokerage = Math.min(brokerage, turnover * 0.025);
      
      stt = turnover * 0.001; // 0.1% on both buy & sell
      exchangeCharges = turnover * 0.0000297; // 0.00297%
      stampDuty = buyValue * 0.00015; // 0.015% on BUY
      sebiCharges = turnover * 0.000001; // 0.0001%
      ipft = turnover * 0.000001; // 0.0001%
      dpCharges = 13.5 + 3.5; // Groww (13.5) + Depository (3.5) = 17 per sell
      break;
    case 'intraday':
      // Equity Trading: min(20, 0.1%) per order, min Rs. 5
      const buyBrokerageInt = Math.max(5, Math.min(20, buyValue * 0.001));
      const sellBrokerageInt = Math.max(5, Math.min(20, sellValue * 0.001));
      brokerage = buyBrokerageInt + sellBrokerageInt;
      
      stt = sellValue * 0.00025; // 0.025% on sell side
      exchangeCharges = turnover * 0.0000297; // 0.00297%
      stampDuty = buyValue * 0.00003; // 0.003% on BUY
      sebiCharges = turnover * 0.000001; // 0.0001%
      ipft = turnover * 0.000001; // 0.0001%
      dpCharges = 0;
      break;
    case 'fno_futures':
      brokerage = 40; // Flat Rs. 20 per order (buy + sell)
      stt = sellValue * 0.0002; // 0.02% on sell side
      exchangeCharges = turnover * 0.0000173; // 0.00173%
      stampDuty = buyValue * 0.00002; // 0.002% on BUY
      sebiCharges = turnover * 0.000001; // 0.0001%
      ipft = turnover * 0.000001; // 0.0001%
      break;
    case 'fno_options':
      brokerage = 40; // Flat Rs. 20 per order (buy + sell)
      stt = sellValue * 0.001; // 0.1% on sell side (on premium)
      exchangeCharges = turnover * 0.0003503; // 0.03503% (on premium)
      stampDuty = buyValue * 0.00003; // 0.003% on BUY
      sebiCharges = turnover * 0.000001; // 0.0001%
      ipft = turnover * 0.000005; // 0.0005%
      break;
    case 'commodity_futures':
      brokerage = 40; // Flat Rs. 20 per order
      stt = sellValue * 0.0001; // 0.01% on sell side
      exchangeCharges = turnover * 0.000021; // 0.0021%
      stampDuty = buyValue * 0.00002; // 0.002% on BUY
      sebiCharges = turnover * 0.000001; // 0.0001%
      ipft = 0;
      break;
    case 'commodity_options':
      brokerage = 40; // Flat Rs. 20 per order
      stt = sellValue * 0.0005; // 0.05% on sell side
      exchangeCharges = turnover * 0.000418; // 0.0418%
      stampDuty = buyValue * 0.00003; // 0.003% on BUY
      sebiCharges = turnover * 0.000001; // 0.0001%
      ipft = 0;
      break;
  }

  const gst = (brokerage + exchangeCharges + sebiCharges + ipft + dpCharges) * 0.18;
  const totalCharges = brokerage + stt + exchangeCharges + sebiCharges + gst + stampDuty + dpCharges + ipft;
  const netProfit = grossProfit - totalCharges;
  
  // Break-even calculation: Price move needed to cover total charges
  // Total Charges = (BuyPrice + SellPrice) * Qty * Rates...
  // For simplicity, we estimate it as totalCharges / quantity
  const breakEven = totalCharges / quantity;

  return {
    brokerage,
    stt,
    exchangeCharges,
    sebiCharges,
    gst,
    stampDuty,
    dpCharges,
    ipft,
    totalCharges,
    grossProfit,
    netProfit,
    breakEven
  };
};

export const calculateIncomeTax = (
  income: number,
  regime: 'old' | 'new'
): { tax: number; slabs: any[] } => {
  let tax = 0;
  const slabs = [];

  if (regime === 'new') {
    // FY 2024-25 New Regime Slabs
    if (income <= 300000) tax = 0;
    else if (income <= 600000) tax = (income - 300000) * 0.05;
    else if (income <= 900000) tax = 300000 * 0.05 + (income - 600000) * 0.10;
    else if (income <= 1200000) tax = 300000 * 0.05 + 300000 * 0.10 + (income - 900000) * 0.15;
    else if (income <= 1500000) tax = 300000 * 0.05 + 300000 * 0.10 + 300000 * 0.15 + (income - 1200000) * 0.20;
    else tax = 300000 * 0.05 + 300000 * 0.10 + 300000 * 0.15 + 300000 * 0.20 + (income - 1500000) * 0.30;
    
    // Standard deduction of 75k for new regime if salary income (simplified here)
    // Rebate u/s 87A: No tax up to 7L income in new regime
    if (income <= 700000) tax = 0;
  } else {
    // Old Regime (Simplified)
    if (income <= 250000) tax = 0;
    else if (income <= 500000) tax = (income - 250000) * 0.05;
    else if (income <= 1000000) tax = 250000 * 0.05 + (income - 500000) * 0.20;
    else tax = 250000 * 0.05 + 500000 * 0.20 + (income - 1000000) * 0.30;
    
    if (income <= 500000) tax = 0; // Rebate
  }

  return { tax, slabs };
};
