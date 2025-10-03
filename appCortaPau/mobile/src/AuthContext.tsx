// mobile/src/AuthContext.tsx
import React, { createContext, useContext, useState } from "react";

type User = { id: string; nome: string; role?: string } | null;

type Ctx = {
  token: string | null;
  user: User;
  setAuth: (token: string, user: User) => void;
  logout: () => void;
};

// 👉 Use 127.0.0.1 para iOS Simulator. Se quiser rodar no celular físico,
// troque pelo IP da sua máquina (ex.: http://192.168.15.61:3333).
export const API = "http://127.0.0.1:3333";

const AuthContext = createContext<Ctx>({
  token: null,
  user: null,
  setAuth: () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User>(null);

  function setAuth(t: string, u: User) {
    setToken(t);
    setUser(u);
  }

  function logout() {
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ token, user, setAuth, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);