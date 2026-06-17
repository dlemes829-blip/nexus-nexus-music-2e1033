import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator, Animated, KeyboardAvoidingView,
  Platform, ScrollView, StyleSheet, Text, TextInput,
  TouchableOpacity, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth, AuthError } from "@/context/AuthContext";

const ACCENT  = "#7C3AED";
const ACCENT2 = "#C026D3";

const ERROR_MESSAGES: Record<AuthError, string> = {
  EMAIL_NOT_FOUND: "E-mail não encontrado.",
  WRONG_PASSWORD:  "Senha incorreta.",
  EMAIL_TAKEN:     "Este e-mail já possui uma conta.",
  WEAK_PASSWORD:   "A senha deve ter pelo menos 6 caracteres.",
  INVALID_EMAIL:   "Insira um e-mail válido.",
  UNKNOWN:         "Algo deu errado. Tente novamente.",
};

function PasswordStrength({ password }: { password: string }) {
  const len   = password.length;
  const hasUpper = /[A-Z]/.test(password);
  const hasNum   = /[0-9]/.test(password);
  const hasSpec  = /[^a-zA-Z0-9]/.test(password);

  let score = 0;
  if (len >= 6)  score++;
  if (len >= 10) score++;
  if (hasUpper)  score++;
  if (hasNum)    score++;
  if (hasSpec)   score++;

  const labels = ["", "Fraca", "Razoável", "Boa", "Forte", "Excelente"];
  const colors = ["", "#EF4444", "#F59E0B", "#84CC16", "#22C55E", "#22C55E"];

  if (!password) return null;
  return (
    <View style={{ gap: 6, marginTop: 4 }}>
      <View style={{ flexDirection: "row", gap: 4 }}>
        {[1, 2, 3, 4, 5].map(i => (
          <View
            key={i}
            style={{
              flex: 1, height: 3, borderRadius: 2,
              backgroundColor: i <= score ? colors[score] : "rgba(255,255,255,0.1)",
            }}
          />
        ))}
      </View>
      <Text style={{ fontSize: 11, fontFamily: "Inter_400Regular", color: colors[score] || "transparent" }}>
        {labels[score]}
      </Text>
    </View>
  );
}

