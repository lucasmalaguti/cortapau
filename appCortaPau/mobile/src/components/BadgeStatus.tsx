import React from "react";
import { View, Text } from "react-native";

type Props = { status: "NOVA" | "EM_ATENDIMENTO" | "CONCLUIDA" | "NAO_CONCLUIDA" };

const colors: Record<Props["status"], { bg: string; fg: string; label: string }> = {
  NOVA: { bg: "#e6f4ff", fg: "#0958d9", label: "Em Aberto" },
  EM_ATENDIMENTO: { bg: "#fff7e6", fg: "#d46b08", label: "Em atendimento" },
  CONCLUIDA: { bg: "#f6ffed", fg: "#237804", label: "Concluída" },
  NAO_CONCLUIDA: { bg: "#fff1f0", fg: "#a8071a", label: "Não Concluída" },
};

export default function BadgeStatus({ status }: Props) {
  const { bg, fg, label } = colors[status];
  return (
    <View style={{ backgroundColor: bg, borderRadius: 16, paddingVertical: 4, paddingHorizontal: 10, alignSelf: "flex-start" }}>
      <Text style={{ color: fg, fontWeight: "600" }}>{label}</Text>
    </View>
  );
}
