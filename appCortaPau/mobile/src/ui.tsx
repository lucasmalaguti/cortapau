// mobile/src/ui.tsx
import React from "react";
import {
  TouchableOpacity,
  Text,
  View,
  ViewProps,
  TouchableOpacityProps,
  TextInput,
  TextInputProps,
} from "react-native";

/** =========================================================================
 *  Tema (estilo ChatGPT dark + verde jade)
 *  =======================================================================*/
export const tokens = {
  // Cores base
  bg: "#0E1013",          // fundo principal
  card: "#1A1C1E",        // cartões / header
  border: "#2A2B32",      // traços/bordas sutis
  text: "#ECEDEE",        // texto principal
  sub: "#A1A1AA",         // texto secundário

  // Ação / feedback
  primary: "#10A37F",     // jade ChatGPT
  primaryHover: "#0E8D6E",
  muted: "#2A2B32",       // botões desativados
  success: "#10A37F",
  warn: "#F5A524",
  danger: "#EF4444",

  // Layout
  radius: 16,
  gap: 16,
};

export const useTheme = () => tokens;

/** =========================================================================
 *  Tipografia
 *  =======================================================================*/
export const Title: React.FC<{ children: React.ReactNode; style?: any }> = ({
  children,
  style,
}) => {
  const c = useTheme();
  return (
    <Text
      style={[
        { fontSize: 26, fontWeight: "800", color: c.text, letterSpacing: 0.2 },
        style,
      ]}
    >
      {children}
    </Text>
  );
};

export const Subtitle: React.FC<{ children: React.ReactNode; style?: any }> = ({
  children,
  style,
}) => {
  const c = useTheme();
  return (
    <Text style={[{ fontSize: 14, color: c.sub, lineHeight: 20 }, style]}>
      {children}
    </Text>
  );
};

/** =========================================================================
 *  Containers
 *  =======================================================================*/
export const Screen: React.FC<ViewProps> = ({ children, style, ...rest }) => {
  const c = useTheme();
  return (
    <View
      {...rest}
      style={[
        {
          flex: 1,
          backgroundColor: c.bg,
          padding: 16,
          paddingBottom: 24,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
};

export const Card: React.FC<ViewProps> = ({ children, style, ...rest }) => {
  const c = useTheme();
  return (
    <View
      {...rest}
      style={[
        {
          backgroundColor: c.card,
          borderColor: c.border,
          borderWidth: 1,
          borderRadius: c.radius + 2,
          padding: 16,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
};

/** =========================================================================
 *  Controles
 *  =======================================================================*/
export const Button: React.FC<
  TouchableOpacityProps & { variant?: "primary" | "outline" | "ghost" }
> = ({ children, variant = "primary", style, disabled, ...rest }) => {
  const c = useTheme();

  const base = {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: c.radius - 2,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    borderWidth: 1,
  };

  const styles =
    variant === "primary"
      ? {
          ...base,
          backgroundColor: disabled ? c.muted : c.primary,
          borderColor: disabled ? c.muted : c.primary,
        }
      : variant === "outline"
      ? { ...base, backgroundColor: "transparent", borderColor: c.border }
      : { ...base, backgroundColor: "transparent", borderColor: "transparent" };

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      disabled={disabled}
      {...rest}
      style={[styles, style]}
    >
      <Text
        style={{
          color: variant === "primary" ? "#FFFFFF" : c.text,
          fontWeight: "700",
          fontSize: 16,
          opacity: disabled ? 0.9 : 1,
        }}
      >
        {children as any}
      </Text>
    </TouchableOpacity>
  );
};

export const Input: React.FC<
  TextInputProps & { label?: string; trailing?: React.ReactNode }
> = ({ label, trailing, style, ...rest }) => {
  const c = useTheme();
  return (
    <View style={{ marginBottom: 12 }}>
      {!!label && (
        <Text
          style={{
            color: c.sub,
            fontWeight: "700",
            marginBottom: 6,
          }}
        >
          {label}
        </Text>
      )}
      <View
        style={{
          borderWidth: 1,
          borderColor: c.border,
          borderRadius: 12,
          backgroundColor: "transparent",
          paddingHorizontal: 12,
          paddingVertical: 10,
          flexDirection: "row",
          alignItems: "center",
        }}
      >
        <TextInput
          placeholderTextColor={c.sub}
          style={[{ color: c.text, flex: 1, padding: 0 }, style]}
          {...rest}
        />
        {trailing}
      </View>
    </View>
  );
};

/** =========================================================================
 *  Badge de status
 *  =======================================================================*/
export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const c = useTheme();
  const map: Record<string, string> = {
    NOVA: c.warn,
    EM_ATENDIMENTO: c.warn, // amarelo chama atenção
    CONCLUIDA: c.success,
    NAO_CONCLUIDA: c.danger,
  };
  const bg = map[status] ?? c.border;
  return (
    <View
      style={{
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
        backgroundColor: bg,
      }}
    >
      <Text style={{ color: "#0B0C0E", fontWeight: "800", fontSize: 12 }}>
        {status.replace(/_/g, " ")}
      </Text>
    </View>
  );
};