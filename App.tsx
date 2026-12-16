import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  BackHandler,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { Image as ImageIcon, Folder, Settings } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { colors, spacing } from "./theme/colors";
import { SplashIntro } from "./components/DenLogo";
import { HomeScreen } from "./screens/HomeScreen";
import { CollectionsScreen } from "./screens/CollectionsScreen";
import { DetailScreen } from "./screens/DetailScreen";
import { SettingsScreen } from "./screens/SettingsScreen";
import {
  ScreenshotRow,
  CollectionCount,
  listScreenshots,
  getCollectionCounts,
  toggleScreenshotFavorite,
  updateScreenshotCategory,
  deleteScreenshotFromLibrary,
  clearAllScreenshots,
} from "./db/database";
import { CategoryName } from "./services/categorizer";
import {
  importSelectedScreenshots,
  processScreenshotOcr,
  retryPendingAndFailedOcr,
} from "./services/importer";

type TabKey = "screenshots" | "collections" | "settings";

function DenApp() {
  const insets = useSafeAreaInsets();
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>("screenshots");
  const [screenshots, setScreenshots] = useState<ScreenshotRow[]>([]);
  const [collections, setCollections] = useState<CollectionCount[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<CategoryName | "All">("All");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [importing, setImporting] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ScreenshotRow | null>(null);

  const reloadData = useCallback(async () => {
    try {
      const [rows, cols, allRows] = await Promise.all([
        listScreenshots({
          query,
          category: selectedCategory,
          favoritesOnly,
        }),
        getCollectionCounts(),
        listScreenshots(),
      ]);
      setScreenshots(rows);
      setCollections(cols);
      setTotalCount(allRows.length);

      if (selectedItem) {
        const updated = allRows.find((r) => r.id === selectedItem.id) || null;
        setSelectedItem(updated);
      }
    } catch (err) {
      console.warn("Failed to load Den data:", err);
    }
  }, [query, selectedCategory, favoritesOnly, selectedItem]);

  useEffect(() => {
    reloadData();
  }, [query, selectedCategory, favoritesOnly]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (selectedItem) {
        setSelectedItem(null);
        return true;
      }
      if (activeTab !== "screenshots") {
        setActiveTab("screenshots");
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [selectedItem, activeTab]);

  const handleImport = async () => {
    if (importing) return;
    setImporting(true);
    try {
      const summary = await importSelectedScreenshots(() => {
        reloadData();
      });
      if (summary.permissionDenied) {
        Alert.alert(
          "Photo Access Needed",
          "Allow photo access so Den can read the screenshots you choose. Everything stays on your device."
        );
      } else if (summary.imported > 0 || summary.duplicatesSkipped > 0) {
        await reloadData();
        if (summary.duplicatesSkipped > 0 && summary.imported === 0) {
          Alert.alert("Already Imported", "All selected screenshots are already in Den.");
        }
      }
    } finally {
      setImporting(false);
    }
  };

  const handleToggleFavorite = async (item: ScreenshotRow) => {
    const next = item.is_favorite !== 1;
    await toggleScreenshotFavorite(item.id, next);
    await reloadData();
  };

  const handleChangeCategory = async (item: ScreenshotRow, category: CategoryName) => {
    await updateScreenshotCategory(item.id, category);
    await reloadData();
  };

  const handleRetryOcr = async (item: ScreenshotRow) => {
    await processScreenshotOcr(item);
    await reloadData();
  };

  const handleDelete = async (item: ScreenshotRow) => {
    await deleteScreenshotFromLibrary(item.id);
    setSelectedItem(null);
    await reloadData();
  };

  return (
    <View style={styles.root}>
      <View style={styles.content}>
        {selectedItem ? (
          <DetailScreen
            item={selectedItem}
            onBack={() => setSelectedItem(null)}
            onToggleFavorite={handleToggleFavorite}
            onChangeCategory={handleChangeCategory}
            onRetryOcr={handleRetryOcr}
            onDelete={handleDelete}
          />
        ) : activeTab === "screenshots" ? (
          <HomeScreen
            screenshots={screenshots}
            query={query}
            onChangeQuery={setQuery}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            favoritesOnly={favoritesOnly}
            onToggleFavoritesOnly={() => setFavoritesOnly((v) => !v)}
            importing={importing}
            onImport={handleImport}
            onOpenDetail={(item) => setSelectedItem(item)}
          />
        ) : activeTab === "collections" ? (
          <CollectionsScreen
            collections={collections}
            onSelectCollection={(cat) => {
              setSelectedCategory(cat);
              setActiveTab("screenshots");
            }}
          />
        ) : (
          <SettingsScreen
            totalCount={totalCount}
            onRetryAllOcr={() => retryPendingAndFailedOcr(() => reloadData())}
            onClearLibrary={async () => {
              await clearAllScreenshots();
              await reloadData();
            }}
          />
        )}
      </View>

      {!selectedItem && (
        <View
          style={[
            styles.bottomBar,
            { paddingBottom: Math.max(insets.bottom, 10) },
          ]}
        >
          <TouchableOpacity
            style={styles.tabBtn}
            onPress={() => {
              Haptics.selectionAsync();
              setActiveTab("screenshots");
            }}
            activeOpacity={0.75}
          >
            <ImageIcon
              size={21}
              color={activeTab === "screenshots" ? colors.text : colors.textDim}
              strokeWidth={activeTab === "screenshots" ? 2.2 : 1.8}
            />
            <Text
              style={[
                styles.tabLabel,
                activeTab === "screenshots" && styles.tabLabelActive,
              ]}
            >
              Screenshots
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.tabBtn}
            onPress={() => {
              Haptics.selectionAsync();
              setActiveTab("collections");
            }}
            activeOpacity={0.75}
          >
            <Folder
              size={21}
              color={activeTab === "collections" ? colors.text : colors.textDim}
              strokeWidth={activeTab === "collections" ? 2.2 : 1.8}
            />
            <Text
              style={[
                styles.tabLabel,
                activeTab === "collections" && styles.tabLabelActive,
              ]}
            >
              Collections
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.tabBtn}
            onPress={() => {
              Haptics.selectionAsync();
              setActiveTab("settings");
            }}
            activeOpacity={0.75}
          >
            <Settings
              size={21}
              color={activeTab === "settings" ? colors.text : colors.textDim}
              strokeWidth={activeTab === "settings" ? 2.2 : 1.8}
            />
            <Text
              style={[
                styles.tabLabel,
                activeTab === "settings" && styles.tabLabelActive,
              ]}
            >
              Settings
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {showSplash && <SplashIntro onFinish={() => setShowSplash(false)} />}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <DenApp />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    flex: 1,
  },
  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.bg,
    paddingTop: 10,
    paddingHorizontal: spacing.md,
  },
  tabBtn: {
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    minWidth: 80,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: "500",
    color: colors.textDim,
  },
  tabLabelActive: {
    color: colors.text,
    fontWeight: "600",
  },
});
