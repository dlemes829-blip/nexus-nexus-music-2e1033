import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useEffect, useRef } from "react";
import {
  Animated, Dimensions, Easing, Platform,
  StyleSheet, Text, TouchableOpacity, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const { width: W, height: H } = Dimensions.get("window");

// Floating orbs for ambient animation
function Orb({ delay, x, y, size, color }: { delay: number; x: number; y: number; size: number; color: string }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(anim, { toValue: 1, duration: 3200 + delay * 0.4, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0, duration: 3200 + delay * 0.4, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();
  }, []);
  const ty = anim.interpolate({ inputRange: [0, 1], outputRange: [0, -22] });
  const op = anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.18, 0.38, 0.18] });
  return (
    <Animated.View
      style={{
        position: "absolute",
        left: x, top: y,
        width: size, height: size, borderRadius: size / 2,
        backgroundColor: color,
        transform: [{ translateY: ty }],
        opacity: op,
      }}
    />
  );
}

// Equalizer bar animation
function EqBar({ delay, accent }: { delay: number; accent: string }) {
  const h = useRef(new Animated.Value(4)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(h, { toValue: 24 + Math.random() * 12, duration: 280, easing: Easing.linear, useNativeDriver: false }),
        Animated.timing(h, { toValue: 4, duration: 280, easing: Easing.linear, useNativeDriver: false }),
      ])
    ).start();
  }, []);
  return (
    <Animated.View style={{ width: 3, borderRadius: 2, backgroundColor: accent, height: h, alignSelf: "flex-end" }} />
  );
}

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();

  const logoY   = useRef(new Animated.Value(-30)).current;
  const logoOp  = useRef(new Animated.Value(0)).current;
  const tagOp   = useRef(new Animated.Value(0)).current;
  const btnOp   = useRef(new Animated.Value(0)).current;
  const btnY    = useRef(new Animated.Value(30)).current;
  const footOp  = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(logoY,  { toValue: 0, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(logoOp, { toValue: 1, duration: 700, useNativeDriver: true }),
      ]),
      Animated.timing(tagOp, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.parallel([
        Animated.timing(btnOp, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.timing(btnY,  { toValue: 0, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]),
      Animated.timing(footOp, { toValue: 1, duration: 600, useNativeDriver: true }),
    ]).start();
  }, []);

  const ACCENT  = "#7C3AED";
  const ACCENT2 = "#C026D3";

  return (
    <View style={styles.root}>
      {/* Deep dark gradient */}
      <LinearGradient
        colors={["#0A0010", "#12001A", "#0D001A"]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
      {/* Ambient purple glow top */}
      <LinearGradient
        colors={[ACCENT + "55", "transparent"]}
        style={[StyleSheet.absoluteFill, { height: H * 0.5 }]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
      />

      {/* Floating orbs */}
      <Orb delay={0}    x={W * 0.12} y={H * 0.08} size={180} color={ACCENT} />
      <Orb delay={800}  x={W * 0.6}  y={H * 0.55} size={140} color={ACCENT2} />
      <Orb delay={400}  x={W * 0.75} y={H * 0.2}  size={100} color={ACCENT} />
      <Orb delay={1200} x={W * 0.0}  y={H * 0.65} size={120} color={ACCENT2} />

      {/* Center content */}
      <View style={[styles.center, { paddingTop: insets.top + 60 }]}>

        {/* Logo */}
        <Animated.View style={{ opacity: logoOp, transform: [{ translateY: logoY }], alignItems: "center" }}>
          {/* EQ bars decorative */}
          <View style={styles.eqRow}>
            {[0, 180, 80, 260, 120, 320, 60].map((d, i) => (
              <EqBar key={i} delay={d} accent={ACCENT} />
            ))}
          </View>

          <Text style={styles.wordmark}>NEXUS</Text>
          <Text style={styles.wordmarkSub}>MUSIC</Text>
        </Animated.View>

        {/* Tagline */}
        <Animated.Text style={[styles.tagline, { opacity: tagOp }]}>
          A sua plataforma de música
        </Animated.Text>
      </View>

      {/* Bottom CTAs */}
      <Animated.View
        style={[
          styles.bottom,
          {
            paddingBottom: Platform.OS === "web" ? 52 : insets.bottom + 36,
            opacity: btnOp,
            transform: [{ translateY: btnY }],
          },
        ]}
      >
        <TouchableOpacity
          onPress={() => router.push("/(auth)/register")}
          activeOpacity={0.88}
          style={styles.primaryBtn}
        >
          <LinearGradient
            colors={[ACCENT, ACCENT2]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.primaryGrad}
          >
            <Text style={styles.primaryTxt}>Criar conta grátis</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push("/(auth)/login")}
          activeOpacity={0.82}
          style={styles.secondaryBtn}
        >
          <Text style={styles.secondaryTxt}>Já tenho conta</Text>
        </TouchableOpacity>

        {/* Nexus AI branding */}
        <Animated.View style={[styles.footerRow, { opacity: footOp }]}>
          <View style={styles.footerDot} />
          <Text style={styles.footerTxt}>
            Desenvolvido por <Text style={{ color: "#A78BFA" }}>Nexus AI</Text>
            {"  ·  "}
            <Text style={{ color: "rgba(255,255,255,0.35)" }}>Plataforma Nexus</Text>
          </Text>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root:        { flex: 1, justifyContent: "space-between" },
  center:      { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24 },
  eqRow:       { flexDirection: "row", alignItems: "flex-end", gap: 5, height: 36, marginBottom: 24 },
  wordmark:    { fontSize: 64, fontFamily: "Inter_700Bold", color: "#FFFFFF", letterSpacing: 12, lineHeight: 68 },
  wordmarkSub: { fontSize: 14, fontFamily: "Inter_700Bold", color: "#A78BFA", letterSpacing: 14, marginTop: -4 },
  tagline:     { fontSize: 15, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.45)", marginTop: 20, letterSpacing: 0.3 },
  bottom:      { paddingHorizontal: 24, gap: 12 },
  primaryBtn:  { borderRadius: 30, overflow: "hidden" },
  primaryGrad: { height: 56, alignItems: "center", justifyContent: "center", borderRadius: 30 },
  primaryTxt:  { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold", letterSpacing: 0.3 },
  secondaryBtn:{ height: 52, alignItems: "center", justifyContent: "center", borderRadius: 26, borderWidth: 1, borderColor: "rgba(255,255,255,0.18)" },
  secondaryTxt:{ color: "rgba(255,255,255,0.75)", fontSize: 15, fontFamily: "Inter_500Medium" },
  footerRow:   { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 4 },
  footerDot:   { width: 6, height: 6, borderRadius: 3, backgroundColor: "#7C3AED" },
  footerTxt:   { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.3)" },
});
