import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Heart,
  Share2,
  Trash2,
  RotateCcw,
  Copy,
  Check,
} from "lucide-react-native";
import * as Sharing from "expo-sharing";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { colors, radii, spacing } from "../theme/colors";
import { ScreenshotRow } from "../db/database";
import { CATEGORIES, CategoryName } from "../services/categorizer";

interface DetailScreenProps {
  item: ScreenshotRow;
  onBack: () => void;
  onToggleFavorite: (item: ScreenshotRow) => void;
  onChangeCategory: (item: ScreenshotRow, category: CategoryName) => void;
  onRetryOcr: (item: ScreenshotRow) => Promise<void>;
  onDelete: (item: ScreenshotRow) => void;
}

export function DetailScreen({
  item,
  onBack,
  onToggleFavorite,
  onChangeCategory,
  onRetryOcr,
  onDelete,
}: DetailScreenProps) {
  const insets = useSafeAreaInsets();
  const [copied, setCopied] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const dateLabel = new Date(item.imported_at).toLocaleDateString(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const handleCopyText = async () => {
    if (!item.extracted_text) return;
    await Clipboard.setStringAsync(item.extracted_text);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleShare = async () => {
    try {
      const available = await Sharing.isAvailableAsync();
      if (available) {
        await Sharing.shareAsync(item.asset_uri);
      }
    } catch {
      Alert.alert("Unable to share", "This screenshot could not be shared.");
    }
  };

  const handleDelete = () => {
    Alert.alert(
      "Remove from Den?",
      "This removes the screenshot from your Den library only. Your original phone photo is never deleted.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => onDelete(item),
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.iconBtn} onPress={onBack}>
          <ArrowLeft size={20} color={colors.text} />
        </TouchableOpacity>

        <View style={styles.topActions}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => {
              Haptics.selectionAsync();
              onToggleFavorite(item);
            }}
          >
            <Heart
              size={19}
              color={item.is_favorite === 1 ? colors.danger : colors.text}
              fill={item.is_favorite === 1 ? colors.danger : "transparent"}
            />
          </TouchableOpacity>

          <TouchableOpacity style={styles.iconBtn} onPress={handleShare}>
            <Share2 size={19} color={colors.text} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.iconBtn} onPress={handleDelete}>
            <Trash2 size={19} color={colors.danger} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 24) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Original Image Preview */}
        <View style={styles.imageCard}>
          <Image
            source={{ uri: item.asset_uri || item.thumbnail_uri }}
            style={styles.previewImage}
            resizeMode="contain"
          />
        </View>

        {/* Extracted OCR Text */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Extracted text</Text>
            {item.extracted_text ? (
              <TouchableOpacity style={styles.smallBtn} onPress={handleCopyText}>
                {copied ? (
                  <>
                    <Check size={13} color={colors.success} />
                    <Text style={[styles.smallBtnText, { color: colors.success }]}>
                      Copied
                    </Text>
                  </>
                ) : (
                  <>
                    <Copy size={13} color={colors.textMuted} />
                    <Text style={styles.smallBtnText}>Copy</Text>
                  </>
                )}
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.smallBtn}
                disabled={retrying}
                onPress={async () => {
                  setRetrying(true);
                  try {
                    await onRetryOcr(item);
                  } finally {
                    setRetrying(false);
                  }
                }}
              >
                {retrying ? (
                  <ActivityIndicator size="small" color={colors.text} />
                ) : (
                  <>
                    <RotateCcw size={13} color={colors.textMuted} />
                    <Text style={styles.smallBtnText}>Retry OCR</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>

          {item.extracted_text ? (
            <Text style={styles.extractedText} selectable>
              {item.extracted_text}
            </Text>
          ) : (
            <Text style={styles.emptyOcrText}>
              {item.processing_status === "failed"
                ? "OCR could not read text from this image. Tap Retry OCR above."
                : "No text recognized from this screenshot."}
            </Text>
          )}
        </View>

        {/* Category Picker */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Category</Text>
          <View style={styles.categoryWrap}>
            {CATEGORIES.map((cat) => {
              const active = item.category === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  style={[styles.catChip, active && styles.catChipActive]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    onChangeCategory(item, cat);
                  }}
                >
                  <Text style={[styles.catText, active && styles.catTextActive]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <Text style={styles.metaDate}>Imported · {dateLabel}</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  topActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  imageCard: {
    backgroundColor: colors.bgSubtle,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    padding: 8,
  },
  previewImage: {
    width: "100%",
    height: 360,
    borderRadius: radii.md,
  },
  sectionCard: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: 10,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.text,
  },
  smallBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
    backgroundColor: colors.bgSubtle,
    borderWidth: 1,
    borderColor: colors.border,
  },
  smallBtnText: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.textMuted,
  },
  extractedText: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.text,
  },
  emptyOcrText: {
    fontSize: 13,
    color: colors.textDim,
    fontStyle: "italic",
  },
  categoryWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 2,
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: colors.bgSubtle,
    borderWidth: 1,
    borderColor: colors.border,
  },
  catChipActive: {
    backgroundColor: colors.text,
    borderColor: colors.text,
  },
  catText: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.textMuted,
  },
  catTextActive: {
    color: "#FFFFFF",
  },
  metaDate: {
    fontSize: 12,
    color: colors.textDim,
    marginTop: 4,
  },
});
