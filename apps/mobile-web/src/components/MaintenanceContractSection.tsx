import React, { useState } from "react";
import { Text, View } from "react-native";
import { Badge, Button, Card, ChipSelect, Input, spacing, useTheme } from "@crm-antena1/ui";
import type { MaintenanceContractStatus } from "@crm-antena1/core";
import {
  useCreateMaintenanceContract,
  useMaintenanceContract,
  useUpdateMaintenanceContractStatus,
} from "../api/maintenanceContracts";
import { formatCurrencyBRL, formatDateBR } from "../lib/formatters";

interface MaintenanceContractSectionProps {
  projectId: string;
  organizationId: string;
}

const STATUS_OPTIONS: { value: MaintenanceContractStatus; label: string }[] = [
  { value: "ativo", label: "Ativo" },
  { value: "suspenso", label: "Suspenso" },
  { value: "cancelado", label: "Cancelado" },
];

export function MaintenanceContractSection({ projectId, organizationId }: MaintenanceContractSectionProps) {
  const { colors } = useTheme();
  const { data: contract } = useMaintenanceContract(projectId);
  const { mutate: createContract, isPending } = useCreateMaintenanceContract(projectId, organizationId);
  const { mutate: updateStatus } = useUpdateMaintenanceContractStatus(contract?.id ?? "", projectId);

  const [renewalDate, setRenewalDate] = useState("");
  const [recurringValue, setRecurringValue] = useState("");

  return (
    <View style={{ gap: spacing.sm }}>
      <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16 }}>Contrato de manutenção</Text>

      {contract ? (
        <Card style={{ gap: spacing.xs }}>
          <Badge label={STATUS_OPTIONS.find((o) => o.value === contract.status)?.label ?? contract.status} />
          <Text style={{ color: colors.textMuted }}>Início: {formatDateBR(contract.start_date)}</Text>
          <Text style={{ color: colors.textMuted }}>Renovação: {formatDateBR(contract.renewal_date)}</Text>
          {contract.recurring_value ? (
            <Text style={{ color: colors.text }}>{formatCurrencyBRL(contract.recurring_value)}/mês</Text>
          ) : null}
          <ChipSelect options={STATUS_OPTIONS} value={contract.status} onChange={updateStatus} />
        </Card>
      ) : (
        <Card style={{ gap: spacing.sm }}>
          <Text style={{ color: colors.textMuted }}>Nenhum contrato de recorrência registrado ainda.</Text>
          <Input
            label="Data de renovação (AAAA-MM-DD)"
            value={renewalDate}
            onChangeText={setRenewalDate}
            placeholder="2027-03-10"
          />
          <Input
            label="Valor mensal (R$)"
            value={recurringValue}
            onChangeText={setRecurringValue}
            keyboardType="numeric"
          />
          <Button
            label="Registrar contrato"
            loading={isPending}
            onPress={() =>
              createContract({
                startDate: new Date().toISOString().slice(0, 10),
                renewalDate: renewalDate.trim() || null,
                recurringValue: recurringValue ? Number(recurringValue) : null,
              })
            }
          />
        </Card>
      )}
    </View>
  );
}
