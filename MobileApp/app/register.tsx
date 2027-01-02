import { useRouter } from "expo-router";
import { ComponentRef, useRef, useState } from "react";
import { Keyboard, Text, TextInput, View } from "react-native";
import { ApiError } from "@/api/client";
import { useAuth } from "@/auth/AuthContext";
import { useFinishAuth } from "@/auth/useFinishAuth";
import { AuthScreen, TextAction } from "@/components/AuthScreen";
import { Field, Icon, Notice, PrimaryButton } from "@/components/ui";
import { colors, space, type } from "@/theme";

// Sunucudaki sınırlar (RegisterModel)
const MAX_LENGTH = 50;
const MIN_PASSWORD = 8;

export default function RegisterScreen() {
  const { register, login } = useAuth();
  const router = useRouter();
  const { params } = useFinishAuth();
  const [name, setName] = useState("");
  const [surname, setSurname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const surnameRef = useRef<ComponentRef<typeof TextInput>>(null);
  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const longEnough = password.length >= MIN_PASSWORD;

  function problem(): string | null {
    if (!name.trim() || !surname.trim()) return "Adını ve soyadını yaz.";
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return "Geçerli bir e-posta adresi yaz.";
    if (!longEnough) return `Şifren en az ${MIN_PASSWORD} karakter olmalı.`;
    return null;
  }

  async function onSubmit() {
    const found = problem();
    setError(found);
    if (found) return;
    Keyboard.dismiss();
    setPending(true);
    try {
      await register(name, surname, email, password);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Kayıt tamamlanamadı.");
      setPending(false);
      return;
    }
    try {
      await login(email, password);
      setDone(true);
    } catch {
      // Hesap açıldı, yalnızca giriş yapılamadı; yeniden kayıt denenmesin
      router.replace({ pathname: "/login", params: { ...params, email: email.trim(), notice: "registered" } });
    }
  }

  return (
    <AuthScreen
      title="Hesabını oluştur"
      subtitle="Bir dakikadan kısa sürer"
      leaving={done}
      onLeft={() => router.replace({ pathname: "/registered", params })}
    >
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Field
            label="Ad"
            value={name}
            onChangeText={setName}
            maxLength={MAX_LENGTH}
            autoCapitalize="words"
            autoComplete="given-name"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => surnameRef.current?.focus()}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Field
            ref={surnameRef}
            label="Soyad"
            value={surname}
            onChangeText={setSurname}
            maxLength={MAX_LENGTH}
            autoCapitalize="words"
            autoComplete="family-name"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => emailRef.current?.focus()}
          />
        </View>
      </View>
      <Field
        ref={emailRef}
        label="E-posta"
        value={email}
        onChangeText={setEmail}
        maxLength={MAX_LENGTH}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        keyboardType="email-address"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <View style={{ gap: 6 }}>
        <Field
          ref={passwordRef}
          label="Şifre"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          returnKeyType="go"
          onSubmitEditing={onSubmit}
        />
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.xs }}>
          <Icon name={longEnough ? "check-circle" : "circle"} size={14} color={longEnough ? colors.greenSoft : colors.muted} />
          <Text style={[type.caption, longEnough ? { color: colors.greenSoft } : null]}>En az {MIN_PASSWORD} karakter</Text>
        </View>
      </View>
      {error ? <Notice text={error} tone="error" /> : null}
      <PrimaryButton title={pending ? "Kaydediliyor" : "Kayıt ol"} onPress={onSubmit} disabled={pending} />
      <TextAction lead="Hesabın var mı?" title="Giriş yap" onPress={() => router.replace({ pathname: "/login", params })} />
    </AuthScreen>
  );
}
