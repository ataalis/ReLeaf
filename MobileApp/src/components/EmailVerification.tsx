import { useState } from "react";
import { Text, View } from "react-native";
import { resendVerification, verifyEmail } from "@/api/auth";
import { ApiError } from "@/api/client";
import { TextAction } from "@/components/AuthScreen";
import { haptic } from "@/components/motion";
import { Card, CODE_LENGTH, CodeField, Notice, PrimaryButton } from "@/components/ui";
import { space, type } from "@/theme";

// Kayıttan hemen sonra ve profildeki kartta kullanılır. İlk kod kayıtta gider; 15 dakika geçerlidir.
export function EmailCodeForm({ onVerified, onLater }: { onVerified: () => void; onLater?: () => void }) {
  const [code, setCode] = useState("");
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [pending, setPending] = useState<"verify" | "send" | null>(null);

  async function run(kind: "verify" | "send", action: () => Promise<void>, failure: string) {
    setMessage(null);
    setPending(kind);
    try {
      await action();
    } catch (caught) {
      setMessage({ tone: "error", text: caught instanceof ApiError ? caught.message : failure });
    } finally {
      setPending(null);
    }
  }

  const verify = () =>
    run(
      "verify",
      async () => {
        await verifyEmail(code);
        haptic.success();
        onVerified();
      },
      "E-posta doğrulanamadı.",
    );

  const send = () =>
    run(
      "send",
      async () => {
        await resendVerification();
        setCode("");
        setMessage({ tone: "success", text: "Yeni kod gönderdik. Gelmezse spam klasörüne de bak." });
      },
      "Kod gönderilemedi.",
    );

  return (
    <>
      <CodeField value={code} onChangeText={setCode} />
      {message ? <Notice text={message.text} tone={message.tone} /> : null}
      <View style={{ gap: space.xs }}>
        <PrimaryButton
          title={pending === "verify" ? "Doğrulanıyor" : "Doğrula"}
          onPress={verify}
          disabled={pending !== null || code.length !== CODE_LENGTH}
        />
        <View style={{ flexDirection: "row", justifyContent: onLater ? "space-between" : "center" }}>
          <TextAction title={pending === "send" ? "Gönderiliyor" : "Yeni kod gönder"} onPress={() => (pending ? undefined : send())} />
          {onLater ? <TextAction title="Sonra" onPress={onLater} /> : null}
        </View>
      </View>
    </>
  );
}

export function EmailVerification({ email, onVerified }: { email: string; onVerified: () => void }) {
  return (
    <Card style={{ gap: space.md }}>
      <View style={{ gap: 2 }}>
        <Text style={type.heading}>E-postanı doğrula</Text>
        <Text style={type.caption}>{email} adresine gönderdiğimiz 6 haneli kodu yaz. Süresi dolduysa yeni kod iste.</Text>
      </View>
      <EmailCodeForm onVerified={onVerified} />
    </Card>
  );
}
