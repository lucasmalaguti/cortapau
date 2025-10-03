// mobile/App.tsx
import React from "react";
import { AuthProvider, useAuth } from "./src/auth";
import AppNavigator from "./src/AppNavigator";

function Root() {
  const { session } = useAuth();
  return <AppNavigator isAuthed={!!session} />;
}

export default function App() {
  return (
    <AuthProvider>
      <Root />
    </AuthProvider>
  );
}