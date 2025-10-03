// mobile/src/screens/AtenderSolicitacoes.tsx
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, FlatList, Modal, Pressable, Text, TouchableOpacity, View } from "react-native";
import { Button, Card, Input, Screen, StatusBadge, Subtitle, Title, useTheme } from "../ui";
import { useNavigation } from "@react-navigation/native";
import { useAuth } from "../auth";
import { API_BASE } from "../config";

type StatusT = "NOVA" | "EM_ATENDIMENTO" | "CONCLUIDA" | "NAO_CONCLUIDA";
type CategoriaT = "RISCO_ELETRICO" | "DANO_PATRIMONIO" | "RISCO_QUEDAS" | "OUTROS";

const STATUS_OPTS: { label: string; value: StatusT }[] = [
  { label: "Nova", value: "NOVA" },
  { label: "Em atendimento", value: "EM_ATENDIMENTO" },
  { label: "Concluída", value: "CONCLUIDA" },
  { label: "Não concluída", value: "NAO_CONCLUIDA" },
];

const CAT_OPTS: { label: string; value: CategoriaT }[] = [
  { label: "Risco Elétrico", value: "RISCO_ELETRICO" },
  { label: "Dano ao Patrimônio", value: "DANO_PATRIMONIO" },
  { label: "Risco de Quedas", value: "RISCO_QUEDAS" },
  { label: "Outros", value: "OUTROS" },
];

type Solicitacao = {
  id: string;
  titulo?: string;
  descricao?: string;
  categoria?: CategoriaT;
  endereco?: string;
  status: StatusT;
  autorId?: string;
};

