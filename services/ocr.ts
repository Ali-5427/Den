export async function extractTextFromImage(uri: string): Promise<string> {
  try {
    // Dynamic require so UI/TypeScript compiles cleanly even in environments without native ML Kit linked
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const TextRecognition = require("@react-native-ml-kit/text-recognition").default;
    if (!TextRecognition || typeof TextRecognition.recognize !== "function") {
      return "";
    }
    const result = await TextRecognition.recognize(uri);
    return (result?.text || "").trim();
  } catch (err) {
    throw new Error(err instanceof Error ? err.message : "On-device OCR failed");
  }
}
