export interface StockSearchResult {
  symbol: string;
  shortname: string;
  longname: string;
  exchange: string;
  typeDisp: string;
}

export interface StockPrice {
  price: number;
  currency: string;
  symbol: string;
  exchange: string;
}

export const searchStocks = async (query: string): Promise<StockSearchResult[]> => {
  if (!query || query.length < 2) return [];
  try {
    const response = await fetch(`/api/stock/search?q=${encodeURIComponent(query)}`);
    const data = await response.json();
    return data.quotes || [];
  } catch (error) {
    console.error("Error searching stocks:", error);
    return [];
  }
};

export const getStockPrice = async (symbol: string): Promise<StockPrice | null> => {
  try {
    const response = await fetch(`/api/stock/price?symbol=${encodeURIComponent(symbol)}`);
    const data = await response.json();
    const result = data.chart?.result?.[0];
    if (!result) return null;

    return {
      price: result.meta.regularMarketPrice,
      currency: result.meta.currency,
      symbol: result.meta.symbol,
      exchange: result.meta.fullExchangeName
    };
  } catch (error) {
    console.error("Error fetching stock price:", error);
    return null;
  }
};
