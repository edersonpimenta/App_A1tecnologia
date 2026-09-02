import { GPON_VS_WIFI_CORRIDOR_COMPARISON } from "./architectureComparison";
import type { ProposalTotals } from "./calculations";

export interface ProposalPdfItem {
  productName: string;
  category: string | null;
  quantity: number;
  unitPrice: number;
}

export interface ProposalPdfData {
  organizationName: string;
  dealTitle: string;
  version: number;
  scope: string | null;
  items: ProposalPdfItem[];
  totals: ProposalTotals;
  discountPct: number;
  validUntil: string | null;
  includeArchitectureComparison: boolean;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatCurrencyBRL(value: number): string {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatDateBR(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("pt-BR", { timeZone: "UTC" });
}

/**
 * Gera o HTML da proposta comercial — consumido por expo-print no app,
 * exatamente como o relatório de visita técnica (Fase 3). Função pura,
 * testável sem ambiente React Native.
 */
export function buildProposalHtml(data: ProposalPdfData): string {
  const itemsHtml = data.items
    .map(
      (item) => `
        <tr>
          <td>${escapeHtml(item.productName)}</td>
          <td>${escapeHtml(item.category ?? "—")}</td>
          <td class="num">${item.quantity}</td>
          <td class="num">${formatCurrencyBRL(item.unitPrice)}</td>
          <td class="num">${formatCurrencyBRL(item.quantity * item.unitPrice)}</td>
        </tr>`,
    )
    .join("");

  const comparisonHtml = data.includeArchitectureComparison
    ? `
      <section class="section">
        <h2>Comparativo de arquitetura — GPON com ONT x Wi-Fi em corredor</h2>
        <table class="comparison">
          <tr><th></th><th>Wi-Fi em corredor</th><th>GPON com ONT na UH</th></tr>
          ${GPON_VS_WIFI_CORRIDOR_COMPARISON.map(
            (row) =>
              `<tr><td class="aspect">${escapeHtml(row.aspect)}</td><td>${escapeHtml(row.wifiCorridor)}</td><td>${escapeHtml(row.gponOnt)}</td></tr>`,
          ).join("")}
        </table>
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
  .comparison th, .comparison td { font-size: 11px; }
  .aspect { font-weight: 600; color: #0F3D63; }
  .totals { margin-top: 16px; font-size: 13px; }
  .totals .row { display: flex; justify-content: space-between; padding: 2px 0; }
  .totals .grand { font-size: 16px; font-weight: 700; color: #0A2A43; border-top: 1px solid #D0D5DD; padding-top: 6px; margin-top: 6px; }
  .footer { margin-top: 32px; color: #6B7280; font-size: 11px; border-top: 1px solid #D0D5DD; padding-top: 12px; }
</style>
</head>
<body>
  <h1>Proposta comercial — ${escapeHtml(data.organizationName)}</h1>
  <div class="subtitle">
    Negócio: ${escapeHtml(data.dealTitle)} · Versão ${data.version} · Válida até ${formatDateBR(data.validUntil)}
  </div>

  ${data.scope ? `<section class="section"><h2>Escopo</h2><p>${escapeHtml(data.scope)}</p></section>` : ""}

  <section class="section">
    <h2>Itens da proposta</h2>
    <table>
      <tr><th>Item</th><th>Categoria</th><th class="num">Qtd.</th><th class="num">Preço unit.</th><th class="num">Total</th></tr>
      ${itemsHtml}
    </table>

    <div class="totals">
      <div class="row"><span>CAPEX (investimento inicial)</span><span>${formatCurrencyBRL(data.totals.capexValue)}</span></div>
      <div class="row"><span>OPEX (recorrência mensal)</span><span>${formatCurrencyBRL(data.totals.opexValue)}</span></div>
      <div class="row"><span>Subtotal</span><span>${formatCurrencyBRL(data.totals.subtotal)}</span></div>
      ${data.discountPct > 0 ? `<div class="row"><span>Desconto (${data.discountPct}%)</span><span>-${formatCurrencyBRL(data.totals.subtotal - data.totals.totalAfterDiscount)}</span></div>` : ""}
      <div class="row grand"><span>Total</span><span>${formatCurrencyBRL(data.totals.totalAfterDiscount)}</span></div>
    </div>
  </section>

  ${comparisonHtml}

  <div class="footer">
    Antena1 Tecnologia — proposta gerada automaticamente pelo CRM interno.
  </div>
</body>
</html>`;
}
