import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

// Takes or picks a cover photo and shrinks it. Returns null if they cancel.
export async function pickCover(from: "camera" | "library"): Promise<string | null> {
  if (from === "camera") {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) throw new Error("Camera access is off. Allow it for this app in your phone's Settings.");
  }
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 1, allowsEditing: true, aspect: [2, 3] };
  const shot = await (from === "camera" ? ImagePicker.launchCameraAsync(options) : ImagePicker.launchImageLibraryAsync(options));
  const asset = shot.canceled ? null : shot.assets[0];
  if (!asset) return null;
  const tall = asset.height >= asset.width;
  const image = await ImageManipulator.manipulate(asset.uri)
    .resize(tall ? { height: Math.min(800, asset.height) } : { width: Math.min(800, asset.width) })
    .renderAsync();
  const { base64 } = await image.saveAsync({ base64: true, compress: 0.85, format: SaveFormat.JPEG });
  if (!base64) throw new Error("That photo couldn't be read");
  return `data:image/jpeg;base64,${base64}`;
}