export default function RegisterScreen() {
  const insets    = useSafeAreaInsets();
  const { signUp } = useAuth();

  const [name,     setName]     = useState("");
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [confirm,  setConfirm]  = useState("");
  const [showPw,   setShowPw]   = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState("");

  const emailRef   = useRef<TextInput>(null);
  const pwRef      = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);
  const shakeX     = useRef(new Animated.Value(0)).current;

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeX, { toValue: 8,  duration: 60, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: -8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: 6,  duration: 60, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: -6, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: 0,  duration: 60, useNativeDriver: true }),
    ]).start();
  };

  const handleRegister = async () => {
    if (!name.trim())    { setError("Insira seu nome."); shake(); return; }
    if (!email.trim())   { setError("Insira seu e-mail."); shake(); return; }
    if (!password)       { setError("Crie uma senha."); shake(); return; }
    if (password !== confirm) { setError("As senhas não coincidem."); shake(); return; }

    setLoading(true); setError("");
    const { error: err } = await signUp(name.trim(), email.trim(), password);
    setLoading(false);
    if (err) { setError(ERROR_MESSAGES[err] || ERROR_MESSAGES.UNKNOWN); shake(); }
    else router.replace("/(tabs)");
  };

  const clear = () => setError("");

  return (
    <View style={styles.root}>
      <LinearGradient colors={["#0A0010", "#12001A"]} style={StyleSheet.absoluteFill} />
      <LinearGradient
        colors={[ACCENT2 + "33", "transparent"]}
        style={[StyleSheet.absoluteFill, { height: 300 }]}
        start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }}
      />

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={[styles.inner, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 40 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Back */}
          <TouchableOpacity onPress={() => router.back()} style={styles.back} activeOpacity={0.7}>
            <Feather name="arrow-left" size={22} color="rgba(255,255,255,0.7)" />
          </TouchableOpacity>

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Criar conta</Text>
            <Text style={styles.sub}>Gratuito para sempre</Text>
          </View>

          {/* Form */}
          <Animated.View style={[styles.form, { transform: [{ translateX: shakeX }] }]}>

            {/* Name */}
            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>NOME</Text>
              <View style={styles.inputRow}>
                <Feather name="user" size={16} color="rgba(255,255,255,0.35)" />
                <TextInput
                  style={styles.input}
                  placeholder="Seu nome"
                  placeholderTextColor="rgba(255,255,255,0.2)"
                  value={name}
                  onChangeText={t => { setName(t); clear(); }}
                  autoCapitalize="words"
                  returnKeyType="next"
                  onSubmitEditing={() => emailRef.current?.focus()}
                />
              </View>
            </View>

            {/* Email */}
            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>E-MAIL</Text>
              <View style={styles.inputRow}>
                <Feather name="mail" size={16} color="rgba(255,255,255,0.35)" />
                <TextInput
                  ref={emailRef}
                  style={styles.input}
                  placeholder="seu@email.com"
                  placeholderTextColor="rgba(255,255,255,0.2)"
                  value={email}
                  onChangeText={t => { setEmail(t); clear(); }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="next"
                  onSubmitEditing={() => pwRef.current?.focus()}
                />
              </View>
            </View>

            {/* Password */}
            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>SENHA</Text>
              <View style={styles.inputRow}>
                <Feather name="lock" size={16} color="rgba(255,255,255,0.35)" />
                <TextInput
                  ref={pwRef}
                  style={styles.input}
                  placeholder="Mín. 6 caracteres"
                  placeholderTextColor="rgba(255,255,255,0.2)"
                  value={password}
                  onChangeText={t => { setPassword(t); clear(); }}
                  secureTextEntry={!showPw}
                  returnKeyType="next"
                  onSubmitEditing={() => confirmRef.current?.focus()}
                />
                <TouchableOpacity onPress={() => setShowPw(v => !v)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                  <Feather name={showPw ? "eye-off" : "eye"} size={16} color="rgba(255,255,255,0.35)" />
                </TouchableOpacity>
              </View>
              <PasswordStrength password={password} />
            </View>

            {/* Confirm password */}
            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>CONFIRMAR SENHA</Text>
              <View style={[
                styles.inputRow,
                confirm.length > 0 && { borderColor: confirm === password ? "rgba(34,197,94,0.4)" : "rgba(239,68,68,0.4)" }
              ]}>
                <Feather
                  name="shield"
                  size={16}
                  color={confirm.length > 0
                    ? (confirm === password ? "#22C55E" : "#EF4444")
                    : "rgba(255,255,255,0.35)"}
                />
                <TextInput
                  ref={confirmRef}
                  style={styles.input}
                  placeholder="Repita a senha"
                  placeholderTextColor="rgba(255,255,255,0.2)"
                  value={confirm}
                  onChangeText={t => { setConfirm(t); clear(); }}
                  secureTextEntry={!showPw}
                  returnKeyType="done"
                  onSubmitEditing={handleRegister}
                />
                {confirm.length > 0 && (
                  <Feather
                    name={confirm === password ? "check" : "x"}
                    size={16}
                    color={confirm === password ? "#22C55E" : "#EF4444"}
                  />
                )}
              </View>
            </View>

            {/* Error */}
            {!!error && (
              <View style={styles.errorRow}>
                <Feather name="alert-circle" size={13} color="#F87171" />
                <Text style={styles.errorTxt}>{error}</Text>
              </View>
            )}

            {/* Submit */}
            <TouchableOpacity
              onPress={handleRegister}
              activeOpacity={0.88}
              style={[styles.submitBtn, { opacity: loading ? 0.7 : 1 }]}
              disabled={loading}
            >
              <LinearGradient
                colors={[ACCENT, ACCENT2]}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={styles.submitGrad}
              >
                {loading
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={styles.submitTxt}>Criar conta</Text>
                }
              </LinearGradient>
            </TouchableOpacity>

            <Text style={styles.terms}>
              Ao criar conta, você aceita os{" "}
              <Text style={{ color: "#A78BFA" }}>Termos de Uso</Text>
              {" "}e a{" "}
              <Text style={{ color: "#A78BFA" }}>Política de Privacidade</Text>
            </Text>
          </Animated.View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerTxt}>Já tem conta?</Text>
            <TouchableOpacity onPress={() => router.replace("/(auth)/login")} activeOpacity={0.8}>
              <Text style={[styles.footerTxt, { color: "#A78BFA", fontFamily: "Inter_600SemiBold" }]}>
                {" "}Entrar
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root:       { flex: 1 },
  inner:      { paddingHorizontal: 28, gap: 0 },
  back:       { width: 40, height: 40, justifyContent: "center" },
  header:     { marginTop: 28, marginBottom: 40, gap: 6 },
  title:      { fontSize: 36, fontFamily: "Inter_700Bold", color: "#fff", letterSpacing: -1 },
  sub:        { fontSize: 15, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.4)" },
  form:       { gap: 20 },
  fieldWrap:  { gap: 8 },
  fieldLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.38)", letterSpacing: 1.5 },
  inputRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.1)",
    borderRadius: 14, paddingHorizontal: 16, height: 54,
  },
  input:      { flex: 1, color: "#fff", fontSize: 15, fontFamily: "Inter_400Regular" },
  errorRow:   { flexDirection: "row", alignItems: "center", gap: 6 },
  errorTxt:   { color: "#F87171", fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },
  submitBtn:  { borderRadius: 27, overflow: "hidden", marginTop: 8 },
  submitGrad: { height: 54, alignItems: "center", justifyContent: "center" },
  submitTxt:  { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold", letterSpacing: 0.3 },
  terms:      { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.3)", textAlign: "center", lineHeight: 18 },
  footer:     { flexDirection: "row", justifyContent: "center", marginTop: 32 },
  footerTxt:  { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.35)" },
});
