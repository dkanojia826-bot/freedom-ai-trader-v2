export type Candle = { open: number; high: number; low: number; close: number; volume?: number };
export type Signal = {
  side: "BUY" | "SELL" | "WAIT";
  score: number;
  entry: number;
  stopLoss: number;
  targets: [number, number, number];
  rsi: number;
  ema7: number;
  ema30: number;
  ema200: number;
  reason: string;
};

function ema(values: number[], period: number): number {
  if (!values.length) return 0;
  const k = 2 / (period + 1);
  let result = values[0];
  for (let i = 1; i < values.length; i++) result = values[i] * k + result * (1 - k);
  return result;
}

function rsi(values: number[], period = 14): number {
  if (values.length < period + 1) return 50;
  let gains = 0, losses = 0;
  for (let i = values.length - period; i < values.length; i++) {
    const change = values[i] - values[i - 1];
    if (change >= 0) gains += change; else losses -= change;
  }
  if (losses === 0) return 100;
  const rs = gains / losses;
  return 100 - 100 / (1 + rs);
}

export function analyzeCandles(candles: Candle[]): Signal | null {
  if (!candles || candles.length < 30) return null;
  const closes = candles.map(c => Number(c.close)).filter(Number.isFinite);
  if (closes.length < 30) return null;

  const price = closes[closes.length - 1];
  const e7 = ema(closes.slice(-Math.min(7, closes.length)), 7);
  const e30 = ema(closes.slice(-Math.min(30, closes.length)), 30);
  const e200 = ema(closes, 200);
  const strength = rsi(closes);
  const recent = candles.slice(-14);
  const avgRange = recent.reduce((s, c) => s + Math.max(0, c.high - c.low), 0) / recent.length;
  const bullish = e7 > e30 && price > e30;
  const bearish = e7 < e30 && price < e30;
  const score = Math.max(0, Math.min(100,
    50 + (bullish ? 20 : bearish ? -20 : 0) + (strength > 50 ? 10 : -10) + (price > e200 ? 10 : -10)
  ));
  const side = score >= 65 && strength < 75 ? "BUY" : score <= 35 && strength > 25 ? "SELL" : "WAIT";
  const risk = Math.max(avgRange * 1.5, price * 0.005);
  const stopLoss = side === "SELL" ? price + risk : price - risk;
  const direction = side === "SELL" ? -1 : 1;
  return {
    side, score, entry: price, stopLoss,
    targets: [price + direction * risk, price + direction * risk * 2, price + direction * risk * 3],
    rsi: strength, ema7: e7, ema30: e30, ema200: e200,
    reason: side === "WAIT" ? "Trend confirmation abhi clear nahi hai" : "EMA trend aur RSI ke aadhar par indicative setup"
  };
}
