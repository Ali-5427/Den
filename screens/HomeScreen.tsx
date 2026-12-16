import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  Alert,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Search, Plus, Heart, X, Image as ImageIcon } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { colors, radii, spacing } from "../theme/colors";
import { ScreenshotRow } from "../db/database";
import { CATEGORIES, CategoryName } from "../services/categorizer";
import { DenLogoMark } from "../components/DenLogo";

interface HomeScreenProps {
  screenshots: ScreenshotRow[];
  query: string;
  onChangeQuery: (q: string) => void;
  selectedCategory: CategoryName | "All";
  onSelectCategory: (c: CategoryName | "All") => void;
  favoritesOnly: boolean;
  onToggleFavoritesOnly: () => void;
  importing: boolean;
  onImport: () => void;
  onOpenDetail: (item: ScreenshotRow) => void;
}

export function HomeScreen({
  screenshots,
  query,
  onChangeQuery,
  selectedCategory,
  onSelectCategory,
  favoritesOnly,
  onToggleFavoritesOnly,
  importing,
  onImport,
  onOpenDetail,
}: HomeScreenProps) {
  const insets = useSafeAreaInsets();
  const [focused, setFocused] = useState(false);

  const filterChips: Array<CategoryName | "All"> = ["All", ...CATEGORIES];

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <DenLogoMark size={30} />
          <View>
            <Text style={styles.title}>Screenshots</Text>
            <Text style={styles.subtitle}>
              {screenshots.length} {screenshots.length === 1 ? "item" : "items"} in Den
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.importBtn}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onImport();
          }}
          disabled={importing}
          activeOpacity={0.85}
        >
          {importing ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Plus size={16} color="#FFFFFF" strokeWidth={2.5} />
              <Text style={styles.importBtnText}>Import</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchWrap}>
        <View style={[styles.searchBox, focused && styles.searchBoxFocused]}>
          <Search size={17} color={colors.textDim} strokeWidth={2} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search screenshots..."
            placeholderTextColor={colors.textDim}
            value={query}
            onChangeText={onChangeQuery}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity
              onPress={() => onChangeQuery("")}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <X size={16} color={colors.textDim} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Category & Favorite Filter Strip */}
      <View style={styles.filtersWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersScroll}
        >
          <TouchableOpacity
            style={[styles.chip, favoritesOnly && styles.chipActive]}
            onPress={() => {
              Haptics.selectionAsync();
              onToggleFavoritesOnly();
            }}
            activeOpacity={0.8}
          >
            <Heart
              size={13}
              color={favoritesOnly ? "#FFFFFF" : colors.textMuted}
              fill={favoritesOnly ? "#FFFFFF" : "transparent"}
              strokeWidth={2}
            />
            <Text style={[styles.chipText, favoritesOnly && styles.chipTextActive]}>
              Favorites
            </Text>
          </TouchableOpacity>

          {filterChips.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => {
                  Haptics.selectionAsync();
                  onSelectCategory(cat);
                }}
                activeOpacity={0.8}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Screenshot Grid */}
      <FlatList
        data={screenshots}
        keyExtractor={(item) => item.id}
        numColumns={2}
        contentContainerStyle={styles.gridContent}
        columnWrapperStyle={styles.gridRow}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <View style={styles.emptyIconWrap}>
              <ImageIcon size={24} color={colors.textDim} strokeWidth={1.7} />
            </View>
            <Text style={styles.emptyTitle}>
              {query ? "No matching screenshots" : "Your Den is empty"}
            </Text>
            <Text style={styles.emptyDesc}>
              {query
                ? "Try a different keyword, category, or clear your filters."
                : "Import screenshots from your device to extract text and organize them locally."}
            </Text>
            {!query && (
              <TouchableOpacity
                style={styles.emptyBtn}
                onPress={onImport}
                activeOpacity={0.85}
              >
                <Plus size={16} color="#FFFFFF" strokeWidth={2.5} />
                <Text style={styles.emptyBtnText}>Import Screenshots</Text>
              </TouchableOpacity>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            activeOpacity={0.85}
            onPress={() => {
              Haptics.selectionAsync();
              onOpenDetail(item);
            }}
          >
            <View style={styles.thumbWrap}>
              <Image
                source={{ uri: item.thumbnail_uri || item.asset_uri }}
                style={styles.thumb}
                resizeMode="cover"
              />
              {item.is_favorite === 1 && (
                <View style={styles.favBadge}>
                  <Heart size={11} color="#FFFFFF" fill="#FFFFFF" />
                </View>
              )}
              {item.processing_status === "pending" ||
              item.processing_status === "processing" ? (
                <View style={styles.statusPill}>
                  <Text style={styles.statusPillText}>Reading…</Text>
                </View>
              ) : item.processing_status === "failed" ? (
                <View style={[styles.statusPill, styles.statusFailed]}>
                  <Text style={styles.statusPillText}>OCR Failed</Text>
                </View>
              ) : null}
            </View>

            <View style={styles.cardFooter}>
              <Text style={styles.cardCategory} numberOfLines={1}>
                {item.category}
              </Text>
              {item.extracted_text ? (
                <Text style={styles.cardSnippet} numberOfLines={2}>
                  {item.extracted_text.replace(/\s+/g, " ").trim()}
                </Text>
              ) : (
                <Text style={styles.cardSnippetMuted} numberOfLines={1}>
                  No text detected
                </Text>
              )}
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 12,
    color: colors.textDim,
  },
  importBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.text,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radii.full,
  },
  importBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
  },
  searchWrap: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.bgSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    height: 44,
  },
  searchBoxFocused: {
    borderColor: colors.text,
    backgroundColor: colors.bg,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
  },
  filtersWrap: {
    paddingBottom: spacing.sm,
  },
  filtersScroll: {
    paddingHorizontal: spacing.lg,
    gap: 8,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.full,
    backgroundColor: colors.bgSubtle,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.text,
    borderColor: colors.text,
  },
  chipText: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.textMuted,
  },
  chipTextActive: {
    color: "#FFFFFF",
  },
  gridContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: 100,
    gap: spacing.md,
  },
  gridRow: {
    gap: spacing.md,
  },
  card: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  thumbWrap: {
    height: 156,
    backgroundColor: colors.bgSubtle,
    position: "relative",
  },
  thumb: {
    width: "100%",
    height: "100%",
  },
  favBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(23,23,23,0.72)",
    alignItems: "center",
    justifyContent: "center",
  },
  statusPill: {
    position: "absolute",
    bottom: 8,
    left: 8,
    backgroundColor: "rgba(23,23,23,0.75)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.full,
  },
  statusFailed: {
    backgroundColor: "rgba(220,38,38,0.85)",
  },
  statusPillText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "600",
  },
  cardFooter: {
    padding: 10,
    gap: 4,
  },
  cardCategory: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.textDim,
  },
  cardSnippet: {
    fontSize: 12,
    color: colors.text,
    lineHeight: 16,
  },
  cardSnippetMuted: {
    fontSize: 12,
    color: colors.textDim,
    fontStyle: "italic",
  },
  emptyBox: {
    marginTop: 48,
    alignItems: "center",
    paddingHorizontal: spacing.xl,
  },
  emptyIconWrap: {
    width: 52,
    height: 52,
    borderRadius: radii.lg,
    backgroundColor: colors.bgSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  emptyDesc: {
    fontSize: 13,
    color: colors.textDim,
    textAlign: "center",
    marginTop: 6,
    lineHeight: 19,
  },
  emptyBtn: {
    marginTop: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.text,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: radii.full,
  },
  emptyBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
  },
});
