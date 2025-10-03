import React, { useEffect, useMemo, useState } from "react";
import { View, Text, ActivityIndicator, Switch, FlatList, TouchableOpacity, Linking, Platform, Alert } from "react-native";
import * as Location from "expo-location";
import { API } from "../AuthContext";
import { useNavigation } from "@react-navigation/native";

// Haversine (metros)
function distMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const toRad = (x: number) => (x * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function distLabel(m: number) {
  if (m < 1000) return `${Math.round(m)} m`;
  return `${(m / 1000).toFixed(1)} km`;
}

type Item = {
  id: string;
  titulo: string;
  descricao: string;
  status: "NOVA" | "EM_ATENDIMENTO" | "CONCLUIDA" | "NAO_CONCLUIDA";
  categoria: string;
  endereco: string;
  lat?: number | null;
  lng?: number | null;
};

async function openInMaps(lat: number, lng: number, title?: string) {
  const googleApp = `comgooglemaps://?q=${lat},${lng}`;
  const appleMaps = `http://maps.apple.com/?ll=${lat},${lng}${title ? `&q=${encodeURIComponent(title)}` : ""}`;
  const googleWeb = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

  try {
    if (Platform.OS === "ios") {
      const canG = await Linking.canOpenURL("comgooglemaps://");
      if (canG) return Linking.openURL(googleApp);
      return Linking.openURL(appleMaps);
    } else {
      const canG = await Linking.canOpenURL("geo:0,0?q=0,0");
      if (canG) return Linking.openURL(`geo:${lat},${lng}?q=${lat},${lng}`);
      return Linking.openURL(googleWeb);
    }
  } catch {
    Alert.alert("Aviso", "Não foi possível abrir o app de mapas.");
  }
}

export default function MapaSolicitacoes() {
  const nav = useNavigation<any>();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [onlyNear, setOnlyNear] = useState(true);
  const [myPos, setMyPos] = useState<{ lat: number; lng: number } | null>(null);

  // localização do usuário
  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === "granted") {
          const loc = await Location.getCurrentPositionAsync({});
          setMyPos({ lat: loc.coords.latitude, lng: loc.coords.longitude });
        } else {
          setMyPos(null);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // carregar solicitações
  async function load() {
    try {
      const res = await fetch(`${API}/solicitacoes`);
      const data = await res.json();
      setItems(data.items ?? []);
    } catch {
      // noop
    }
  }
  useEffect(() => {
    const unsub = nav.addListener("focus", load);
    load();
    return unsub;
  }, [nav]);

  // com distâncias
  const withDist = useMemo(() => {
    return items
      .map((it) => {
        let dist: number | null = null;
        if (myPos && it.lat != null && it.lng != null) {
          dist = distMeters(myPos, { lat: it.lat, lng: it.lng });
        }
        return { ...it, _dist: dist };
      })
      .sort((a, b) => {
        if (a._dist == null && b._dist == null) return 0;
        if (a._dist == null) return 1;
        if (b._dist == null) return -1;
        return a._dist - b._dist;
      });
  }, [items, myPos]);

  const filtered = useMemo(() => {
    if (!onlyNear || !myPos) return withDist;
    return withDist.filter((it) => it._dist != null && it._dist <= 2000);
  }, [withDist, onlyNear, myPos]);

  if (loading && items.length === 0) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator />
        <Text style={{ marginTop: 8 }}>Carregando…</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, padding: 12 }}>
      <View
        style={{
          backgroundColor: "#fff",
          borderRadius: 12,
          padding: 12,
          borderWidth: 1,
          borderColor: "#eee",
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 8,
        }}
      >
        <Text style={{ fontWeight: "600" }}>Só próximas (≤ 2 km)</Text>
        <Switch value={onlyNear} onValueChange={setOnlyNear} />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => (
          <View
            style={{
              backgroundColor: "#fff",
              borderRadius: 12,
              padding: 12,
              borderWidth: 1,
              borderColor: "#eee",
              marginBottom: 8
            }}
          >
            <TouchableOpacity onPress={() => nav.navigate("Lista", { screen: "Detalhe", params: { id: item.id } })}>
              <Text style={{ fontWeight: "700", fontSize: 16 }}>{item.titulo}</Text>
              <Text style={{ color: "#555", marginVertical: 4 }} numberOfLines={2}>
                {item.descricao}
              </Text>
              <Text style={{ color: "#666" }}>Endereço: {item.endereco || "—"}</Text>
              {item._dist != null && (
                <Text style={{ color: "#666" }}>Distância: {distLabel(item._dist)}</Text>
              )}
            </TouchableOpacity>

            {item.lat != null && item.lng != null && (
              <View style={{ flexDirection: "row", justifyContent: "flex-end", marginTop: 8 }}>
                <TouchableOpacity
                  onPress={() => openInMaps(item.lat!, item.lng!, item.titulo)}
                  style={{ paddingVertical: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: "#ddd", borderRadius: 8 }}
                >
                  <Text>Abrir no Mapas</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
        ListEmptyComponent={<Text style={{ textAlign: "center", color: "#777", marginTop: 20 }}>Nenhuma solicitação.</Text>}
      />
    </View>
  );
}