import { Candle } from "./engine";

const API_BASE = "https://sckt5-dev.suncrypto.in/api";

export type MarketTicker = {
  symbol: string;
  price: number;
  changePercent: number;
  high?: number;
  low?: number;
  volume?: number;
};

async function getJson(path: string): Promise<any> {
  const response = await fetch(`${API_BASE}${path}`);
  if (!response.ok) throw new Error(`SunCrypto API error: ${response.status}`);
  return response.json();
}

function rowsFrom(data: any): any[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.result)) return data.result;
  if (Array.isArray(data?.tickers)) return data.tickers;
  return [];
}

export function normalizeTickers(payload: any): MarketTicker[] {
  return rowsFrom(payload).map((x: any) => ({
    symbol: String(x.symbol ?? x.s ?? x.contractName ?? ""),
    price: Number(x.lastPrice ?? x.marketPrice ?? x.c ?? x.last ?? 0),
    changePercent: Number(x.priceChangePercent ?? x.P ?? x.changePercent ?? 0),
    high: Number(x.highPrice ?? x.h ?? 0) || undefined,
    low: Number(x.lowPrice ?? x.l ?? 0) || undefined,
    volume: Number(x.volume ?? x.v ?? x.baseAssetVolume ?? 0) || undefined
  })).filter(x => x.symbol && Number.isFinite(x.price) && x.price > 0);
}

export async function fetchTickers(): Promise<MarketTicker[]> {
  const paths = ["/tickerArr", "/ticker", "/allContractDetails"];
  let lastError: unknown;
  for (const path of paths) {
    try {
      const result = normalizeTickers(await getJson(path));
      if (result.length) return result;
    } catch (error) { lastError = error; }
  }
  throw lastError instanceof Error ? lastError : new Error("SunCrypto ticker data nahi mila");
}

export async function fetchCandles(symbol: string, interval = "1h", limit = 200): Promise<Candle[]> {
  // API contract for kline parameters/response must be confirmed with SunCrypto.
  const params = new URLSearchParams({ symbol, interval, limit: String(limit) });
  const payload = await getJson(`/kline?${params.toString()}`);
  const rows = rowsFrom(payload);
  return rows.map((x: any) => ({
    open: Number(x.open ?? x.o ?? x[1]),
    high: Number(x.high ?? x.h ?? x[2]),
    low: Number(x.low ?? x.l ?? x[3]),
    close: Number(x.close ?? x.c ?? x[4]),
    volume: Number(x.volume ?? x.v ?? x[5])
  })).filter((x: Candle) => [x.open, x.high, x.low, x.close].every(Number.isFinite));
}
