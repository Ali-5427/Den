import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ShieldCheck, RotateCcw, Trash2 } from "lucide-react-native";
import { colors, radii, spacing } from "../theme/colors";
import { DenLogoMark } from "../components/DenLogo";

interface SettingsScreenProps {
  totalCount: number;
  onRetryAllOcr: () => Promise<number>;
  onClearLibrary: () => Promise<void>;
}

export function SettingsScreen({
  totalCount,
  onRetryAllOcr,
  onClearLibrary,
}: SettingsScreenProps) {
  const insets = useSafeAreaInsets();
  const [retrying, setRetrying] = useState(false);

  const handleRetry = async () => {
    setRetrying(true);
    try {
      const count = await onRetryAllOcr();
      Alert.alert(
        "OCR Complete",
        count > 0
          ? `Processed ${count} pending/failed screenshot(s).`
          : "All screenshots are already processed."
      );
    } finally {
      setRetrying(false);
    }
  };

  const handleClear = () => {
    Alert.alert(
      "Clear Den Index?",
      "This clears Den's local database and search index. Your original device screenshots are never deleted.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear Index",
          style: "destructive",
          onPress: onClearLibrary,
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Settings</Text>
      </View>

      <View style={styles.body}>
        <View style={styles.brandCard}>
          <DenLogoMark size={40} />
          <View>
            <Text style={styles.brandName}>Den</Text>
            <Text style={styles.brandSub}>
              {totalCount} {totalCount === 1 ? "screenshot" : "screenshots"} indexed locally
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.privacyRow}>
            <ShieldCheck size={18} color={colors.success} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>100% On-Device & Private</Text>
              <Text style={styles.rowSub}>
                No accounts, no cloud uploads, no external AI APIs. Everything stays on your phone.
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <TouchableOpacity
            style={styles.actionRow}
            onPress={handleRetry}
            disabled={retrying}
            activeOpacity={0.75}
          >
            <View style={styles.actionLeft}>
              <RotateCcw size={17} color={colors.text} />
              <Text style={styles.actionText}>Retry Pending / Failed OCR</Text>
            </View>
            {retrying && <ActivityIndicator size="small" color={colors.text} />}
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.actionRow}
            onPress={handleClear}
            activeOpacity={0.75}
          >
            <View style={styles.actionLeft}>
              <Trash2 size={17} color={colors.danger} />
              <Text style={[styles.actionText, { color: colors.danger }]}>
                Clear Local Library Index
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.text,
    letterSpacing: -0.4,
  },
  body: {
    paddingHorizontal: spacing.lg,
    gap: 14,
  },
  brandCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bgSubtle,
  },
  brandName: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
  },
  brandSub: {
    fontSize: 12,
    color: colors.textDim,
    marginTop: 2,
  },
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    overflow: "hidden",
  },
  privacyRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 14,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },
  rowSub: {
    fontSize: 12,
    color: colors.textDim,
    marginTop: 3,
    lineHeight: 17,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
  },
  actionLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  actionText: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
});
