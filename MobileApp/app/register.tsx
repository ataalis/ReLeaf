import { Link, useRouter } from "expo-router";
import { useState } from "react";
import { Text } from "react-native";
import { ApiError } from "@/api/client";
import { useAuth } from "@/auth/AuthContext";
import { AppScreen, Card, Field, Notice, PrimaryButton } from "@/components/ui";
import { colors, font } from "@/theme";

export default function RegisterScreen() {
  const { register } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [surname, setSurname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit() {
    setError(null);
    setPending(true);
    try {
      await register(name, surname, email, password);
      router.replace("/login");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Kayıt tamamlanamadı.");
    } finally {
      setPending(false);
    }
  }

  return (
    <AppScreen title="Kayıt" subtitle="İsteğe bağlı">
      <Card>
        <Field value={name} onChangeText={setName} placeholder="Ad" />
        <Field value={surname} onChangeText={setSurname} placeholder="Soyad" />
        <Field value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="E-posta" />
        <Field value={password} onChangeText={setPassword} secureTextEntry placeholder="Şifre" />
        {error ? <Notice text={error} /> : null}
        <PrimaryButton title={pending ? "Kaydediliyor" : "Kayıt ol"} onPress={onSubmit} disabled={pending} />
        <Link href="/login">
          <Text style={{ color: colors.greenSoft, fontFamily: font.semibold }}>Giriş yap</Text>
        </Link>
      </Card>
    </AppScreen>
  );
}
