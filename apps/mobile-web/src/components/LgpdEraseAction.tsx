import React, { useState } from "react";
import { Text, View } from "react-native";
import { Button, Card, Input, spacing, useTheme } from "@crm-antena1/ui";

interface LgpdEraseActionProps {
  entityLabel: string;
  onConfirm: (reason: string | null) => Promise<void>;
}

/**
 * Confirmação explícita em duas etapas para uma ação irreversível — sem
 * depender de Alert.alert (suporte inconsistente no react-native-web).
 * O admin precisa digitar "EXCLUIR" para o botão de confirmação habilitar.
 */
export function LgpdEraseAction({ entityLabel, onConfirm }: LgpdEraseActionProps) {
  const { colors } = useTheme();
  const [confirming, setConfirming] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!confirming) {
    return (
      <Button label="🗑️ Excluir definitivamente (LGPD)" variant="danger" onPress={() => setConfirming(true)} />
    );
  }

  const canConfirm = confirmText.trim().toUpperCase() === "EXCLUIR";

  async function handleConfirm() {
    setSubmitting(true);
    try {
      await onConfirm(reason.trim() || null);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card style={{ gap: spacing.sm, borderColor: colors.danger }}>
      <Text style={{ color: colors.danger, fontWeight: "700" }}>
        Excluir definitivamente os dados de {entityLabel}
      </Text>
      <Text style={{ color: colors.textMuted, fontSize: 12 }}>
        Ação irreversível (LGPD, direito de exclusão): nome, telefone, e-mail e LinkedIn são
        substituídos por um placeholder. O histórico de atividades e negócios vinculados a este
        contato é mantido, sem os dados pessoais. Digite EXCLUIR para confirmar.
      </Text>
      <Input placeholder="Motivo (opcional)" value={reason} onChangeText={setReason} />
      <Input
        placeholder="Digite EXCLUIR para confirmar"
        value={confirmText}
        onChangeText={setConfirmText}
        autoCapitalize="characters"
      />
      <View style={{ flexDirection: "row", gap: spacing.sm }}>
        <Button label="Cancelar" variant="secondary" onPress={() => setConfirming(false)} disabled={submitting} />
        <Button
          label="Confirmar exclusão definitiva"
          variant="danger"
          onPress={handleConfirm}
          disabled={!canConfirm || submitting}
        />
      </View>
    </Card>
  );
}
