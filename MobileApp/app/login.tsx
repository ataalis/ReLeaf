import { useLocalSearchParams, useRouter } from "expo-router";
import { ComponentRef, useRef, useState } from "react";
import { TextInput } from "react-native";
import { ApiError } from "@/api/client";
import { useAuth } from "@/auth/AuthContext";
import { useFinishAuth } from "@/auth/useFinishAuth";
import { AuthScreen, TextAction } from "@/components/AuthScreen";
import { Field, Notice, PrimaryButton } from "@/components/ui";

export default function LoginScreen() {
  const { login } = useAuth();
  const router = useRouter();
  const { finish, params } = useFinishAuth();
  // registered: hesap açıldı ama otomatik giriş yapılamadı
  const { registered } = useLocalSearchParams<{ registered?: string }>();
  const [email, setEmail] = useState(registered ?? "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  async function onSubmit() {
    if (!email.trim() || !password) {
      setError("E-postanı ve şifreni yaz.");
      return;
    }
    setError(null);
    setPending(true);
    try {
      await login(email, password);
      finish();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Giriş tamamlanamadı.");
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthScreen title="Tekrar hoş geldin" subtitle="Kaldığın yerden devam et">
      {registered ? <Notice text="Hesabın oluşturuldu. Şifrenle giriş yapabilirsin." tone="success" /> : null}
      <Field
        label="E-posta"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        keyboardType="email-address"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <Field
        ref={passwordRef}
        label="Şifre"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        returnKeyType="go"
        onSubmitEditing={onSubmit}
      />
      {error ? <Notice text={error} tone="error" /> : null}
      <PrimaryButton title={pending ? "Giriş yapılıyor" : "Giriş yap"} onPress={onSubmit} disabled={pending} />
      <TextAction
        title="Şifremi unuttum"
        onPress={() => router.push({ pathname: "/forgot-password", params: { email: email.trim() } })}
      />
      <TextAction lead="Hesabın yok mu?" title="Kayıt ol" onPress={() => router.replace({ pathname: "/register", params })} />
    </AuthScreen>
  );
}
