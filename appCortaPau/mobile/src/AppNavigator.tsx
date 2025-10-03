// mobile/src/AppNavigator.tsx
import React from "react";
import { NavigationContainer, DarkTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import Login from "./screens/Login";
import Home from "./screens/Home";
import NovaSolicitacao from "./screens/NovaSolicitacao";
import ListaSolicitacoes from "./screens/ListaSolicitacoes";
import MapaSolicitacoes from "./screens/MapaSolicitacoes";
import DetalheSolicitacao from "./screens/DetalheSolicitacao";
import AtenderSolicitacoes from "./screens/AtenderSolicitacoes";
import Atendimento from "./screens/Atendimento";
import MapPickerModal from "./screens/MapPickerModal";

import { useAuth } from "./auth";
import { useTheme, Button } from "./ui";

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  const { session, signOut } = useAuth();
  const c = useTheme();

  const navTheme = {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      background: c.bg,
      card: c.card,
      text: c.text,
      border: c.border,
      primary: c.primary,
    },
  };

  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: c.card },
          headerTintColor: c.text,
          contentStyle: { backgroundColor: c.bg },
        }}
      >
        {!session ? (
          <Stack.Screen name="Login" component={Login} options={{ headerShown: false }} />
        ) : (
          <>
            <Stack.Screen
              name="Home"
              component={Home}
              options={{
                headerTitle: "",
                headerRight: () => (
                  <Button variant="outline" onPress={signOut} style={{ paddingHorizontal: 14, paddingVertical: 8 }}>
                    Sair
                  </Button>
                ),
              }}
            />
            <Stack.Screen name="Nova" component={NovaSolicitacao} options={{ title: "Nova Solicitação" }} />
            <Stack.Screen name="ListaSolicitacoes" component={ListaSolicitacoes} options={{ title: "Solicitações" }} />
            <Stack.Screen name="MapaSolicitacoes" component={MapaSolicitacoes} options={{ title: "Solicitações no mapa" }} />
            <Stack.Screen name="DetalheSolicitacao" component={DetalheSolicitacao} options={{ title: "Detalhe da Solicitação" }} />
            <Stack.Screen name="AtenderSolicitacoes" component={AtenderSolicitacoes} options={{ title: "Atender Solicitações" }} />
            <Stack.Screen name="Atendimento" component={Atendimento} options={{ title: "Atendimento" }} />
            <Stack.Screen
              name="MapPicker"
              component={MapPickerModal}
              options={{ title: "Definir no mapa", presentation: "modal" }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}