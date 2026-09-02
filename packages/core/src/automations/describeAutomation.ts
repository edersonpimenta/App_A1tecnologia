import type {
  Automation,
  AutomationAction,
  AutomationConditionOperator,
  AutomationTriggerType,
} from "../types/entities";

export const AUTOMATION_TRIGGER_LABELS: Record<AutomationTriggerType, string> = {
  lead_criado: "um lead é criado",
  deal_parado: "um negócio fica parado no estágio além do prazo",
  deal_estagio_mudou: "um negócio muda de estágio",
  proposta_aceita: "uma proposta é aceita",
  deal_perdido: "um negócio é perdido",
  aniversario_contrato: "um contrato de manutenção se aproxima da renovação",
};

export const AUTOMATION_OPERATOR_LABELS: Record<AutomationConditionOperator, string> = {
  eq: "igual a",
  neq: "diferente de",
  gt: "maior que",
  lt: "menor que",
  contains: "contém",
};

function describeAction(action: AutomationAction): string {
  if (action.type === "criar_atividade") {
    const due = action.dueInDays ? ` em ${action.dueInDays} dia(s)` : "";
    return `criar atividade "${action.outcome ?? "Atividade automática"}"${due}`;
  }
  return action.type;
}

/**
 * Resumo em português de uma automação, para a lista/detalhe na UI. Puro e
 * testado — a avaliação de verdade (o motor que decide se dispara) roda no
 * Postgres (evaluate_automation_condition/run_automation_actions, migration
 * 0015), não aqui; esta função só descreve o que já está configurado.
 */
export function describeAutomation(
  automation: Pick<Automation, "trigger_type" | "condition" | "actions">,
): string {
  const triggerLabel = AUTOMATION_TRIGGER_LABELS[automation.trigger_type] ?? automation.trigger_type;
  const rules = automation.condition?.rules ?? [];
  const conditionText = rules.length
    ? `se ${rules.map((r) => `${r.field} ${AUTOMATION_OPERATOR_LABELS[r.operator]} ${r.value}`).join(" e ")}`
    : "sempre";
  const actionsText = automation.actions.length
    ? automation.actions.map(describeAction).join("; ")
    : "nenhuma ação configurada";

  return `Quando ${triggerLabel}, ${conditionText}: ${actionsText}.`;
}

/**
 * Converte o texto digitado no editor de condição para o tipo JSON correto
 * (number/boolean/string). Importa porque o avaliador no Postgres compara
 * `eq`/`neq` por igualdade estrita de JSON — guardar "60000" como string
 * quando o campo é numérico nunca bateria com o valor real da coluna.
 * `gt`/`lt` não precisam disso (o SQL sempre faz cast para numeric), mas
 * coagir aqui também não atrapalha.
 */
export function coerceAutomationConditionValue(raw: string): string | number | boolean {
  const trimmed = raw.trim();
  if (trimmed === "true") return true;
  if (trimmed === "false") return false;
  if (trimmed !== "" && !Number.isNaN(Number(trimmed))) return Number(trimmed);
  return trimmed;
}
