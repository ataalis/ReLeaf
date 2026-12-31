import { View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { radius } from "@/theme";

// Tek konumu gösteren küçük, dokunulamayan harita. Sayfa kaydırmasını engellemez.
export function LocationPreview({ latitude, longitude }: { latitude: number; longitude: number }) {
  const center = { latitude, longitude };
  return (
    <View pointerEvents="none" style={{ height: 140, borderRadius: radius.md, overflow: "hidden" }}>
      <MapView
        style={{ flex: 1 }}
        // Android'de haritayı hafif bir görüntü olarak çizer
        liteMode
        userInterfaceStyle="light"
        region={{ ...center, latitudeDelta: 0.004, longitudeDelta: 0.004 }}
      >
        <Marker coordinate={center} />
      </MapView>
    </View>
  );
}
