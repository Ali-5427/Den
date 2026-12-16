# Den

**Minimal · Local-first · Private**

Den is a lightweight, offline-first screenshot organizer for Android and iOS. Import screenshots from your device, extract text on-device with ML Kit OCR, automatically organize them into collections, and search instantly—without accounts, cloud uploads, or subscriptions.

## Features

- **100% On-Device & Private:** Zero cloud uploads, zero accounts, zero external AI APIs.
- **On-Device OCR:** Extracts text from screenshots locally using Google ML Kit Text Recognition.
- **Instant Offline Search:** Full-text search powered by SQLite FTS5 across extracted text and categories.
- **Automatic Collections:** Organizes screenshots into *Work & Business*, *Receipts*, *Conversations*, *Travel & Places*, *Products*, *Ideas & Inspiration*, and *Others* using local keyword rules.
- **Duplicate Prevention:** SHA-256 content hashing prevents importing the same screenshot twice.
- **Safe Library Management:** Removing an item from Den never deletes your original phone photo.

## Download (Android APK)

Download the latest release APK directly from [Releases](https://github.com/Ali-5427/Den/releases/latest/download/Den.apk).

## Tech Stack

- **Framework:** React Native + Expo (TypeScript)
- **Database & Search:** `expo-sqlite` (WAL + FTS5)
- **On-Device OCR:** `@react-native-ml-kit/text-recognition`
- **Media & Utilities:** `expo-image-picker`, `expo-image-manipulator`, `expo-crypto`, `expo-sharing`, `expo-clipboard`

## Local Development

```bash
npm install
npx expo prebuild --platform android
npx expo run:android
```
