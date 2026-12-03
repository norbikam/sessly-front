import * as ImagePicker from 'expo-image-picker';

type Options = ImagePicker.ImagePickerOptions;

/**
 * System photo picker. Does not call requestMediaLibraryPermissionsAsync,
 * which would ask for gallery-wide READ_MEDIA_IMAGES / photo-library access.
 * Android Photo Picker and iOS PHPicker return only the chosen file.
 */
export async function pickLibraryImage(options: Options = {}) {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    ...options,
  });
  if (result.canceled || !result.assets?.[0]) return null;
  return result.assets[0];
}
