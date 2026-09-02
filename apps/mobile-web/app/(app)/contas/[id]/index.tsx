import React from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Badge, Button, Card, Screen, spacing, useTheme } from "@crm-antena1/ui";
import { useOrganization } from "../../../../src/api/organizations";
import { useContacts } from "../../../../src/api/contacts";
import { useDealsByOrganization } from "../../../../src/api/deals";
import { ActivitySection } from "../../../../src/components/ActivitySection";
import { NotesSection } from "../../../../src/components/NotesSection";
import { AttachmentsSection } from "../../../../src/components/AttachmentsSection";
import { WhatsAppButton } from "../../../../src/components/WhatsAppButton";
import { DECISION_ROLE_LABELS, ORGANIZATION_TYPE_LABELS, formatCurrencyBRL } from "../../../../src/lib/formatters";

export default function OrganizacaoDetalheScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { data: organization, isLoading } = useOrganization(id);
  const { data: contacts } = useContacts(id);
  const { data: deals } = useDealsByOrganization(id);

  if (isLoading || !organization) {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.lg }} />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <View style={{ gap: spacing.lg }}>
        <Card style={{ gap: spacing.sm }}>
          <Text style={{ color: colors.text, fontSize: 20, fontWeight: "700" }}>
            {organization.name}
          </Text>
          <Badge label={ORGANIZATION_TYPE_LABELS[organization.type] ?? organization.type} />
          <Text style={{ color: colors.textMuted }}>
            {[organization.city, organization.state].filter(Boolean).join("/") || "Cidade não informada"}
            {organization.units_count ? ` · ${organization.units_count} UHs` : ""}
          </Text>
          {organization.cnpj ? (
            <Text style={{ color: colors.textMuted }}>CNPJ: {organization.cnpj}</Text>
          ) : null}
          <Button
            label="Editar organização"
            variant="secondary"
            onPress={() => router.push(`/contas/${organization.id}/editar`)}
          />
        </Card>

        <View style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16 }}>Contatos</Text>
            <Button
              label="+ Contato"
              variant="secondary"
              onPress={() => router.push(`/contas/${organization.id}/contato-novo`)}
            />
          </View>
          {(contacts ?? []).length === 0 ? (
            <Text style={{ color: colors.textMuted }}>Nenhum contato cadastrado.</Text>
          ) : (
            (contacts ?? []).map((contact) => (
              <Card key={contact.id}>
                <Text
                  style={{ color: colors.primary, fontWeight: "600" }}
                  onPress={() => router.push(`/contas/${organization.id}/contato/${contact.id}`)}
                >
                  {contact.name}
                </Text>
                <Text style={{ color: colors.textMuted }}>
                  {DECISION_ROLE_LABELS[contact.decision_role] ?? contact.decision_role}
                  {contact.job_title ? ` · ${contact.job_title}` : ""}
                </Text>
                <WhatsAppButton
                  phone={contact.whatsapp || contact.phone}
                  contactId={contact.id}
                  organizationId={organization.id}
                />
              </Card>
            ))
          )}
        </View>

        <View style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16 }}>Negócios</Text>
            <Button
              label="+ Negócio"
              variant="secondary"
              onPress={() => router.push({ pathname: "/negocio/novo", params: { organizationId: organization.id } })}
            />
          </View>
          {(deals ?? []).length === 0 ? (
            <Text style={{ color: colors.textMuted }}>Nenhum negócio ainda.</Text>
          ) : (
            (deals ?? []).map((deal) => (
              <Card key={deal.id} onPress={() => router.push(`/negocio/${deal.id}`)}>
                <Text style={{ color: colors.text, fontWeight: "600" }}>{deal.title}</Text>
                <Text style={{ color: colors.textMuted }}>{formatCurrencyBRL(deal.estimated_value)}</Text>
              </Card>
            ))
          )}
        </View>

        <ActivitySection organizationId={organization.id} />
        <NotesSection organizationId={organization.id} />
        <AttachmentsSection organizationId={organization.id} />
      </View>
    </Screen>
  );
}
