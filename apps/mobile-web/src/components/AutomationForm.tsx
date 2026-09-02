import React, { useState } from "react";
import { Text, View } from "react-native";
import {
  AUTOMATION_OPERATOR_LABELS,
  AUTOMATION_TRIGGER_LABELS,
  coerceAutomationConditionValue,
  type AutomationAction,
  type AutomationCondition,
  type AutomationConditionOperator,
  type AutomationConditionRule,
  type AutomationTriggerType,
} from "@crm-antena1/core";
import { Button, Card, ChipSelect, Input, spacing, useTheme } from "@crm-antena1/ui";
import { ACTIVITY_TYPE_LABELS } from "../lib/formatters";

const TRIGGER_OPTIONS = (Object.keys(AUTOMATION_TRIGGER_LABELS) as AutomationTriggerType[]).map((value) => ({
  value,
  label: AUTOMATION_TRIGGER_LABELS[value],
}));

const OPERATOR_OPTIONS = (Object.keys(AUTOMATION_OPERATOR_LABELS) as AutomationConditionOperator[]).map(
  (value) => ({ value, label: AUTOMATION_OPERATOR_LABELS[value] }),
);

const ACTIVITY_TYPE_OPTIONS = Object.entries(ACTIVITY_TYPE_LABELS).map(([value, label]) => ({ value, label }));

interface RuleDraft {
  field: string;
  operator: AutomationConditionOperator;
  value: string;
}

export interface AutomationFormValues {
  name: string;
  triggerType: AutomationTriggerType;
  condition: AutomationCondition;
  actions: AutomationAction[];
}

interface AutomationFormProps {
  initial?: Partial<AutomationFormValues>;
  onSubmit: (values: AutomationFormValues) => Promise<void>;
  submitLabel: string;
  submitting: boolean;
}

/**
 * Editor de automação, reutilizado por /automacoes/nova e /automacoes/[id].
 * v1 só suporta uma ação (criar_atividade) — sem lista dinâmica de ações,
 * porque é a única que o motor no Postgres executa hoje (migration 0015).
 */
export function AutomationForm({ initial, onSubmit, submitLabel, submitting }: AutomationFormProps) {
  const { colors } = useTheme();
  const [name, setName] = useState(initial?.name ?? "");
  const [triggerType, setTriggerType] = useState<AutomationTriggerType>(
    initial?.triggerType ?? "deal_estagio_mudou",
  );
  const [rules, setRules] = useState<RuleDraft[]>(
    (initial?.condition?.rules ?? []).map((r) => ({ ...r, value: String(r.value) })),
  );

  const initialAction = initial?.actions?.find((a) => a.type === "criar_atividade");
  const [actionEnabled, setActionEnabled] = useState(!!initialAction);
  const [activityType, setActivityType] = useState(initialAction?.activityType ?? "tarefa");
  const [outcome, setOutcome] = useState(initialAction?.outcome ?? "");
  const [dueInDays, setDueInDays] = useState(
    initialAction?.dueInDays != null ? String(initialAction.dueInDays) : "",
  );

  function addRule() {
    setRules((prev) => [...prev, { field: "", operator: "eq", value: "" }]);
  }

  function updateRule(index: number, patch: Partial<RuleDraft>) {
    setRules((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  }

  function removeRule(index: number) {
    setRules((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit() {
    if (!name.trim()) return;

    const condition: AutomationCondition = {
      rules: rules
        .filter((r) => r.field.trim() && r.value.trim())
        .map(
          (r): AutomationConditionRule => ({
            field: r.field.trim(),
            operator: r.operator,
            value: coerceAutomationConditionValue(r.value),
          }),
        ),
    };

    const actions: AutomationAction[] =
      actionEnabled && outcome.trim()
        ? [
            {
              type: "criar_atividade",
              activityType,
              outcome: outcome.trim(),
              dueInDays: dueInDays.trim() ? Number(dueInDays.trim()) : null,
            },
          ]
        : [];

    await onSubmit({ name: name.trim(), triggerType, condition, actions });
  }

  return (
    <View style={{ gap: spacing.md }}>
      <Input label="Nome da automação *" value={name} onChangeText={setName} placeholder="Ex.: Follow-up de negócio grande" />

      <ChipSelect label="Quando" options={TRIGGER_OPTIONS} value={triggerType} onChange={setTriggerType} />

      <Card style={{ gap: spacing.sm }}>
        <Text style={{ color: colors.text, fontWeight: "700" }}>Condição (opcional)</Text>
        <Text style={{ color: colors.textMuted, fontSize: 12 }}>
          Todas as regras precisam ser verdadeiras (E). Sem regras, a automação sempre dispara. O nome do
          campo é o da coluna no banco (ex.: estimated_value, lost_reason, capex_value).
        </Text>
        {rules.map((rule, index) => (
          <View key={index} style={{ gap: spacing.xs, borderTopWidth: index > 0 ? 1 : 0, borderTopColor: colors.border, paddingTop: index > 0 ? spacing.sm : 0 }}>
            <Input placeholder="Campo (ex.: estimated_value)" value={rule.field} onChangeText={(v) => updateRule(index, { field: v })} autoCapitalize="none" />
            <ChipSelect options={OPERATOR_OPTIONS} value={rule.operator} onChange={(v) => updateRule(index, { operator: v })} />
            <Input placeholder="Valor" value={rule.value} onChangeText={(v) => updateRule(index, { value: v })} autoCapitalize="none" />
            <Button label="Remover regra" variant="secondary" onPress={() => removeRule(index)} />
          </View>
        ))}
        <Button label="+ Adicionar regra" variant="secondary" onPress={addRule} />
      </Card>

      <Card style={{ gap: spacing.sm }}>
        <Text style={{ color: colors.text, fontWeight: "700" }}>Ação</Text>
        <ChipSelect
          options={[
            { value: "sim", label: "Criar atividade automaticamente" },
            { value: "nao", label: "Nenhuma (só registrar/monitorar)" },
          ]}
          value={actionEnabled ? "sim" : "nao"}
          onChange={(v) => setActionEnabled(v === "sim")}
        />
        {actionEnabled ? (
          <>
            <ChipSelect label="Tipo de atividade" options={ACTIVITY_TYPE_OPTIONS} value={activityType} onChange={setActivityType} />
            <Input label="Descrição da atividade *" value={outcome} onChangeText={setOutcome} placeholder="Ex.: Ligar para o cliente" />
            <Input
              label="Prazo (dias a partir de agora, opcional)"
              value={dueInDays}
              onChangeText={setDueInDays}
              keyboardType="numeric"
              placeholder="Ex.: 2"
            />
          </>
        ) : null}
      </Card>

      <Button label={submitLabel} onPress={handleSubmit} disabled={submitting || !name.trim()} />
    </View>
  );
}
