import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Keyboard } from "react-native";
import { forgotPasswordRequest, resetPasswordRequest } from "@/api/auth";
import { ApiError } from "@/api/client";
import { useAuth } from "@/auth/AuthContext";
import { useFinishAuth } from "@/auth/useFinishAuth";
import { AuthScreen, TextAction } from "@/components/AuthScreen";
import { CODE_LENGTH, CodeField, Field, Notice, PrimaryButton } from "@/components/ui";

const MIN_PASSWORD = 8;

// Önce e-posta yazılır ve kod gider, sonra aynı ekranda kod ve yeni şifre girilir.
export default function ForgotPasswordScreen() {
  const { login } = useAuth();
  const router = useRouter();
  const { finish, params } = useFinishAuth();
  const initial = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(initial.email ?? "");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const backToLogin = (extra = {}) => router.replace({ pathname: "/login", params: { ...params, ...extra } });

  async function sendCode() {
    const address = email.trim();
    if (!address) {
      setError("E-posta adresini yaz.");
      return;
    }
    setError(null);
    setPending(true);
    try {
      await forgotPasswordRequest(address);
      setCode("");
      setSentTo(address);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Kod gönderilemedi.");
    } finally {
      setPending(false);
    }
  }

  async function save(address: string) {
    if (code.length !== CODE_LENGTH) {
      setError(`${CODE_LENGTH} haneli kodu yaz.`);
      return;
    }
    if (password.length < MIN_PASSWORD) {
      setError(`Yeni şifren en az ${MIN_PASSWORD} karakter olmalı.`);
      return;
    }
    Keyboard.dismiss();
    setError(null);
    setPending(true);
    try {
      await resetPasswordRequest(address, code, password);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Şifre kaydedilemedi.");
      setPending(false);
      return;
    }
    try {
      await login(address, password);
      finish();
    } catch {
      // Şifre değişti, kod tükendi; yalnızca giriş yapılamadı
      backToLogin({ email: address, notice: "reset" });
    }
  }

  if (!sentTo) {
    return (
      <AuthScreen
        title="Şifreni mi unuttun?"
        subtitle="E-posta adresini yaz, sana 6 haneli bir kod gönderelim."
        onBack={() => backToLogin()}
      >
        <Field
          label="E-posta"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          keyboardType="email-address"
          returnKeyType="send"
          onSubmitEditing={sendCode}
        />
        {error ? <Notice text={error} tone="error" /> : null}
        <PrimaryButton title={pending ? "Gönderiliyor" : "Kod gönder"} onPress={sendCode} disabled={pending} />
      </AuthScreen>
    );
  }

  return (
    <AuthScreen
      title="Yeni şifre belirle"
      subtitle={`${sentTo} kayıtlıysa birazdan bir kod gelecek. Kod 15 dakika geçerli, gelmezse spam klasörüne de bak.`}
      onBack={() => {
        setError(null);
        setSentTo(null);
      }}
    >
      <CodeField value={code} onChangeText={setCode} />
      <Field
        label="Yeni şifre"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        placeholder={`En az ${MIN_PASSWORD} karakter`}
        returnKeyType="go"
        onSubmitEditing={() => save(sentTo)}
      />
      {error ? <Notice text={error} tone="error" /> : null}
      <PrimaryButton title={pending ? "Kaydediliyor" : "Şifreyi kaydet"} onPress={() => save(sentTo)} disabled={pending} />
      <TextAction
        lead="Kod gelmedi mi?"
        title="Yeniden iste"
        onPress={() => {
          setError(null);
          setSentTo(null);
        }}
      />
    </AuthScreen>
  );
}
