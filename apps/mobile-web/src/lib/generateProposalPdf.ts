import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { buildProposalHtml, calculateProposalTotals, type Proposal, type ProposalProduct } from "@crm-antena1/core";

function isRecurringCategory(category: string | null): boolean {
  return (category ?? "").toLowerCase().includes("recor");
}

interface GenerateProposalPdfParams {
  proposal: Proposal;
  items: ProposalProduct[];
  organizationName: string;
  dealTitle: string;
}

/** PDF gerado localmente (expo-print), mesmo padrão do relatório de visita
 * técnica (Fase 3) — funciona offline, abre o menu de compartilhar do
 * sistema para enviar por WhatsApp/e-mail/o que o usuário escolher. */
export async function generateAndShareProposalPdf(params: GenerateProposalPdfParams): Promise<string> {
  const totals = calculateProposalTotals(
    params.items.map((item) => ({
      quantity: item.quantity,
      unitPrice: item.unit_price,
      unitCost: item.unit_cost,
      isRecurring: isRecurringCategory(item.category),
    })),
    params.proposal.discount_pct,
  );

  const html = buildProposalHtml({
    organizationName: params.organizationName,
    dealTitle: params.dealTitle,
    version: params.proposal.version,
    scope: params.proposal.scope,
    items: params.items.map((item) => ({
      productName: item.product_name,
      category: item.category,
      quantity: item.quantity,
      unitPrice: item.unit_price,
    })),
    totals,
    discountPct: params.proposal.discount_pct,
    validUntil: params.proposal.valid_until,
    includeArchitectureComparison: params.proposal.include_architecture_comparison,
  });

  const { uri } = await Print.printToFileAsync({ html });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle: "Proposta comercial" });
  }

  return uri;
}
