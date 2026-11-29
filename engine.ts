export type Candle = { time: number; open: number; high: number; low: number; close: number; volume: number };
export type Signal = {
  symbol: string; side: "BUY" | "SELL" | "WAIT"; price: number; entry: number;
  stop: number; t1: number; t2: number; t3: number; score: number; reason: string[];
};

export function ema(values: number[], period: number): number[] {
  if (!values.length || period < 1) return [];
  const k = 2 / (period + 1), result = [values[0]];
  for (let i = 1; i < values.length; i++) result.push(values[i] * k + result[i - 1] * (1 - k));
  return result;
}

export function rsi(values: number[], period = 14): number {
  if (values.length <= period) return 50;
  let gains = 0, losses = 0;
  for (let i = values.length - period; i < values.length; i++) {
    const d = values[i] - values[i - 1];
    if (d > 0) gains += d; else losses -= d;
  }
  if (losses === 0) return gains === 0 ? 50 : 100;
  return 100 - 100 / (1 + gains / losses);
}

export function atr(candles: Candle[], period = 14): number {
  if (candles.length < 2) return 0;
  const ranges: number[] = [];
  for (let i = 1; i < candles.length; i++) {
    const c = candles[i], p = candles[i - 1];
    ranges.push(Math.max(c.high - c.low, Math.abs(c.high - p.close), Math.abs(c.low - p.close)));
  }
  const selected = ranges.slice(-period);
  return selected.length ? selected.reduce((a, b) => a + b, 0) / selected.length : 0;
}

export function analyze(symbol: string, candles: Candle[]): Signal {
  const valid = candles.filter(c => [c.open, c.high, c.low, c.close].every(Number.isFinite));
  const closes = valid.map(c => c.close);
  const price = closes.length ? closes[closes.length - 1] : 0;
  const reason: string[] = [];
  if (valid.length < 30 || price <= 0) {
    return { symbol, side: "WAIT", price, entry: price, stop: price, t1: price, t2: price, t3: price, score: 0, reason: ["30 valid candles ka data nahi hai"] };
  }
  const e7 = ema(closes, 7).slice(-1)[0], e30 = ema(closes, 30).slice(-1)[0];
  const e200 = ema(closes, 200).slice(-1)[0], strength = rsi(closes);
  let score = 0;
  if (e7 > e30) { score++; reason.push("EMA 7 > EMA 30"); } else { score--; reason.push("EMA 7 < EMA 30"); }
  if (price > e200) { score++; reason.push("Price > EMA 200"); } else { score--; reason.push("Price < EMA 200"); }
  if (strength >= 50 && strength <= 68) { score++; reason.push("RSI momentum positive"); }
  else if (strength < 40 || strength > 75) { score--; reason.push("RSI weak ya overbought"); }
  const side: Signal["side"] = score >= 2 ? "BUY" : score <= -2 ? "SELL" : "WAIT";
  const risk = Math.max(atr(valid) * 1.5, price * 0.005), direction = side === "SELL" ? -1 : 1;
  if (side === "WAIT") reason.push("Confirmation clear nahi hai");
  return { symbol, side, price, entry: price, stop: side === "SELL" ? price + risk : price - risk,
    t1: price + direction * risk, t2: price + direction * risk * 2, t3: price + direction * risk * 3, score, reason };
}
