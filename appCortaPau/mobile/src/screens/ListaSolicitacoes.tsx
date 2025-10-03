// mobile/src/screens/ListaSolicitacoes.tsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Alert, FlatList, View, Text } from "react-native";
import { Button, Card, Screen, StatusBadge, Subtitle, Title, useTheme } from "../ui";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { useAuth } from "../auth";
import { API_BASE } from "../config";

// Tipos
type StatusT = "NOVA" | "EM_ATENDIMENTO" | "CONCLUIDA" | "NAO_CONCLUIDA";
type CategoriaT = "RISCO_ELETRICO" | "DANO_PATRIMONIO" | "RISCO_QUEDAS" | "OUTROS";

type Sol = {
  id: string;
  titulo?: string;
  descricao?: string;
  endereco?: string;
  status: StatusT;
  categoria?: CategoriaT;
  autorId?: string;
  lat?: number | null;
  lng?: number | null;
};

type TabK = "MINHAS" | "PROXIMAS" | "TODAS";

// helpers
const categoriaLabel = (c?: CategoriaT) =>
  c === "RISCO_ELETRICO" ? "Risco Elétrico" :
  c === "DANO_PATRIMONIO" ? "Dano ao Patrimônio" :
  c === "RISCO_QUEDAS" ? "Risco de Quedas" :
  c === "OUTROS" ? "Outros" : "Solicitação";

function haversineKm(a: {lat: number; lng: number}, b: {lat: number; lng: number}) {
  const toRad = (x: number) => (x * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s1 = Math.sin(dLat / 2) ** 2 +
             Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s1));
}

// tenta usar expo-location, mas não explode se não estiver instalado
async function getCurrentPosition(): Promise<{lat: number; lng: number} | null> {
  try {
    // import dinâmico evita falha de bundle se o pacote não estiver instalado ainda
    const Location: any = await import("expo-location").catch(() => null);
    if (!Location) return null;

    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return null;

    const pos = await Location.getCurrentPositionAsync({});
    return { lat: pos.coords.latitude, lng: pos.coords.longitude };
  } catch {
    return null;
  }
}

