import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

import { encryptJson, decryptJson } from "./exportImport";

export async function shareEncryptedBackup(data: unknown, passphrase: string) {
  const fileUri = `${FileSystem.documentDirectory ?? FileSystem.cacheDirectory}smartcart-backup.json.enc`;
  await FileSystem.writeAsStringAsync(fileUri, encryptJson(data, passphrase), { encoding: FileSystem.EncodingType.UTF8 });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(fileUri);
  }
  return fileUri;
}

export async function pickEncryptedBackup(passphrase: string) {
  const result = await DocumentPicker.getDocumentAsync({ type: "application/octet-stream", copyToCacheDirectory: true });
  if (result.canceled) return null;
  const file = result.assets[0];
  const content = await FileSystem.readAsStringAsync(file.uri, { encoding: FileSystem.EncodingType.UTF8 });
  return decryptJson(content, passphrase);
}
