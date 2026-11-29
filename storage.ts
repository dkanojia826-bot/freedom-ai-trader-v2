import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "freedom-paper-trades-v1";

export async function readTrades(): Promise<any[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function addTrade(trade: any): Promise<void> {
  const current = await readTrades();
  const item = { ...trade, id: String(Date.now()), createdAt: new Date().toISOString() };
  await AsyncStorage.setItem(KEY, JSON.stringify([item, ...current].slice(0, 300)));
}
