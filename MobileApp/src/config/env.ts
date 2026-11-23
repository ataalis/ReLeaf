export function getApiUrl(): string {
  const url = process.env.EXPO_PUBLIC_API_URL;
  if (!url) {
    throw new Error("EXPO_PUBLIC_API_URL tanımlı değil.");
  }

  return url.replace(/\/$/, "");
}
