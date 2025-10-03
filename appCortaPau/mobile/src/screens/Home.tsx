// mobile/src/screens/Home.tsx
import React from "react";
import { View } from "react-native";
import { Button, Card, Screen, Subtitle, Title } from "../ui";
import { useNavigation } from "@react-navigation/native";

export default function Home() {
  const nav = useNavigation<any>();

  return (
    <Screen>
      {/* REMOVIDO o “Corta PAU” do topo como pedido */}

      <Card style={{ marginBottom: 16 }}>
        <Title style={{ marginBottom: 6 }}>Nova Solicitação</Title>
        <Subtitle>Registre um risco com localização e fotos.</Subtitle>
        <Button style={{ marginTop: 12 }} onPress={() => nav.navigate("Nova")}>
          Nova Solicitação
        </Button>
      </Card>

      <Card style={{ marginBottom: 16 }}>
        <Title style={{ marginBottom: 6 }}>Solicitações</Title>
        <Subtitle>Minhas, próximas e todas.</Subtitle>
        <Button style={{ marginTop: 12 }} onPress={() => nav.navigate("ListaSolicitacoes")}>
          Abrir Solicitações
        </Button>
      </Card>

      <Card>
        <Title style={{ marginBottom: 6 }}>Atender Solicitações</Title>
        <Subtitle>Filtrar e atualizar atendimentos.</Subtitle>
        <Button variant="outline" style={{ marginTop: 12 }} onPress={() => nav.navigate("AtenderSolicitacoes")}>
          Somente operários
        </Button>
      </Card>

      <View style={{ height: 24 }} />
    </Screen>
  );
}