import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import * as Crypto from "expo-crypto";
import {
  existsByHash,
  insertScreenshot,
  listFailedOrPendingScreenshots,
  ScreenshotRow,
  updateScreenshotOcr,
} from "../db/database";
import { categorizeText } from "./categorizer";
import { extractTextFromImage } from "./ocr";

export interface ImportSummary {
  imported: number;
  duplicatesSkipped: number;
  permissionDenied: boolean;
}

async function computeAssetHash(uri: string, fallbackKey: string): Promise<string> {
  try {
    const thumb = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: 320 } }],
      { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG, base64: true }
    );
    if (thumb.base64) {
      const hash = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        thumb.base64
      );
      return hash;
    }
  } catch {}
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, fallbackKey);
}

async function createThumbnail(uri: string): Promise<string> {
  try {
    const res = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: 480 } }],
      { compress: 0.78, format: ImageManipulator.SaveFormat.JPEG }
    );
    return res.uri;
  } catch {
    return uri;
  }
}

export async function processScreenshotOcr(row: ScreenshotRow): Promise<void> {
  await updateScreenshotOcr(row.id, row.extracted_text, row.category, "processing");
  try {
    let text = "";
    try {
      text = await extractTextFromImage(row.asset_uri);
    } catch {
      if (row.thumbnail_uri && row.thumbnail_uri !== row.asset_uri) {
        text = await extractTextFromImage(row.thumbnail_uri);
      } else {
        throw new Error("OCR failed");
      }
    }
    const category = categorizeText(text);
    await updateScreenshotOcr(row.id, text, category, "completed");
  } catch {
    await updateScreenshotOcr(row.id, row.extracted_text, row.category, "failed");
  }
}

export async function importSelectedScreenshots(
  onProgress?: () => void
): Promise<ImportSummary> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    return { imported: 0, duplicatesSkipped: 0, permissionDenied: true };
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsMultipleSelection: true,
    quality: 1,
    selectionLimit: 50,
  });

  if (result.canceled || !result.assets?.length) {
    return { imported: 0, duplicatesSkipped: 0, permissionDenied: false };
  }

  let imported = 0;
  let duplicatesSkipped = 0;
  const newlyAdded: ScreenshotRow[] = [];

  for (const asset of result.assets) {
    const fallbackKey = `${asset.fileName || ""}_${asset.fileSize || 0}_${asset.width}x${asset.height}`;
    const hash = await computeAssetHash(asset.uri, fallbackKey);
    if (await existsByHash(hash)) {
      duplicatesSkipped += 1;
      continue;
    }

    const thumbUri = await createThumbnail(asset.uri);
    const now = Date.now();
    const row: ScreenshotRow = {
      id: `ss_${now}_${Math.random().toString(36).slice(2, 8)}`,
      asset_uri: asset.uri,
      thumbnail_uri: thumbUri,
      content_hash: hash,
      extracted_text: "",
      category: "Others",
      created_at: now,
      imported_at: now,
      is_favorite: 0,
      processing_status: "pending",
    };

    await insertScreenshot(row);
    newlyAdded.push(row);
    imported += 1;
  }

  if (onProgress) onProgress();

  // Process OCR sequentially in small batches so UI remains smooth
  for (const row of newlyAdded) {
    await processScreenshotOcr(row);
    if (onProgress) onProgress();
  }

  return { imported, duplicatesSkipped, permissionDenied: false };
}

export async function retryPendingAndFailedOcr(
  onProgress?: () => void
): Promise<number> {
  const items = await listFailedOrPendingScreenshots();
  for (const item of items) {
    await processScreenshotOcr(item);
    if (onProgress) onProgress();
  }
  return items.length;
}