export default function ListaSolicitacoes() {
  const c = useTheme();
  const nav = useNavigation<any>();
  const { session } = useAuth();

  const [tab, setTab] = useState<TabK>("MINHAS");
  const [data, setData] = useState<Sol[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [geo, setGeo] = useState<{lat: number; lng: number} | null>(null);
  const askedGeoRef = useRef(false);

  // Carregar da API
  async function fetchData() {
    if (!session?.accessToken) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/solicitacoes`, {
        headers: { Authorization: `Bearer ${session.accessToken}` },
      });
      if (!res.ok) {
        const t = await res.text().catch(() => "");
        throw new Error(t || `HTTP ${res.status}`);
      }
      const json = await res.json();
      const arr: Sol[] =
        Array.isArray(json?.items) ? json.items :
        Array.isArray(json?.data)  ? json.data  :
        Array.isArray(json)        ? json       : [];
      setData(arr);
    } catch (e) {
      if (__DEV__) console.warn(e);
      Alert.alert("Erro", "Falha ao carregar solicitações.");
      setData([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchData(); /* eslint-disable-next-line */ }, [session?.accessToken]);

  // Recarrega automaticamente ao voltar para esta tela
  useFocusEffect(
    React.useCallback(() => {
      fetchData();
    }, [session?.accessToken])
  );

  // Ao trocar para "Próximas", tenta pegar geolocalização 1x
  useEffect(() => {
    if (tab !== "PROXIMAS") return;
    if (askedGeoRef.current) return;
    askedGeoRef.current = true;
    (async () => {
      const pos = await getCurrentPosition();
      setGeo(pos);
    })();
  }, [tab]);

  const userId = session?.user.id;

  // Filtragem por aba
  const list = useMemo(() => {
    if (!Array.isArray(data)) return [];

    if (tab === "TODAS") return data;

    if (tab === "MINHAS") {
      return data.filter(s => s.autorId === userId);
    }

    // PRÓXIMAS
    if (tab === "PROXIMAS") {
      // sem geo -> mostra todas (evita lista vazia) mas não mistura nas outras abas
      if (!geo) return data;

      const withDistance = data
        .filter(s => typeof s.lat === "number" && typeof s.lng === "number")
        .map(s => ({
          ...s,
          _distanceKm: haversineKm(geo, { lat: s.lat as number, lng: s.lng as number }),
        }))
        .sort((a, b) => (a._distanceKm! - b._distanceKm!));

      // Se quiser limitar por raio, descomente:
      // const NEAR_RADIUS_KM = 50;
      // return withDistance.filter(s => (s._distanceKm ?? Infinity) <= NEAR_RADIUS_KM);

      return withDistance;
    }

    return data;
  }, [data, tab, userId, geo]);

  function openDetails(id: string) {
    nav.navigate("DetalheSolicitacao", { id });
  }

  const TabButton = ({
    active, title, onPress,
  }: { active: boolean; title: string; onPress: () => void }) => (
    <Button
      variant="outline"
      onPress={onPress}
      style={{
        marginRight: 8,
        backgroundColor: active ? c.primary : "transparent",
        borderColor: active ? c.primary : c.border,
      }}
    >
      {title}
    </Button>
  );

  const Item = ({ item }: { item: Sol & { _distanceKm?: number } }) => (
    <Card style={{ marginBottom: 14 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Title style={{ fontSize: 20 }}>{categoriaLabel(item.categoria)}</Title>
        <StatusBadge status={item.status} />
      </View>

      {!!item.descricao && <Subtitle style={{ marginTop: 6 }}>{item.descricao}</Subtitle>}
      {!!item.endereco && <Subtitle style={{ marginTop: 6 }}>Endereço: {item.endereco}</Subtitle>}

      {tab === "PROXIMAS" && typeof item._distanceKm === "number" && (
        <Subtitle style={{ marginTop: 6 }}>
          Distância: {item._distanceKm < 1 ? `${(item._distanceKm * 1000).toFixed(0)} m` : `${item._distanceKm.toFixed(1)} km`}
        </Subtitle>
      )}

      <Button
        variant="outline"
        style={{ marginTop: 12, alignSelf: "flex-end" }}
        onPress={() => openDetails(item.id)}
      >
        Ver detalhes
      </Button>
    </Card>
  );

  return (
    <Screen>
      <Title style={{ marginBottom: 12 }}>Solicitações</Title>

      <View style={{ flexDirection: "row", marginBottom: 12 }}>
        <TabButton active={tab === "MINHAS"}   title="Minhas"   onPress={() => setTab("MINHAS")} />
        <TabButton active={tab === "PROXIMAS"} title="Próximas" onPress={() => setTab("PROXIMAS")} />
        <TabButton active={tab === "TODAS"}    title="Todas"    onPress={() => setTab("TODAS")} />
      </View>

      {tab === "PROXIMAS" && !geo && (
        <Subtitle style={{ marginBottom: 10 }}>
          Não foi possível obter sua localização. Mostrando todas ordenadas por data.
        </Subtitle>
      )}

      <FlatList
        data={list as any[]}
        keyExtractor={(x) => x.id}
        renderItem={({ item }) => <Item item={item} />}
        refreshing={refreshing || loading}
        onRefresh={async () => {
          setRefreshing(true);
          await fetchData();
          setRefreshing(false);
        }}
        ListEmptyComponent={
          !loading ? (
            <Subtitle style={{ marginTop: 12 }}>
              Nenhuma solicitação encontrada nesta categoria.
            </Subtitle>
          ) : null
        }
        contentContainerStyle={{ paddingBottom: 24 }}
      />
    </Screen>
  );
}
