import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator, Animated, KeyboardAvoidingView,
  Platform, StyleSheet, Text, TextInput,
  TouchableOpacity, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth, AuthError } from "@/context/AuthContext";

const ACCENT  = "#7C3AED";
const ACCENT2 = "#C026D3";

const ERROR_MESSAGES: Record<AuthError, string> = {
  EMAIL_NOT_FOUND: "Nenhuma conta encontrada com esse e-mail.",
  WRONG_PASSWORD:  "Senha incorreta. Tente novamente.",
  EMAIL_TAKEN:     "Este e-mail já está em uso.",
  WEAK_PASSWORD:   "A senha deve ter pelo menos 6 caracteres.",
  INVALID_EMAIL:   "Insira um e-mail válido.",
  UNKNOWN:         "Algo deu errado. Tente novamente.",
};

export default function LoginScreen() {
  const insets    = useSafeAreaInsets();
  const { signIn } = useAuth();

  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [showPw,   setShowPw]   = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState("");

  const pwRef    = useRef<TextInput>(null);
  const shakeX   = useRef(new Animated.Value(0)).current;

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeX, { toValue: 8,  duration: 60, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: -8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: 6,  duration: 60, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: -6, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: 0,  duration: 60, useNativeDriver: true }),
    ]).start();
  };

  const handleLogin = async () => {
    if (!email.trim() || !password) { setError("Preencha e-mail e senha."); shake(); return; }
    setLoading(true); setError("");
    const { error: err } = await signIn(email.trim(), password);
    setLoading(false);
    if (err) { setError(ERROR_MESSAGES[err] || ERROR_MESSAGES.UNKNOWN); shake(); }
    else router.replace("/(tabs)");
  };

  return (
    <View style={styles.root}>
      <LinearGradient colors={["#0A0010", "#12001A"]} style={StyleSheet.absoluteFill} />
      <LinearGradient
        colors={[ACCENT + "33", "transparent"]}
        style={[StyleSheet.absoluteFill, { height: 300 }]}
        start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }}
      />

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <View style={[styles.inner, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 32 }]}>

          {/* Back */}
          <TouchableOpacity onPress={() => router.back()} style={styles.back} activeOpacity={0.7}>
            <Feather name="arrow-left" size={22} color="rgba(255,255,255,0.7)" />
          </TouchableOpacity>

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Entrar</Text>
            <Text style={styles.sub}>Bem-vindo de volta</Text>
          </View>

          {/* Form */}
          <Animated.View style={[styles.form, { transform: [{ translateX: shakeX }] }]}>
            {/* Email */}
            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>E-mail</Text>
              <View style={styles.inputRow}>
                <Feather name="mail" size={16} color="rgba(255,255,255,0.35)" />
                <TextInput
                  style={styles.input}
                  placeholder="seu@email.com"
                  placeholderTextColor="rgba(255,255,255,0.2)"
                  value={email}
                  onChangeText={t => { setEmail(t); setError(""); }}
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
              <Text style={styles.fieldLabel}>Senha</Text>
              <View style={styles.inputRow}>
                <Feather name="lock" size={16} color="rgba(255,255,255,0.35)" />
                <TextInput
                  ref={pwRef}
                  style={styles.input}
                  placeholder="••••••••"
                  placeholderTextColor="rgba(255,255,255,0.2)"
                  value={password}
                  onChangeText={t => { setPassword(t); setError(""); }}
                  secureTextEntry={!showPw}
                  returnKeyType="done"
                  onSubmitEditing={handleLogin}
                />
                <TouchableOpacity onPress={() => setShowPw(v => !v)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                  <Feather name={showPw ? "eye-off" : "eye"} size={16} color="rgba(255,255,255,0.35)" />
                </TouchableOpacity>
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
              onPress={handleLogin}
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
                  : <Text style={styles.submitTxt}>Entrar</Text>
                }
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerTxt}>Não tem conta?</Text>
            <TouchableOpacity onPress={() => router.replace("/(auth)/register")} activeOpacity={0.8}>
              <Text style={[styles.footerTxt, { color: "#A78BFA", fontFamily: "Inter_600SemiBold" }]}>
                {" "}Criar agora
              </Text>
            </TouchableOpacity>
          </View>

        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root:       { flex: 1 },
  inner:      { flex: 1, paddingHorizontal: 28, gap: 0 },
  back:       { width: 40, height: 40, justifyContent: "center" },
  header:     { marginTop: 28, marginBottom: 44, gap: 6 },
  title:      { fontSize: 36, fontFamily: "Inter_700Bold", color: "#fff", letterSpacing: -1 },
  sub:        { fontSize: 15, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.4)" },
  form:       { gap: 20 },
  fieldWrap:  { gap: 8 },
  fieldLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.45)", letterSpacing: 1 },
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
  footer:     { flexDirection: "row", justifyContent: "center", marginTop: "auto", paddingTop: 32 },
  footerTxt:  { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.35)" },
});
