// mobile/src/screens/Atendimento.tsx
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { Card, Screen, Subtitle, Title, Button, Input, StatusBadge, useTheme } from "../ui";
import { useRoute } from "@react-navigation/native";
import { API_BASE } from "../config";
import { useAuth } from "../auth";

type StatusT = "NOVA" | "EM_ATENDIMENTO" | "CONCLUIDA" | "NAO_CONCLUIDA";
type RoleT = "USER" | "OPERARIO" | "ADMIN";

type Solicitacao = {
  id: string;
  titulo?: string;
  descricao?: string;
  categoria?: "RISCO_ELETRICO" | "DANO_PATRIMONIO" | "RISCO_QUEDAS" | "OUTROS";
  endereco?: string;
  status: StatusT;
};

const STATUS_OPTS: { label: string; value: StatusT }[] = [
  { label: "Em atendimento", value: "EM_ATENDIMENTO" },
  { label: "Concluída", value: "CONCLUIDA" },
  { label: "Não concluída", value: "NAO_CONCLUIDA" },
];

const ENCAM_OPTS = [
  { label: "—", value: undefined },
  { label: "Defesa Civil", value: "Defesa Civil" },
  { label: "Bombeiros", value: "Bombeiros" },
  { label: "Companhia de Energia", value: "Companhia de Energia" },
] as const;

