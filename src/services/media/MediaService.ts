import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { v4 as uuidv4 } from 'uuid';

const IMAGES_DIR = `${(FileSystem as any).documentDirectory ?? ''}images/`;

export type LocalImage = {
  uri: string;
  name: string;
  mimeType: string;
};

/**
 * Ensures the image directory exists.
 */
async function ensureDirExists() {
  const dirInfo = await FileSystem.getInfoAsync(IMAGES_DIR);
  if (!dirInfo.isDirectory) {
    await FileSystem.makeDirectoryAsync(IMAGES_DIR, { intermediates: true });
  }
}

/**
 * Picks an image from the device's library or camera.
 */
export async function pickAndSaveImage(): Promise<LocalImage | null> {
  await ensureDirExists();
  const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
  const { status: mediaLibraryStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (cameraStatus !== 'granted' && mediaLibraryStatus !== 'granted') {
    console.warn('Permissions not granted for camera or media library');
    return null;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    allowsEditing: true,
    aspect: [4, 3],
    quality: 0.8,
  });

  if (result.canceled) {
    return null;
  }

  const asset = result.assets[0];
  const fileName = `${uuidv4()}.${asset.uri.split('.').pop()}`;
  const newUri = IMAGES_DIR + fileName;

  await FileSystem.copyAsync({
    from: asset.uri,
    to: newUri,
  });

  return {
    uri: newUri,
    name: fileName,
    mimeType: asset.mimeType || 'image/jpeg',
  };
}

/**
 * Deletes a locally stored image.
 */
export async function deleteImage(uri: string): Promise<void> {
  await ensureDirExists();
  const fileInfo = await FileSystem.getInfoAsync(uri);
  if (fileInfo.exists) {
    await FileSystem.deleteAsync(uri);
  }
}

/**
 * Gets the URI for an image name.
 */
export function getLocalImageUri(imageName: string): string {
  return IMAGES_DIR + imageName;
}

/**
 * Retrieves all locally stored images.
 */
export async function getAllLocalImages(): Promise<LocalImage[]> {
  await ensureDirExists();
  const files = await FileSystem.readDirectoryAsync(IMAGES_DIR);
  const images: LocalImage[] = [];
  for (const file of files) {
    const uri = IMAGES_DIR + file;
    const info = await FileSystem.getInfoAsync(uri);
    if (info.exists && !info.isDirectory) {
      const mimeType = file.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
      images.push({ uri, name: file, mimeType });
    }
  }
  return images;
}
