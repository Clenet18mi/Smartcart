import * as CryptoJS from "crypto-js";

export function encryptJson(payload: unknown, passphrase: string) {
  return CryptoJS.AES.encrypt(JSON.stringify(payload), passphrase).toString();
}

export function decryptJson(cipherText: string, passphrase: string) {
  const bytes = CryptoJS.AES.decrypt(cipherText, passphrase);
  const plain = bytes.toString(CryptoJS.enc.Utf8);
  return JSON.parse(plain);
}
