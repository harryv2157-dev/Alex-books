import { CameraView, useCameraPermissions } from "expo-camera";
import { router } from "expo-router";
import { useRef } from "react";
import { Linking, View } from "react-native";
import { Button, Page, T } from "../src/ui";

export default function Scan() {
  const [permission, request] = useCameraPermissions();
  const found = useRef(false);
  if (!permission?.granted) {
    const blocked = permission && !permission.canAskAgain;
    return (
      <Page>
        <T>The camera reads the barcode on the back of the book, so you don’t have to type.</T>
        <Button label={blocked ? "Open Settings" : "Use the camera"} tone="primary" onPress={() => (blocked ? Linking.openSettings() : request())} />
      </Page>
    );
  }
  return (
    <View style={{ flex: 1 }}>
      <CameraView
        style={{ flex: 1 }}
        barcodeScannerSettings={{ barcodeTypes: ["ean13"] }}
        onBarcodeScanned={({ data }) => {
          if (found.current || !/^97[89]\d{10}$/.test(data)) return;
          found.current = true;
          router.dismissTo({ pathname: "/add", params: { isbn: data } });
        }}
      />
      <T style={{ position: "absolute", bottom: 60, left: 24, right: 24, textAlign: "center" }}>Point at the barcode on the back cover</T>
    </View>
  );
}