export default function Atendimento() {
  const { params } = useRoute<any>();
  const id: string = params?.id;
  const c = useTheme();
  const { session } = useAuth();
  const role = session?.user.role as RoleT | undefined;

  const [item, setItem] = useState<Solicitacao | null>(null);
  const [loading, setLoading] = useState(true);

  const [status, setStatus] = useState<StatusT | null>(null);
  const [encaminhamento, setEncaminhamento] = useState<string | undefined>(undefined);
  const [descricao, setDescricao] = useState("");
  const [openStatus, setOpenStatus] = useState(false);
  const [openEncam, setOpenEncam] = useState(false);
  const canEdit = role === "OPERARIO" || role === "ADMIN";

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/solicitacoes/${id}`, {
        headers: { Authorization: `Bearer ${session?.accessToken}` },
      });
      if (!res.ok) throw new Error(String(res.status));
      const json = await res.json();
      setItem(json);
      setStatus(null); // começa sem escolha
      setEncaminhamento(undefined);
      setDescricao("");
    } catch (e) {
      if (__DEV__) console.warn(e);
      Alert.alert("Erro", "Não foi possível carregar a solicitação.");
    } finally {
      setLoading(false);
    }
  }, [id, session?.accessToken]);

  useEffect(() => { load(); }, [load]);

  const titulo = useMemo(() => {
    if (!item) return "Atendimento";
    switch (item.categoria) {
      //case "RISCO_ELETRICO": return "Risco de Quedas" /* <- corrige se quiser */;
      default:
        return (
          item.categoria === "RISCO_ELETRICO" ? "Risco Elétrico" :
          item.categoria === "DANO_PATRIMONIO" ? "Dano ao Patrimônio" :
          item.categoria === "RISCO_QUEDAS" ? "Risco de Quedas" : "Outros"
        );
    }
  }, [item]);

  async function save() {
    if (!canEdit) {
      Alert.alert("Permissão", "Somente operários podem atualizar.");
      return;
    }
    if (!status && !encaminhamento && !descricao.trim()) {
      Alert.alert("Atenção", "Selecione um novo status, um encaminhamento ou preencha a descrição.");
      return;
    }
    try {
      const body: any = {};
      if (status) body.status = status;
      if (encaminhamento) body.encaminhamento = encaminhamento;
      if (descricao.trim()) body.descricao = descricao.trim();

      const res = await fetch(`${API_BASE}/solicitacoes/${id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.accessToken}`,
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const t = await res.text().catch(() => "");
        throw new Error(t || `HTTP ${res.status}`);
      }
      Alert.alert("Sucesso", "Atualização registrada.");
      load();
    } catch (e: any) {
      if (__DEV__) console.warn(e);
      Alert.alert("Erro", e?.message?.includes("403") ? "Sem permissão." : "Falha ao salvar.");
    }
  }

  if (loading || !item) {
    return (
      <Screen style={{ alignItems: "center", justifyContent: "center" }}>
        <Subtitle>Carregando...</Subtitle>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 24 }}>
        <Title style={{ marginBottom: 12 }}>Atendimento</Title>

        {/* Card resumo */}
        <Card style={{ marginBottom: 14 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Title style={{ fontSize: 20 }}>{titulo}</Title>
            <StatusBadge status={item.status} />
          </View>
          {!!item.descricao && <Subtitle style={{ marginTop: 6 }}>{item.descricao}</Subtitle>}
          {!!item.endereco && <Subtitle style={{ marginTop: 6 }}>Endereço: {item.endereco}</Subtitle>}
        </Card>

        {/* Formulário */}
        <Card>
          <Subtitle style={{ marginBottom: 8 }}>Atualizar status</Subtitle>

          {/* Seletor de status */}
          <TouchableOpacity
            activeOpacity={0.8}
            disabled={!canEdit}
            onPress={() => setOpenStatus(true)}
            style={{
              borderWidth: 1,
              borderColor: c.border,
              borderRadius: 12,
              paddingHorizontal: 14,
              paddingVertical: 14,
              backgroundColor: canEdit ? "transparent" : c.card,
              marginBottom: 12,
            }}
          >
            <Text style={{ color: status ? c.text : c.sub, fontSize: 16 }}>
              {status ? STATUS_OPTS.find(o => o.value === status)?.label : "Selecione"}
            </Text>
          </TouchableOpacity>

          {/* Seletor de encaminhamento */}
          <Subtitle style={{ marginBottom: 8 }}>Encaminhamento (opcional)</Subtitle>
          <TouchableOpacity
            activeOpacity={0.8}
            disabled={!canEdit}
            onPress={() => setOpenEncam(true)}
            style={{
              borderWidth: 1,
              borderColor: c.border,
              borderRadius: 12,
              paddingHorizontal: 14,
              paddingVertical: 14,
              backgroundColor: canEdit ? "transparent" : c.card,
              marginBottom: 12,
            }}
          >
            <Text style={{ color: encaminhamento ? c.text : c.sub, fontSize: 16 }}>
              {encaminhamento ?? "Selecione"}
            </Text>
          </TouchableOpacity>

          {/* Descrição */}
          <Subtitle style={{ marginBottom: 8 }}>Descrição do atendimento</Subtitle>
          <Input
            value={descricao}
            onChangeText={setDescricao}
            placeholder="Descreva o que foi feito, observações, etc."
            multiline
            editable={canEdit}
            style={{ minHeight: 120, textAlignVertical: "top" }}
          />

          <Button disabled={!canEdit} style={{ marginTop: 16 }} onPress={save}>
            Salvar atualização
          </Button>
          {!canEdit && <Subtitle style={{ marginTop: 8 }}>Somente operários podem atualizar.</Subtitle>}
        </Card>
      </ScrollView>

      {/* Modal Status */}
      <Modal visible={openStatus} transparent animationType="fade" onRequestClose={() => setOpenStatus(false)}>
        <Pressable style={{ flex: 1, backgroundColor: "#0009", justifyContent: "center", padding: 24 }} onPress={() => setOpenStatus(false)}>
          <View style={{ backgroundColor: c.card, borderRadius: 16, borderWidth: 1, borderColor: c.border, overflow: "hidden" }}>
            {STATUS_OPTS.map((opt, i) => (
              <TouchableOpacity
                key={opt.value}
                onPress={() => { setStatus(opt.value); setOpenStatus(false); }}
                style={{ paddingVertical: 14, paddingHorizontal: 16, borderTopWidth: i === 0 ? 0 : 1, borderColor: c.border }}
              >
                <Text style={{ color: c.text, fontSize: 16, fontWeight: status === opt.value ? "700" : "500" }}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Pressable>
      </Modal>

      {/* Modal Encaminhamento */}
      <Modal visible={openEncam} transparent animationType="fade" onRequestClose={() => setOpenEncam(false)}>
        <Pressable style={{ flex: 1, backgroundColor: "#0009", justifyContent: "center", padding: 24 }} onPress={() => setOpenEncam(false)}>
          <View style={{ backgroundColor: c.card, borderRadius: 16, borderWidth: 1, borderColor: c.border, overflow: "hidden" }}>
            {ENCAM_OPTS.map((opt, i) => (
              <TouchableOpacity
                key={String(opt.value)}
                onPress={() => { setEncaminhamento(opt.value as any); setOpenEncam(false); }}
                style={{ paddingVertical: 14, paddingHorizontal: 16, borderTopWidth: i === 0 ? 0 : 1, borderColor: c.border }}
              >
                <Text style={{ color: c.text, fontSize: 16, fontWeight: encaminhamento === opt.value ? "700" : "500" }}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Pressable>
      </Modal>
    </Screen>
  );
}