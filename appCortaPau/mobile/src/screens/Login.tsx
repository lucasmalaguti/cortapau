// mobile/src/screens/Login.tsx
import React, { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { Button, Card, Input, Screen, Subtitle, Title, useTheme } from "../ui";
import { useAuth } from "../auth";

export default function Login() {
  const c = useTheme();
  const { signIn, loading } = useAuth();
  const [email, setEmail] = useState("lucas@example.com");
  const [senha, setSenha] = useState("123456");

  async function handleLogin() {
    try {
      await signIn(email.trim(), senha);
      // AppNavigator já troca a árvore quando session é setado.
    } catch (e) {
      // o AuthProvider já mostra um Alert; aqui só garantimos UX
      if (__DEV__) console.warn(e);
    }
  }

  return (
    <Screen style={{ padding: 0 }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "center", // centraliza verticalmente
            padding: 20,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <Card style={{ padding: 20 }}>
            <Title style={{ marginBottom: 8 }}>Entrar</Title>
            <Subtitle style={{ marginBottom: 20, color: c.sub }}>
              Use seu e-mail e senha para acessar
            </Subtitle>

            <Input label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
            <Input label="Senha" value={senha} onChangeText={setSenha} secureTextEntry />

            <Button onPress={handleLogin} disabled={loading} style={{ marginTop: 8 }}>
              {loading ? "Entrando..." : "Entrar"}
            </Button>

            <Button variant="outline" disabled style={{ marginTop: 12 }}>
              Entrar com gov.br (em breve)
            </Button>

            <View style={{ height: 12 }} />
            <Subtitle style={{ color: c.primary }}>Esqueceu a senha?</Subtitle>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}