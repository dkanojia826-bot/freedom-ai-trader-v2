import AsyncStorage from "@react-native-async-storage/async-storage";

export type PaperTrade = {
  id: string;
  symbol: string;
  side: "BUY" | "SELL";
  entry: number;
  stopLoss: number;
  target: number;
  createdAt: string;
  status: "OPEN" | "CLOSED";
};

const KEY = "freedom_ai_trader_paper_trades_v1";

export async function getPaperTrades(): Promise<PaperTrade[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? JSON.parse(raw) as PaperTrade[] : [];
  } catch {
    return [];
  }
}

export async function savePaperTrade(trade: PaperTrade): Promise<void> {
  const trades = await getPaperTrades();
  await AsyncStorage.setItem(KEY, JSON.stringify([trade, ...trades]));
}

export async function updatePaperTrade(id: string, changes: Partial<PaperTrade>): Promise<void> {
  const trades = await getPaperTrades();
  const updated = trades.map(t => t.id === id ? { ...t, ...changes } : t);
  await AsyncStorage.setItem(KEY, JSON.stringify(updated));
}

export async function deletePaperTrade(id: string): Promise<void> {
  const trades = await getPaperTrades();
  await AsyncStorage.setItem(KEY, JSON.stringify(trades.filter(t => t.id !== id)));
}
