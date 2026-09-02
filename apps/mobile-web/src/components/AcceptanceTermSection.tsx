import React, { useState } from "react";
import { Text, View } from "react-native";
import { Button, Card, Input, spacing, useTheme } from "@crm-antena1/ui";
import type { ImplementationProject } from "@crm-antena1/core";
import { useAcceptanceTerms, useSignAcceptanceTerm } from "../api/acceptanceTerm";
import { formatDateBR } from "../lib/formatters";

interface AcceptanceTermSectionProps {
  project: ImplementationProject;
}

/**
 * Aceite simples (v1, sem provedor pago de assinatura eletrônica — decisão
 * combinada no briefing): o cliente confirma o nome, documento e toca em
 * "Confirmar aceite" no aparelho de quem estiver com ele na hora da
 * entrega. Fica registrado nome + documento + IP + hora + hash do resumo.
 */
export function AcceptanceTermSection({ project }: AcceptanceTermSectionProps) {
  const { colors } = useTheme();
  const { data: terms } = useAcceptanceTerms(project.id);
  const { mutate: signTerm, isPending } = useSignAcceptanceTerm(project.id, project.public_token);
  const [signerName, setSignerName] = useState("");
  const [signerDocument, setSignerDocument] = useState("");

  const alreadyAccepted = (terms ?? []).length > 0;

  return (
    <View style={{ gap: spacing.sm }}>
      <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16 }}>Termo de aceite</Text>

      {(terms ?? []).map((term) => (
        <Card key={term.id}>
          <Text style={{ color: colors.text, fontWeight: "600" }}>{term.signer_name}</Text>
          {term.signer_document ? <Text style={{ color: colors.textMuted }}>{term.signer_document}</Text> : null}
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>Aceito em {formatDateBR(term.accepted_at)}</Text>
        </Card>
      ))}

      {!alreadyAccepted ? (
        <Card style={{ gap: spacing.sm }}>
          <Text style={{ color: colors.textMuted }}>
            Passe o aparelho para o cliente confirmar o recebimento da entrega técnica.
          </Text>
          <Input label="Nome do responsável pelo aceite" value={signerName} onChangeText={setSignerName} />
          <Input label="CPF/RG (opcional)" value={signerDocument} onChangeText={setSignerDocument} />
          <Button
            label="Confirmar aceite"
            loading={isPending}
            onPress={() => {
              if (!signerName.trim()) return;
              signTerm({
                signerName: signerName.trim(),
                signerDocument: signerDocument.trim() || null,
                documentSummary: `Termo de aceite de entrega técnica — projeto ${project.id}, escopo: ${project.scope ?? "não informado"}`,
              });
            }}
          />
        </Card>
      ) : null}
    </View>
  );
}
