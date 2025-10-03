// mobile/src/screens/MapPickerModal.tsx
import React, { useMemo, useRef, useState } from "react";
import { View } from "react-native";
import { WebView } from "react-native-webview";
import { Button, Screen, Subtitle, Title, useTheme } from "../ui";

type Props = { route: any; navigation: any };

export default function MapPickerModal({ route, navigation }: Props) {
  const c = useTheme();
  const initial = route?.params?.initial ?? { lat: -23.5505, lng: -46.6333 };
  const onPick = route?.params?.onPick as ((p: { lat: number; lng: number }) => void) | undefined;

  const [picked, setPicked] = useState<{ lat: number; lng: number } | null>(null);
  const webref = useRef<WebView>(null);

  const html = useMemo(
    () => `
<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<style>html,body,#map{height:100%;margin:0} .leaflet-container{background:#0E0F13}</style>
</head><body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
 var map = L.map('map',{zoomControl:true}).setView([${initial.lat}, ${initial.lng}], 14);
 L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OSM'}).addTo(map);
 var marker;
 function setMarker(latlng){
   if(marker){ map.removeLayer(marker); }
   marker = L.marker(latlng).addTo(map);
   window.ReactNativeWebView.postMessage(JSON.stringify({type:'selected', lat: latlng.lat, lng: latlng.lng}));
 }
 map.on('click', function(e){ setMarker(e.latlng); });
</script>
</body></html>`,
    [initial.lat, initial.lng]
  );

  return (
    <Screen style={{ padding: 0 }}>
      <View style={{ padding: 16 }}>
        <Title>Definir no mapa</Title>
        <Subtitle>Toque no mapa para escolher o ponto.</Subtitle>
      </View>
      <View style={{ flex: 1, borderTopWidth: 1, borderColor: c.border }}>
        <WebView
          ref={webref}
          originWhitelist={["*"]}
          source={{ html }}
          onMessage={(e) => {
            try {
              const data = JSON.parse(e.nativeEvent.data);
              if (data?.type === "selected") setPicked({ lat: data.lat, lng: data.lng });
            } catch {}
          }}
          style={{ backgroundColor: c.bg }}
        />
      </View>
      <View style={{ padding: 16 }}>
        <Button disabled={!picked} onPress={() => { if (picked && onPick) onPick(picked); navigation.goBack(); }}>
          Confirmar ponto
        </Button>
      </View>
    </Screen>
  );
}