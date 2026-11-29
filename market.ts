import { Candle } from "./engine";

export type Coin = { symbol: string; price: number; change24h: number; volume24h: number };
const API = "https://sckt5-dev.suncrypto.in/api";
const num = (v: unknown): number => { const n = typeof v === "number" ? v : Number(v); return Number.isFinite(n) ? n : 0; };

function rows(payload: any): any[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.result)) return payload.result;
  if (Array.isArray(payload?.tickers)) return payload.tickers;
  return [];
}

export async function getMarketCoins(): Promise<Coin[]> {
  const response = await fetch(`${API}/tickerArr`, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`SunCrypto ticker API HTTP ${response.status}`);
  const payload = await response.json();
  return rows(payload).map((x: any) => ({
    symbol: String(x.s ?? x.symbol ?? x.market ?? "").replace(/[-_/]?(INR|USDT)$/i, "").toUpperCase(),
    price: num(x.c ?? x.price ?? x.lastPrice ?? x.marketPrice),
    change24h: num(x.P ?? x.change24h ?? x.priceChangePercent),
    volume24h: num(x.q ?? x.v ?? x.quoteVolume ?? x.volume)
  })).filter((x: Coin) => x.symbol.length > 0 && x.price > 0);
}

export async function getCandles(symbol: string, interval = "1h", limit = 200): Promise<Candle[]> {
  const query = new URLSearchParams({ symbol, interval, limit: String(limit) });
  const response = await fetch(`${API}/kline?${query.toString()}`, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`SunCrypto kline API HTTP ${response.status}`);
  const payload = await response.json();
  return rows(payload).map((x: any) => Array.isArray(x) ? ({
    time: num(x[0]), open: num(x[1]), high: num(x[2]), low: num(x[3]), close: num(x[4]), volume: num(x[5])
  }) : ({
    time: num(x.time ?? x.timestamp ?? x.t), open: num(x.open ?? x.o), high: num(x.high ?? x.h),
    low: num(x.low ?? x.l), close: num(x.close ?? x.c), volume: num(x.volume ?? x.v)
  })).filter((c: Candle) => c.open > 0 && c.high > 0 && c.low > 0 && c.close > 0);
}