function useDropdown<T extends string>(
  options: { label: string; value: T }[],
): {
  value: T | null;
  setValue: (v: T | null) => void;
  button: React.ReactNode;
  modal: React.ReactNode;
} {
  const c = useTheme();
  const [value, setValue] = useState<T | null>(null);
  const [open, setOpen] = useState(false);

  const currentLabel = useMemo(
    () => options.find((o) => o.value === value)?.label ?? "Qualquer",
    [options, value],
  );

  const button = (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => setOpen(true)}
      style={{
        borderWidth: 1,
        borderColor: c.border,
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 12,
        backgroundColor: "transparent",
      }}
    >
      <Text style={{ color: value ? c.text : c.sub, fontSize: 16 }}>{currentLabel}</Text>
    </TouchableOpacity>
  );

  const modal = (
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
      <Pressable
        style={{ flex: 1, backgroundColor: "#0009", justifyContent: "center", padding: 24 }}
        onPress={() => setOpen(false)}
      >
        <View
          style={{
            backgroundColor: c.card,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.border,
            overflow: "hidden",
          }}
        >
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              setValue(null);
              setOpen(false);
            }}
            style={{ paddingVertical: 14, paddingHorizontal: 16 }}
          >
            <Text style={{ color: c.sub, fontSize: 16 }}>Qualquer</Text>
          </TouchableOpacity>

          {options.map((opt, i) => (
            <TouchableOpacity
              key={opt.value}
              activeOpacity={0.8}
              onPress={() => {
                setValue(opt.value);
                setOpen(false);
              }}
              style={{
                paddingVertical: 14,
                paddingHorizontal: 16,
                borderTopWidth: 1,
                borderColor: c.border,
              }}
            >
              <Text
                style={{
                  color: c.text,
                  fontSize: 16,
                  fontWeight: value === opt.value ? "700" : "500",
                }}
              >
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </Pressable>
    </Modal>
  );

  return { value, setValue, button, modal };
}

export default function AtenderSolicitacoes() {
  const c = useTheme();
  const nav = useNavigation<any>();
  const { session } = useAuth();
  const isOperario = session?.user?.role === "OPERARIO" || session?.user?.role === "ADMIN";

  const status = useDropdown<StatusT>(STATUS_OPTS);
  const categoria = useDropdown<CategoriaT>(CAT_OPTS);

  const [query, setQuery] = useState(""); // futuro: busca textual (servidor ou cliente)
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<Solicitacao[]>([]);

  const fetchList = useCallback(async () => {
    try {
      setLoading(true);

      const qs = new URLSearchParams();
      if (status.value) qs.set("status", status.value);
      if (categoria.value) qs.set("categoria", categoria.value);

      const res = await fetch(`${API_BASE}/solicitacoes?${qs.toString()}`, {
        headers: session?.accessToken ? { Authorization: `Bearer ${session.accessToken}` } : undefined,
      });

      if (!res.ok) {
        const txt = await res.text().catch(() => "");
        throw new Error(txt || `HTTP ${res.status}`);
      }

      const json = await res.json();
      const arr = Array.isArray(json?.items) ? json.items : Array.isArray(json) ? json : [];
      setItems(arr ?? []);
    } catch (e) {
      if (__DEV__) console.warn(e);
      Alert.alert("Erro", "Falha ao carregar solicitações.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [categoria.value, status.value, session?.accessToken]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (s) =>
        (s.descricao ?? "").toLowerCase().includes(q) ||
        (s.endereco ?? "").toLowerCase().includes(q),
    );
  }, [items, query]);

  const Item = ({ item }: { item: Solicitacao }) => (
    <Card style={{ marginBottom: 12 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Title style={{ fontSize: 20 }}>
          {item.categoria === "RISCO_ELETRICO"
            ? "Risco Elétrico"
            : item.categoria === "DANO_PATRIMONIO"
            ? "Dano ao Patrimônio"
            : item.categoria === "RISCO_QUEDAS"
            ? "Risco de Quedas"
            : item.categoria === "OUTROS"
            ? "Outros"
            : item.titulo || "Solicitação"}
        </Title>
        <StatusBadge status={item.status} />
      </View>

      {!!item.descricao && <Subtitle style={{ marginTop: 6 }}>{item.descricao}</Subtitle>}
      {!!item.endereco && <Subtitle style={{ marginTop: 6 }}>Endereço: {item.endereco}</Subtitle>}

      <View style={{ flexDirection: "row", gap: 10, marginTop: 12, justifyContent: "flex-end" }}>
        <Button
          variant="outline"
          onPress={() => nav.navigate("DetalheSolicitacao", { id: item.id })}
        >
          Ver detalhes
        </Button>
        {isOperario && (
          <Button onPress={() => nav.navigate("Atendimento", { id: item.id })}>
            Atender
          </Button>
        )}
      </View>
    </Card>
  );

  return (
    <Screen>
      <Title style={{ marginBottom: 12 }}>Atender Solicitações</Title>

      <Card style={{ marginBottom: 12 }}>
        <Subtitle>Filtros</Subtitle>

        <Subtitle style={{ marginTop: 12, marginBottom: 6 }}>Status</Subtitle>
        {status.button}
        {status.modal}

        <Subtitle style={{ marginTop: 12, marginBottom: 6 }}>Categoria</Subtitle>
        {categoria.button}
        {categoria.modal}

        <Subtitle style={{ marginTop: 12, marginBottom: 6 }}>Busca (texto opcional)</Subtitle>
        <Input placeholder="Endereço ou descrição..." value={query} onChangeText={setQuery} />

        <Button style={{ marginTop: 12 }} onPress={fetchList} disabled={loading}>
          {loading ? "Buscando..." : "Buscar"}
        </Button>
      </Card>

      <FlatList
        data={filtered}
        keyExtractor={(x) => x.id}
        renderItem={Item}
        contentContainerStyle={{ paddingBottom: 32 }}
        ListEmptyComponent={<Subtitle>Nenhuma solicitação encontrada.</Subtitle>}
        refreshing={loading}
        onRefresh={fetchList}
      />
    </Screen>
  );
}