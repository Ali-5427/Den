import React from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronRight, Folder } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { colors, radii, spacing } from "../theme/colors";
import { CollectionCount } from "../db/database";
import { CategoryName } from "../services/categorizer";

interface CollectionsScreenProps {
  collections: CollectionCount[];
  onSelectCollection: (category: CategoryName) => void;
}

export function CollectionsScreen({
  collections,
  onSelectCollection,
}: CollectionsScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Collections</Text>
        <Text style={styles.subtitle}>
          Automatically organized locally on your device
        </Text>
      </View>

      <FlatList
        data={collections}
        keyExtractor={(item) => item.name}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            activeOpacity={0.8}
            onPress={() => {
              Haptics.selectionAsync();
              onSelectCollection(item.name);
            }}
          >
            <View style={styles.cardLeft}>
              <View style={styles.iconBox}>
                <Folder size={18} color={colors.text} strokeWidth={1.9} />
              </View>
              <View>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.count}>
                  {item.count} {item.count === 1 ? "screenshot" : "screenshots"}
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color={colors.textDim} />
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
  subtitle: {
    fontSize: 13,
    color: colors.textDim,
    marginTop: 4,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 100,
    gap: 10,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: 14,
  },
  cardLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    backgroundColor: colors.bgSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  name: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  count: {
    fontSize: 12,
    color: colors.textDim,
    marginTop: 2,
  },
});
