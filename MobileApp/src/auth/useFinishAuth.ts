import { useLocalSearchParams, useRouter } from "expo-router";

/** back=1: uygulamanın içinden gelindi, iş bitince o ekrana dönülür; çekilen fotoğraf ya da açık etkinlik kaybolmaz. */
export function useFinishAuth() {
  const router = useRouter();
  const { back } = useLocalSearchParams<{ back?: string }>();
  const returns = back === "1";

  function finish() {
    if (returns && router.canGoBack()) {
      router.back();
      return;
    }
    // Karşılama ekranı geride kalmasın
    if (router.canDismiss()) router.dismissAll();
    router.replace("/");
  }

  return { finish, returns, params: returns ? { back: "1" } : {} };
}
