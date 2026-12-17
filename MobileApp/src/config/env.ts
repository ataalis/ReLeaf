import Constants from "expo-constants";

const API_PORT = 5000;

// Geliştirmede Expo Go, Metro'ya bilgisayarın ağ IP'siyle bağlanır (hostUri: "192.168.x.x:8081").
// API aynı bilgisayarda çalıştığı için o IP'yi kullanırız; ağ değişince .env'i güncellemek gerekmez.
// Tünel modunda hostUri bir IP değildir; o zaman EXPO_PUBLIC_API_URL kullanılır.
function getDevHostApiUrl(): string | null {
  if (!__DEV__) return null;
  const host = Constants.expoConfig?.hostUri?.split(":")[0];
  if (!host || !/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return null;
  return `http://${host}:${API_PORT}`;
}

export function getApiUrl(): string {
  const url = getDevHostApiUrl() ?? process.env.EXPO_PUBLIC_API_URL;
  if (!url) {
    throw new Error("EXPO_PUBLIC_API_URL tanımlı değil.");
  }

  return url.replace(/\/$/, "");
}
