// mobile/src/auth.tsx
import React, { createContext, useContext, useMemo, useState } from "react";
import { Alert } from "react-native";
import { API_BASE } from "./config";

type User = { id: string; nome: string; role?: string };
type Session = { accessToken: string; refreshToken?: string; user: User };

type AuthCtx = {
  session: Session | null;
  loading: boolean;
  signIn: (email: string, senha: string) => Promise<void>;
  signOut: () => void;
};

const Ctx = createContext<AuthCtx | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(false);

  async function signIn(email: string, senha: string) {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, senha }),
      });

      if (!res.ok) {
        const msg = await res.text();
        throw new Error(msg || `HTTP ${res.status}`);
      }

      const data = await res.json();
      // Esperado da API:
      // { accessToken, refreshToken, user: { id, nome, role } }
      setSession({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        user: data.user,
      });
    } catch (err: any) {
      Alert.alert("Erro", err?.message?.includes("Network")
        ? "Não foi possível conectar à API (verifique se a API está rodando em http://localhost:3333)."
        : "Login inválido");
      throw err;
    } finally {
      setLoading(false);
    }
  }

  function signOut() {
    setSession(null);
  }

  const value = useMemo(() => ({ session, loading, signIn, signOut }), [session, loading]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth precisa estar dentro de <AuthProvider>");
  return ctx;
}