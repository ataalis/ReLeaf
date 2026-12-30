import { Link, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Text } from "react-native";
import { ApiError } from "@/api/client";
import { useAuth } from "@/auth/AuthContext";
import { AppScreen, Card, Field, Notice, PrimaryButton } from "@/components/ui";
import { colors, font } from "@/theme";

export default function LoginScreen() {
  const { login } = useAuth();
  const router = useRouter();
  const { back } = useLocalSearchParams<{ back?: string }>();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit() {
    setError(null);
    setPending(true);
    try {
      await login(email, password);
      // back=1: Çekim ekranından gelindiyse oraya dönülür, çekilen fotoğraf korunur.
      if (back === "1" && router.canGoBack()) {
        router.back();
      } else {
        router.replace("/");
      }
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Giriş tamamlanamadı.");
    } finally {
      setPending(false);
    }
  }

  return (
    <AppScreen title="Giriş" subtitle="İsteğe bağlı">
      <Card>
        <Field value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="E-posta" />
        <Field value={password} onChangeText={setPassword} secureTextEntry placeholder="Şifre" />
        {error ? <Notice text={error} /> : null}
        <PrimaryButton title={pending ? "Giriş yapılıyor" : "Giriş yap"} onPress={onSubmit} disabled={pending} />
        <Link href="/register">
          <Text style={{ color: colors.greenSoft, fontFamily: font.semibold }}>Kayıt ol</Text>
        </Link>
      </Card>
    </AppScreen>
  );
}
