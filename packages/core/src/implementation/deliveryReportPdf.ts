import { calculateMaterialOverruns } from "./materials";

export interface DeliveryReportChecklistItem {
  label: string;
  done: boolean;
  photoUri?: string | null;
}

export interface DeliveryReportChecklist {
  serviceTypeLabel: string;
  items: DeliveryReportChecklistItem[];
}

export interface DeliveryReportMaterial {
  productId: string;
  productName: string;
  plannedQuantity: number;
  consumedQuantity: number;
}

export interface DeliveryReportOccurrence {
  description: string;
  resolved: boolean;
}

export interface DeliveryReportData {
  organizationName: string;
  dealTitle: string;
  scope: string | null;
  checklists: DeliveryReportChecklist[];
  materials: DeliveryReportMaterial[];
  occurrences: DeliveryReportOccurrence[];
  acceptedBy: string | null;
  acceptedAt: string | null;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatDateBR(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("pt-BR", { timeZone: "UTC" });
}

/**
 * Relatório de entrega técnica — seção 5.8 do briefing ("fotos, testes
 * realizados, ... assinatura do cliente"). Gerado localmente (expo-print no
 * app), mesmo padrão de visita técnica (Fase 3) e proposta (Fase 4).
 */
export function buildDeliveryReportHtml(data: DeliveryReportData): string {
  const checklistsHtml = data.checklists
    .map((checklist) => {
      const itemsHtml = checklist.items
        .map(
          (item) => `
          <tr>
            <td>${item.done ? "✓" : "○"} ${escapeHtml(item.label)}</td>
            <td>${item.photoUri ? `<img src="${item.photoUri}" class="photo" />` : "—"}</td>
          </tr>`,
        )
        .join("");
      return `
        <section class="section">
          <h2>Checklist — ${escapeHtml(checklist.serviceTypeLabel)}</h2>
          <table>${itemsHtml}</table>
        </section>`;
    })
    .join("");

  const overruns = calculateMaterialOverruns(
    data.materials.map((m) => ({
      productId: m.productId,
      productName: m.productName,
      plannedQuantity: m.plannedQuantity,
      consumedQuantity: m.consumedQuantity,
    })),
  );
  const materialsHtml =
    overruns.length > 0
      ? `
      <section class="section">
        <h2>Materiais</h2>
        <table>
          <tr><th>Item</th><th class="num">Previsto</th><th class="num">Consumido</th><th>Status</th></tr>
          ${overruns
            .map(
              (m) =>
                `<tr><td>${escapeHtml(m.productName)}</td><td class="num">${m.plannedQuantity}</td><td class="num">${m.consumedQuantity}</td><td>${m.isOverrun ? `<span class="overrun">Estouro (+${m.overrunQuantity})</span>` : "OK"}</td></tr>`,
            )
            .join("")}
        </table>
      </section>`
      : "";

  const occurrencesHtml =
    data.occurrences.length > 0
      ? `
      <section class="section">
        <h2>Ocorrências</h2>
        <ul>
          ${data.occurrences.map((o) => `<li>${o.resolved ? "✓" : "⚠"} ${escapeHtml(o.description)}</li>`).join("")}
        </ul>
      </section>`
      : "";

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<style>
  body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: #14181F; padding: 24px; }
  h1 { color: #0A2A43; font-size: 20px; margin-bottom: 4px; }
  .subtitle { color: #6B7280; font-size: 12px; margin-bottom: 24px; }
  .section { margin-bottom: 24px; page-break-inside: avoid; }
  .section h2 { color: #0F3D63; font-size: 14px; border-bottom: 1px solid #D0D5DD; padding-bottom: 4px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 8px; }
  th { text-align: left; color: #6B7280; font-weight: 600; border-bottom: 1px solid #D0D5DD; padding: 4px; }
  td { padding: 4px; border-bottom: 1px solid #F2F4F7; }
  .num { text-align: right; }
  .photo { width: 60px; height: 60px; object-fit: cover; border-radius: 4px; }
  .overrun { color: #E5484D; font-weight: 600; }
  .signature { margin-top: 32px; border-top: 1px solid #D0D5DD; padding-top: 16px; font-size: 13px; }
</style>
</head>
<body>
  <h1>Relatório de entrega técnica — ${escapeHtml(data.organizationName)}</h1>
  <div class="subtitle">Negócio: ${escapeHtml(data.dealTitle)}</div>

  ${data.scope ? `<section class="section"><h2>Escopo</h2><p>${escapeHtml(data.scope)}</p></section>` : ""}

  ${checklistsHtml}
  ${materialsHtml}
  ${occurrencesHtml}

  <div class="signature">
    ${
      data.acceptedBy
        ? `Aceite confirmado por <strong>${escapeHtml(data.acceptedBy)}</strong> em ${formatDateBR(data.acceptedAt)}.`
        : "Termo de aceite ainda não assinado pelo cliente."
    }
  </div>
</body>
</html>`;
}
