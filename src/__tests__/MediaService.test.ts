import { getLocalImageUri } from '../services/media/MediaService';
import * as FileSystem from 'expo-file-system';

describe('MediaService', () => {
  it('should return the correct local image URI', () => {
    const imageName = 'test-image.jpg';
    const expectedUri = `${FileSystem.documentDirectory ?? ''}images/${imageName}`;
    expect(getLocalImageUri(imageName)).toBe(expectedUri);
  });
});
