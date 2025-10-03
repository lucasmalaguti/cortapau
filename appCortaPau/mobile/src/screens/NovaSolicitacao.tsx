// mobile/src/screens/NovaSolicitacao.tsx
import React, { useMemo, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
  Modal,
  Pressable,
  TouchableOpacity,
  Image,
  Text,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useNavigation } from "@react-navigation/native";
import { Button, Card, Input, Screen, Subtitle, Title, useTheme } from "../ui";
import { API_BASE } from "../config";
import { useAuth } from "../auth";

// Fallback compatível com v14 (MediaTypeOptions) e v15+ (MediaType)
const getImagesMediaType = () => {
  const anyPicker = ImagePicker as any;
  // v15+
  if (anyPicker?.MediaType?.Images) return anyPicker.MediaType.Images;
  // v14 e anteriores
  if (anyPicker?.MediaTypeOptions?.Images) return anyPicker.MediaTypeOptions.Images;
  // último fallback: indefinido (o Expo assume padrão)
  return undefined;
};

type PickedImage = {
  uri: string;
  base64: string;
  mime: string;
  name: string;
};

const PROBLEMAS = [
  { label: "Risco Elétrico", value: "RISCO_ELETRICO" },
  { label: "Dano ao patrimônio", value: "DANO_PATRIMONIO" },
  { label: "Risco de quedas", value: "RISCO_QUEDAS" },
  { label: "Outros", value: "OUTROS" },
];

/** Estima bytes de um base64 (sem prefixo data:) */
function base64Bytes(b64: string) {
  const s = b64.replace(/\s/g, "");
  const padding = s.endsWith("==") ? 2 : s.endsWith("=") ? 1 : 0;
  return Math.floor((s.length * 3) / 4) - padding;
}

// Limite “de segurança” no app para evitar 413 enquanto o backend não estiver ajustado
const TOTAL_ATTACH_LIMIT = 9 * 1024 * 1024; // 9 MB
const SINGLE_ATTACH_LIMIT = 6 * 1024 * 1024; // 6 MB

