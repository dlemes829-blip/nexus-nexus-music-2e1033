// Artist page — shows Jamendo tracks filtered by artist name
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator, Platform, ScrollView,
  StyleSheet, Text, TouchableOpacity, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TrackItem } from "@/components/TrackItem";
import { TrackMenu } from "@/components/TrackMenu";
import { VideoModal } from "@/components/VideoModal";
import { usePlayer } from "@/context/PlayerContext";
import { useColors } from "@/hooks/useColors";
import { useTheme } from "@/context/ThemeContext";
import { searchTracks, Track } from "@/services/musicApi";

export default function ArtistScreen() {
  const { name: artistName } = useLocalSearchParams<{ name: string }>();
  const colors   = useColors();
  const { accent } = useTheme();
  const insets   = useSafeAreaInsets();
  const { play, currentTrack, isPlaying } = usePlayer();

  const [tracks,  setTracks]  = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [menuTrack, setMenuTrack] = useState<Track | null>(null);
  const [videoTrack, setVideoTrack] = useState<Track | null>(null);

  const decodedName = artistName ? decodeURIComponent(artistName) : "";

  useEffect(() => {
    if (!decodedName) return;
    setLoading(true);
    searchTracks(decodedName, 40).then(t => {
      setTracks(t);
      setLoading(false);
    });
  }, [decodedName]);

  const bottomPad = (Platform.OS === "ios" ? insets.bottom + 49 : Platform.OS === "web" ? 80 : 49) + 88;
  const heroTrack = tracks[0];

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={{ paddingBottom: bottomPad }} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={[styles.hero, { paddingTop: insets.top + 12 }]}>
          {heroTrack?.artworkUrl ? (
            <Image source={{ uri: heroTrack.artworkUrl }} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} />
          ) : null}
          <LinearGradient
            colors={["rgba(0,0,0,0.25)", "rgba(0,0,0,0.85)"]}
            style={StyleSheet.absoluteFill}
          />
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.8}>
            <Feather name="arrow-left" size={20} color="#fff" />
          </TouchableOpacity>
          <View style={styles.heroContent}>
            <View style={[styles.artistIcon, { backgroundColor: accent.primary + "40" }]}>
              <Feather name="user" size={36} color="#fff" />
            </View>
            <Text style={styles.heroName}>{decodedName}</Text>
            <Text style={styles.heroCount}>{tracks.length > 0 ? `${tracks.length} músicas encontradas` : "Artista"}</Text>

            {tracks.length > 0 && (
              <TouchableOpacity
                onPress={() => play(tracks[0], tracks)}
                style={[styles.playAllBtn, { backgroundColor: accent.primary }]}
                activeOpacity={0.85}
              >
                <Feather name="play" size={16} color="#000" />
                <Text style={styles.playAllTxt}>Tocar tudo</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Tracks */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Músicas</Text>

          {loading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="large" color={accent.primary} />
              <Text style={[styles.loadingTxt, { color: colors.mutedForeground }]}>
                Buscando músicas de {decodedName}...
              </Text>
            </View>
          ) : tracks.length === 0 ? (
            <View style={styles.emptyWrap}>
              <Feather name="music" size={52} color={colors.mutedForeground + "50"} />
              <Text style={[styles.emptyTxt, { color: colors.foreground }]}>Nenhuma música encontrada</Text>
              <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
                Tente buscar diretamente na aba Buscar
              </Text>
            </View>
          ) : (
            tracks.map((track, i) => (
              <TrackItem
                key={track.id}
                track={track}
                index={i}
                showIndex
                isActive={currentTrack?.id === track.id}
                isPlaying={currentTrack?.id === track.id && isPlaying}
                onPress={() => play(track, tracks)}
                onMore={() => setMenuTrack(track)}
              />
            ))
          )}
        </View>
      </ScrollView>

      <TrackMenu
        track={menuTrack}
        visible={!!menuTrack}
        onClose={() => setMenuTrack(null)}
        onVideoClip={t => { setMenuTrack(null); setVideoTrack(t); }}
      />

      <VideoModal
        track={videoTrack}
        visible={!!videoTrack}
        onClose={() => setVideoTrack(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root:        { flex: 1 },
  hero:        { height: 300, justifyContent: "flex-end", overflow: "hidden" },
  heroContent: { padding: 20, alignItems: "flex-start", gap: 6 },
  backBtn:     { position: "absolute", left: 16, top: 0, width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(0,0,0,0.4)", alignItems: "center", justifyContent: "center" },
  artistIcon:  { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  heroName:    { color: "#fff", fontSize: 28, fontFamily: "Inter_700Bold", letterSpacing: -0.5 },
  heroCount:   { color: "rgba(255,255,255,0.6)", fontSize: 13, fontFamily: "Inter_400Regular" },
  playAllBtn:  { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 24, marginTop: 10 },
  playAllTxt:  { color: "#000", fontSize: 14, fontFamily: "Inter_700Bold" },
  section:     { paddingTop: 20 },
  sectionTitle:{ fontSize: 20, fontFamily: "Inter_700Bold", paddingHorizontal: 16, marginBottom: 8, letterSpacing: -0.3 },
  loadingWrap: { alignItems: "center", gap: 14, paddingVertical: 60 },
  loadingTxt:  { fontSize: 14, fontFamily: "Inter_400Regular" },
  emptyWrap:   { alignItems: "center", gap: 10, paddingVertical: 60, paddingHorizontal: 40 },
  emptyTxt:    { fontSize: 18, fontFamily: "Inter_700Bold" },
  emptySub:    { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center" },
});
