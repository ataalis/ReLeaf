import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { forgotPasswordRequest } from "@/api/auth";
import { ApiError } from "@/api/client";
import { AuthScreen } from "@/components/AuthScreen";
import { Field, Notice, PrimaryButton } from "@/components/ui";

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? "");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit() {
    const address = email.trim();
    if (!address) {
      setError("E-posta adresini yaz.");
      return;
    }
    setError(null);
    setPending(true);
    try {
      await forgotPasswordRequest(address);
      setSentTo(address);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Bağlantı gönderilemedi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthScreen title="Şifreni mi unuttun?" subtitle="Yeni şifre belirlemen için e-postana bir bağlantı gönderelim.">
      {sentTo ? (
        <>
          <Notice
            tone="success"
            text={`${sentTo} kayıtlıysa birazdan bir bağlantı gelecek. Gelmezse spam klasörüne de bak. Bağlantı 1 saat geçerli.`}
          />
          <PrimaryButton title="Girişe dön" onPress={() => (router.canGoBack() ? router.back() : router.replace("/login"))} />
        </>
      ) : (
        <>
          <Field
            label="E-posta"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            keyboardType="email-address"
            returnKeyType="send"
            onSubmitEditing={onSubmit}
          />
          {error ? <Notice text={error} tone="error" /> : null}
          <PrimaryButton title={pending ? "Gönderiliyor" : "Bağlantı gönder"} onPress={onSubmit} disabled={pending} />
        </>
      )}
    </AuthScreen>
  );
}