export default function NovaSolicitacao() {
  const c = useTheme();
  const nav = useNavigation<any>();
  const { session } = useAuth();

  const [tipo, setTipo] = useState<string | null>(null);
  const [endereco, setEndereco] = useState("");
  const [desc, setDesc] = useState("");
  const [imagens, setImagens] = useState<PickedImage[]>([]);
  const [abrirTipo, setAbrirTipo] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const totalBytes = useMemo(
    () => imagens.reduce((sum, img) => sum + base64Bytes(img.base64), 0),
    [imagens]
  );

  const podeEnviar = useMemo(() => {
    const camposOk = !!tipo && endereco.trim().length > 3 && desc.trim().length > 3;
    const pesoOk = totalBytes <= TOTAL_ATTACH_LIMIT;
    return camposOk && pesoOk;
  }, [tipo, endereco, desc, totalBytes]);

  function labelDoTipo(v?: string | null) {
    return PROBLEMAS.find((p) => p.value === v)?.label;
  }

  async function pickImage() {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (perm.status !== "granted") {
        Alert.alert("Permissão necessária", "Precisamos do acesso às fotos para anexar imagens.");
        return;
      }

      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: getImagesMediaType(),
        base64: true,
        allowsMultipleSelection: false,
        quality: 0.6, // comprime um pouco mais
        exif: false,
      });

      if (res.canceled || !res.assets || res.assets.length === 0) return;

      const asset = res.assets[0];
      if (!asset.base64) {
        Alert.alert("Falha", "Não foi possível ler a imagem selecionada.");
        return;
      }

      const uri = asset.uri;
      const name = (uri.split("/").pop() || `foto_${Date.now()}.jpg`).toLowerCase();
      const ext = name.split(".").pop();
      const mime = ext === "png" ? "image/png" : ext === "heic" ? "image/heic" : "image/jpeg";

      const bytes = base64Bytes(asset.base64);
      if (bytes > SINGLE_ATTACH_LIMIT) {
        Alert.alert(
          "Imagem muito grande",
          "Esta imagem ultrapassa ~6 MB mesmo comprimida. Escolha outra ou use uma versão menor."
        );
        return;
      }

      const updated = [...imagens, { uri, base64: asset.base64, mime, name }];
      const total = updated.reduce((s, i) => s + base64Bytes(i.base64), 0);
      if (total > TOTAL_ATTACH_LIMIT) {
        Alert.alert(
          "Anexos muito grandes",
          "As imagens selecionadas ultrapassam ~9 MB no total. Remova algumas ou selecione versões menores."
        );
        return;
      }

      setImagens(updated);
    } catch (e: any) {
      Alert.alert("Erro", e?.message ?? "Não foi possível abrir as imagens.");
    }
  }

  async function pickFromCamera() {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (perm.status !== "granted") {
        Alert.alert("Permissão necessária", "Precisamos da câmera para tirar fotos.");
        return;
      }

      const res = await ImagePicker.launchCameraAsync({
        base64: true,
        quality: 0.6,
      });

      if (res.canceled || !res.assets || res.assets.length === 0) return;

      const a = res.assets[0];
      if (!a.base64) {
        Alert.alert("Falha", "Não foi possível capturar a foto.");
        return;
      }

      const bytes = base64Bytes(a.base64);
      if (bytes > SINGLE_ATTACH_LIMIT) {
        Alert.alert(
          "Imagem muito grande",
          "Esta imagem ultrapassa ~6 MB mesmo comprimida. Tente reduzir a resolução."
        );
        return;
      }

      const candidate: PickedImage = {
        uri: a.uri,
        base64: a.base64,
        mime: "image/jpeg",
        name: `camera_${Date.now()}.jpg`,
      };

      const updated = [...imagens, candidate];
      const total = updated.reduce((s, i) => s + base64Bytes(i.base64), 0);
      if (total > TOTAL_ATTACH_LIMIT) {
        Alert.alert(
          "Anexos muito grandes",
          "As imagens selecionadas ultrapassam ~9 MB no total. Remova algumas."
        );
        return;
      }

      setImagens(updated);
    } catch (e: any) {
      Alert.alert("Erro", e?.message ?? "Não foi possível usar a câmera.");
    }
  }

  function removerImagem(idx: number) {
    setImagens((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSubmit() {
    if (!podeEnviar || !session) return;

    // guarda extra — evita 413 antes de enviar
    if (totalBytes > TOTAL_ATTACH_LIMIT) {
      Alert.alert(
        "Anexos muito grandes",
        "As imagens selecionadas ultrapassam ~9 MB no total. Remova algumas ou selecione versões menores."
      );
      return;
    }

    try {
      setEnviando(true);

      const body = {
        titulo: "Nova Solicitação",
        descricao: desc.trim(),
        endereco: endereco.trim(),
        categoria: tipo,
        imagens: imagens.map((img) => `data:${img.mime};base64,${img.base64}`),
      };

      const res = await fetch(`${API_BASE}/solicitacoes`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.accessToken}`,
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const t = await res.text().catch(() => "");
        throw new Error(t || `HTTP ${res.status}`);
      }

      Alert.alert("Sucesso", "Solicitação cadastrada.");
      nav.goBack();
    } catch (err: any) {
      const msg =
        typeof err?.message === "string" && err.message.includes("Network")
          ? "Sem conexão com a API."
          : err?.message || "Falha ao cadastrar.";
      Alert.alert("Erro", msg);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Screen>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
        style={{ flex: 1 }}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 28 }}
          showsVerticalScrollIndicator={false}
        >
          <Title>Nova Solicitação</Title>

          <Card style={{ marginTop: 16 }}>
            {/* Tipo de problema - DROPDOWN */}
            <Subtitle style={{ marginBottom: 8 }}>Tipo de problema</Subtitle>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setAbrirTipo(true)}
              style={{
                borderWidth: 1,
                borderColor: c.border,
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 14,
                backgroundColor: "transparent",
              }}
            >
              <Text style={{ color: tipo ? c.text : c.sub, fontSize: 16 }}>
                {labelDoTipo(tipo) || "Selecione..."}
              </Text>
            </TouchableOpacity>

            <Modal
              visible={abrirTipo}
              transparent
              animationType="fade"
              onRequestClose={() => setAbrirTipo(false)}
            >
              <Pressable
                style={{
                  flex: 1,
                  backgroundColor: "#0009",
                  justifyContent: "center",
                  padding: 24,
                }}
                onPress={() => setAbrirTipo(false)}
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
                  {PROBLEMAS.map((opt, i) => (
                    <TouchableOpacity
                      key={opt.value}
                      activeOpacity={0.8}
                      onPress={() => {
                        setTipo(opt.value);
                        setAbrirTipo(false);
                      }}
                      style={{
                        paddingVertical: 14,
                        paddingHorizontal: 16,
                        borderTopWidth: i === 0 ? 0 : 1,
                        borderColor: c.border,
                      }}
                    >
                      <Text
                        style={{
                          color: c.text,
                          fontSize: 16,
                          fontWeight: tipo === opt.value ? "700" : "500",
                        }}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </Pressable>
            </Modal>

            {/* Endereço */}
            <Subtitle style={{ marginTop: 16, marginBottom: 8 }}>Endereço</Subtitle>
            <Input
              placeholder="Rua, número, bairro..."
              value={endereco}
              onChangeText={setEndereco}
            />

            {/* Ações de localização */}
            <View
              style={{
                marginTop: 12,
                flexDirection: "row",
                gap: 12,
                justifyContent: "space-between",
              }}
            >
              <Button
                variant="outline"
                style={{ flex: 1 }}
                onPress={() => Alert.alert("Localização", "Em breve.")}
              >
                Usar minha localização
              </Button>
              <Button
                variant="outline"
                style={{ flex: 1 }}
                onPress={() => Alert.alert("Mapa", "Em breve.")}
              >
                Definir no mapa
              </Button>
            </View>

            {/* Descrição */}
            <Subtitle style={{ marginTop: 16, marginBottom: 8 }}>
              Faça uma breve descrição
            </Subtitle>
            <Input
              placeholder="Descreva o ocorrido e os riscos..."
              value={desc}
              onChangeText={setDesc}
              multiline
              style={{ minHeight: 120, textAlignVertical: "top" }}
            />

            {/* Imagens */}
            <Subtitle style={{ marginTop: 16, marginBottom: 8 }}>
              Adicione imagens (opcional)
            </Subtitle>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <Button variant="outline" onPress={pickImage}>
                + Adicionar
              </Button>
              <Button variant="outline" onPress={pickFromCamera}>
                Abrir câmera
              </Button>
              <Subtitle>
                {imagens.length} selecionada(s){totalBytes > 0 ? ` • ${(totalBytes / (1024 * 1024)).toFixed(1)} MB` : ""}
              </Subtitle>
            </View>

            {imagens.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginTop: 12 }}
                contentContainerStyle={{ gap: 12 }}
              >
                {imagens.map((img, idx) => (
                  <View key={idx}>
                    <Image
                      source={{ uri: img.uri }}
                      style={{
                        width: 72,
                        height: 72,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: c.border,
                      }}
                    />
                    <TouchableOpacity
                      onPress={() => removerImagem(idx)}
                      style={{
                        position: "absolute",
                        right: -6,
                        top: -6,
                        backgroundColor: "#000A",
                        borderRadius: 12,
                        paddingHorizontal: 6,
                        paddingVertical: 2,
                        borderWidth: 1,
                        borderColor: c.border,
                      }}
                    >
                      <Text style={{ color: "#fff", fontSize: 12 }}>✕</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            )}
          </Card>

          <Button
            disabled={!podeEnviar || enviando}
            onPress={handleSubmit}
            style={{ marginTop: 16 }}
          >
            {enviando ? "Enviando..." : "Cadastrar Solicitação"}
          </Button>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}