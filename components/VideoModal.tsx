// VideoModal — shows YouTube video clip in-app
// Native: opens in expo-web-browser modal (SFSafariViewController on iOS)
// Web:    renders an iframe embed in a full-screen overlay
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as WebBrowser from "expo-web-browser";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme } from "@/context/ThemeContext";
import { useColors } from "@/hooks/useColors";
import { Track } from "@/services/musicApi";
import {
  findVideoClip,
  YouTubeResult,
  youtubeEmbedUrl,
  youtubeShareUrl,
} from "@/services/youtubeApi";

const { width: W } = Dimensions.get("window");

interface Props {
  track: Track | null;
  visible: boolean;
  onClose: () => void;
}

export function VideoModal({ track, visible, onClose }: Props) {
  const colors = useColors();
  const { accent } = useTheme();
  const insets = useSafeAreaInsets();
  const [result, setResult] = useState<YouTubeResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [launched, setLaunched] = useState(false);

  useEffect(() => {
    if (!visible || !track) {
      setResult(null);
      setError(false);
      setLaunched(false);
      return;
    }

    setLoading(true);
    setError(false);

    findVideoClip(track.artist, track.title).then((r) => {
      setResult(r);
      setLoading(false);
      if (!r) setError(true);
    });
  }, [visible, track?.id]);

  // On native: auto-launch browser when we have the video ID
  useEffect(() => {
    if (!visible || !result || launched || Platform.OS === "web") return;

    setLaunched(true);
    WebBrowser.openBrowserAsync(youtubeShareUrl(result.videoId), {
      presentationStyle: WebBrowser.WebBrowserPresentationStyle.FULL_SCREEN,
      toolbarColor: "#0A0010",
      controlsColor: "#A78BFA",
      enableBarCollapsing: true,
    }).then(() => onClose());
  }, [result, launched, visible, onClose]);

  if (!track) return null;

  // ── Web: full-screen iframe embed ────────────────────────────────────────
  if (Platform.OS === "web") {
    if (!visible) return null;

    return (
      <View style={[StyleSheet.absoluteFill, styles.webOverlay]}>
        <View style={[styles.webHeader, { paddingTop: insets.top + 12 }]}>
          <TouchableOpacity
            onPress={onClose}
            style={styles.closeBtn}
            activeOpacity={0.75}
          >
            <Feather name="x" size={22} color="#fff" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.webTitle} numberOfLines={1}>
              {track.title}
            </Text>
            <Text style={styles.webArtist} numberOfLines={1}>
              {track.artist}
            </Text>
          </View>
        </View>

        {loading && (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color="#A78BFA" />
            <Text style={styles.loadingTxt}>Procurando clipe...</Text>
          </View>
        )}

        {!loading && error && (
          <View style={styles.errorWrap}>
            <Feather name="youtube" size={52} color="rgba(255,255,255,0.3)" />
            <Text style={styles.errorTitle}>Clipe não encontrado</Text>
            <Text style={styles.errorSub}>
              Não encontramos um clipe oficial para esta música.
            </Text>
          </View>
        )}

        {!loading && result && (
          <View style={{ flex: 1 }}>
            {/* @ts-ignore — iframe is web-only */}
            <iframe
              src={youtubeEmbedUrl(result.videoId)}
              style={{ width: "100%", height: "100%", border: "none" }}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              title={result.title}
            />
          </View>
        )}
      </View>
    );
  }

  // ── Native: show launch card while browser opens ─────────────────────────
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.nativeOverlay}>
        <View
          style={[
            styles.nativeCard,
            { backgroundColor: colors.card, paddingBottom: insets.bottom + 20 },
          ]}
        >
          <View
            style={[styles.nativeHandle, { backgroundColor: colors.border }]}
          />

          {/* Track info */}
          <View style={styles.trackRow}>
            <Image
              source={{ uri: track.artworkUrl }}
              style={styles.trackArt}
              contentFit="cover"
              transition={200}
            />
            <View style={{ flex: 1 }}>
              <Text
                style={[styles.trackTitle, { color: colors.foreground }]}
                numberOfLines={1}
              >
                {track.title}
              </Text>
              <Text
                style={[styles.trackArtist, { color: colors.mutedForeground }]}
                numberOfLines={1}
              >
                {track.artist}
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          {/* State content */}
          {loading && (
            <View style={styles.stateWrap}>
              <ActivityIndicator size="large" color={accent.primary} />
              <Text
                style={[styles.stateTxt, { color: colors.mutedForeground }]}
              >
                Buscando clipe oficial...
              </Text>
            </View>
          )}

          {!loading && error && (
            <View style={styles.stateWrap}>
              <Feather
                name="youtube"
                size={48}
                color={colors.mutedForeground + "60"}
              />
              <Text
                style={[styles.stateTitle, { color: colors.foreground }]}
              >
                Clipe não encontrado
              </Text>
              <Text
                style={[styles.stateTxt, { color: colors.mutedForeground }]}
              >
                Não encontramos um clipe oficial para esta música no momento.
              </Text>
            </View>
          )}

          {!loading && result && (
            <View style={styles.stateWrap}>
              {result.thumbUrl ? (
                <Image
                  source={{ uri: result.thumbUrl }}
                  style={styles.thumb}
                  contentFit="cover"
                />
              ) : (
                <View
                  style={[
                    styles.thumbPlaceholder,
                    { backgroundColor: accent.primary + "30" },
                  ]}
                >
                  <Feather name="youtube" size={40} color={accent.primary} />
                </View>
              )}
              <Text
                style={[styles.stateTitle, { color: colors.foreground }]}
                numberOfLines={2}
              >
                {result.title}
              </Text>
              <Text style={[styles.stateSub, { color: colors.mutedForeground }]}>
                {result.channel}
              </Text>
              <Text style={[styles.openingTxt, { color: accent.primary }]}>
                Abrindo YouTube...
              </Text>
            </View>
          )}

          <TouchableOpacity
            onPress={onClose}
            style={[styles.cancelBtn, { backgroundColor: colors.muted }]}
            activeOpacity={0.75}
          >
            <Text style={[styles.cancelTxt, { color: colors.foreground }]}>
              Fechar
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  // Web
  webOverlay: {
    backgroundColor: "#000",
    zIndex: 1000,
  },
  webHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: "#0A0010",
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  webTitle: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  webArtist: {
    color: "rgba(255,255,255,0.5)",
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },
  loadingTxt: {
    color: "rgba(255,255,255,0.5)",
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  errorWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    paddingHorizontal: 40,
  },
  errorTitle: {
    color: "#fff",
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  errorSub: {
    color: "rgba(255,255,255,0.4)",
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },

  // Native
  nativeOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "flex-end",
  },
  nativeCard: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  nativeHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 20,
  },
  trackRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 20,
  },
  trackArt: {
    width: 56,
    height: 56,
    borderRadius: 8,
  },
  trackTitle: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  trackArtist: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginBottom: 24,
  },
  stateWrap: {
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  stateTitle: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
  },
  stateTxt: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },
  stateSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  openingTxt: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    marginTop: 4,
  },
  thumb: {
    width: W - 80,
    height: ((W - 80) * 9) / 16,
    marginBottom: 4,
    borderRadius: 12,
    overflow: "hidden",
  },
  thumbPlaceholder: {
    width: W - 80,
    height: ((W - 80) * 9) / 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  cancelBtn: {
    height: 50,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
  },
  cancelTxt: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
});
