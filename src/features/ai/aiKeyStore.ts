import * as SecureStore from "expo-secure-store";

const KEY = "smartcart.gemini.apiKey";

export async function getGeminiKey() {
  return SecureStore.getItemAsync(KEY);
}

export async function setGeminiKey(value: string) {
  await SecureStore.setItemAsync(KEY, value);
}

export async function deleteGeminiKey() {
  await SecureStore.deleteItemAsync(KEY);
}
