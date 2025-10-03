// mobile/src/screens/DetalheSolicitacao.tsx
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Image, ScrollView, View, Alert } from "react-native";
import { Card, Screen, StatusBadge, Subtitle, Title, useTheme, Button } from "../ui";
import { useNavigation, useRoute } from "@react-navigation/native";
import { API_BASE } from "../config";
import { useAuth } from "../auth";

type StatusT = "NOVA" | "EM_ATENDIMENTO" | "CONCLUIDA" | "NAO_CONCLUIDA";
type CategoriaT = "RISCO_ELETRICO" | "DANO_PATRIMONIO" | "RISCO_QUEDAS" | "OUTROS";

type Evento = {
  id: string;
  tipo: string;
  mensagem?: string;
  criadoEm?: string;
  autor?: { id: string; nome: string };
};

type Solicitacao = {
  id: string;
  titulo?: string;
  descricao?: string;
  categoria?: CategoriaT;
  endereco?: string;
  status: StatusT;
  autor?: { id: string; nome: string };
  criadoEm?: string;
  fotos?: string[];
  imagens?: string[];
  eventos?: Evento[];
};

const categoriaLabel = (c?: CategoriaT) =>
  c === "RISCO_ELETRICO" ? "Risco Elétrico" :
  c === "DANO_PATRIMONIO" ? "Dano ao Patrimônio" :
  c === "RISCO_QUEDAS" ? "Risco de Quedas" :
  c === "OUTROS" ? "Outros" : undefined;

export default function DetalheSolicitacao() {
  const c = useTheme();
  const nav = useNavigation<any>();
  const { params } = useRoute<any>();
  const { session } = useAuth();
  const id: string = params?.id;

  const [item, setItem] = useState<Solicitacao | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    if (!id || !session?.accessToken) return;
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/solicitacoes/${id}`, {
        headers: { Authorization: `Bearer ${session.accessToken}` },
      });
      const json = await res.json();
      setItem((json?.data ?? json) as Solicitacao);
    } catch (e) {
      if (__DEV__) console.warn(e);
      setItem(null);
    } finally {
      setLoading(false);
    }
  }, [id, session?.accessToken]);

  useEffect(() => { load(); }, [load]);

  const fotos = useMemo(() => {
    const arr = (item?.fotos ?? item?.imagens ?? []).filter(Boolean);
    return Array.isArray(arr) ? arr : [];
  }, [item]);

  const canDelete = useMemo(() => {
    if (!item || !session?.user?.id) return false;
    return item.autor?.id === session.user.id; // ou || session.user.role === "ADMIN"
  }, [item, session?.user?.id]);

  async function handleDelete() {
    if (!id || !session?.accessToken) return;
    Alert.alert(
      "Excluir solicitação",
      "Tem certeza que deseja excluir esta solicitação? Esta ação não pode ser desfeita.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Excluir",
          style: "destructive",
          onPress: async () => {
            try {
              setDeleting(true);
              const res = await fetch(`${API_BASE}/solicitacoes/${id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${session.accessToken}` },
              });
              if (!res.ok) {
                const t = await res.text().catch(() => "");
                throw new Error(t || `HTTP ${res.status}`);
              }
              Alert.alert("Pronto", "Solicitação excluída.");
              nav.goBack(); // ao voltar, a lista pode fazer pull-to-refresh
            } catch (e: any) {
              if (__DEV__) console.warn(e);
              Alert.alert("Erro", "Não foi possível excluir.");
            } finally {
              setDeleting(false);
            }
          },
        },
      ]
    );
  }

  if (loading && !item) {
    return (
      <Screen style={{ alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={c.primary} />
        <Subtitle style={{ marginTop: 12 }}>Carregando solicitação...</Subtitle>
      </Screen>
    );
  }

  if (!item) {
    return (
      <Screen style={{ alignItems: "center", justifyContent: "center" }}>
        <Subtitle>Não foi possível carregar esta solicitação.</Subtitle>
      </Screen>
    );
  }

  const titulo = categoriaLabel(item.categoria) || item.titulo || "Solicitação";

  return (
    <Screen>
      <Card style={{ marginBottom: 14 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Title style={{ fontSize: 24 }}>{titulo}</Title>
          <StatusBadge status={item.status} />
        </View>

        {!!item.descricao && <Subtitle style={{ marginTop: 10 }}>{item.descricao}</Subtitle>}

        <View style={{ marginTop: 14 }}>
          <Row label="Categoria" value={categoriaLabel(item.categoria) ?? "—"} />
          <Row label="Endereço" value={item.endereco ?? "—"} />
          <Row label="Autor" value={item.autor?.nome ?? "—"} />
          <Row label="Criado em" value={formatDate(item.criadoEm)} />
        </View>
      </Card>

      {fotos.length > 0 && (
        <Card style={{ marginBottom: 14 }}>
          <Title style={{ fontSize: 18, marginBottom: 10 }}>Imagens</Title>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {fotos.map((uri, idx) => (
              <Image
                key={idx}
                source={{ uri }}
                style={{
                  width: 160,
                  height: 120,
                  borderRadius: 12,
                  marginRight: 10,
                  borderWidth: 1,
                  borderColor: c.border,
                  backgroundColor: c.card,
                }}
              />
            ))}
          </ScrollView>
        </Card>
      )}

      <Card style={{ marginBottom: 14 }}>
        <Title style={{ fontSize: 18, marginBottom: 10 }}>Timeline</Title>
        <FlatList
          data={item.eventos ?? []}
          keyExtractor={(e) => e.id}
          ListEmptyComponent={<Subtitle>Sem eventos ainda.</Subtitle>}
          renderItem={({ item: ev }) => (
            <View style={{ paddingVertical: 10, borderTopWidth: 1, borderColor: c.border }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Subtitle style={{ color: c.text, fontWeight: "700" }}>{formatTipo(ev.tipo)}</Subtitle>
                <Subtitle>{formatDate(ev.criadoEm)}</Subtitle>
              </View>
              {!!(ev as any).descricao && <Subtitle style={{ marginTop: 6 }}>{(ev as any).descricao}</Subtitle>}
              {!!ev.autor?.nome && <Subtitle style={{ marginTop: 4 }}>por {ev.autor.nome}</Subtitle>}
            </View>
          )}
        />
      </Card>

      {canDelete && (
        <Button
          onPress={handleDelete}
          disabled={deleting}
          style={{
            marginTop: 8,
            backgroundColor: "#d14545",
            borderColor: "#d14545",
          }}
        >
          {deleting ? "Excluindo..." : "Excluir solicitação"}
        </Button>
      )}
    </Screen>
  );
}

function Row({ label, value }: { label: string; value?: string }) {
  return (
    <View style={{ marginBottom: 6 }}>
      <Subtitle>
        <Subtitle style={{ fontFamily: "Menlo", color: "#A5AAB2" }}>{label}:</Subtitle> {value ?? "—"}
      </Subtitle>
    </View>
  );
}

function formatDate(iso?: string) {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    const dd = d.toLocaleDateString();
    const hh = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    return `${dd} ${hh}`;
  } catch {
    return iso;
  }
}

function formatTipo(t?: string) {
  if (!t) return "Evento";
  return t.replace(/_/g, " ").toLowerCase().replace(/^\w/, (m) => m.toUpperCase());
}