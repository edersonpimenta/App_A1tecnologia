import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import {
  buildDeliveryReportHtml,
  SERVICE_TYPE_LABELS,
  type AcceptanceTerm,
  type ImplementationProject,
  type InstallationChecklist,
  type InstallationChecklistItem,
  type Occurrence,
} from "@crm-antena1/core";
import { supabase } from "../lib/supabase";
import { getSignedChecklistPhotoUrl } from "../api/installationChecklists";
import type { MaterialConsumedWithProduct, MaterialPlannedWithProduct } from "../api/materials";

interface GenerateDeliveryReportParams {
  project: ImplementationProject;
  organizationName: string;
  dealTitle: string;
  checklists: InstallationChecklist[];
  planned: MaterialPlannedWithProduct[];
  consumed: MaterialConsumedWithProduct[];
  occurrences: Occurrence[];
  acceptanceTerm: AcceptanceTerm | null;
}

/** Junta checklist + itens de cada uma buscando os itens no Supabase
 * (não vêm pré-carregados no objeto de checklist). */
async function loadChecklistsWithItems(checklists: InstallationChecklist[]) {
  const result = [];
  for (const checklist of checklists) {
    const { data: items, error } = await supabase
      .from("installation_checklist_items")
      .select("*")
      .eq("checklist_id", checklist.id)
      .order("position");
    if (error) throw error;

    const itemsWithSignedPhotos = await Promise.all(
      (items as InstallationChecklistItem[]).map(async (item) => ({
        label: item.label,
        done: item.done,
        photoUri: item.photo_url ? await getSignedChecklistPhotoUrl(item.photo_url) : null,
      })),
    );

    result.push({ serviceTypeLabel: SERVICE_TYPE_LABELS[checklist.service_type], items: itemsWithSignedPhotos });
  }
  return result;
}

export async function generateAndShareDeliveryReportPdf(params: GenerateDeliveryReportParams): Promise<string> {
  const checklists = await loadChecklistsWithItems(params.checklists);

  const materials = params.planned.map((p) => ({
    productId: p.product_id,
    productName: p.product.name,
    plannedQuantity: p.quantity_planned,
    consumedQuantity: params.consumed
      .filter((c) => c.product_id === p.product_id)
      .reduce((sum, c) => sum + c.quantity_consumed, 0),
  }));

  const html = buildDeliveryReportHtml({
    organizationName: params.organizationName,
    dealTitle: params.dealTitle,
    scope: params.project.scope,
    checklists,
    materials,
    occurrences: params.occurrences.map((o) => ({ description: o.description, resolved: !!o.resolved_at })),
    acceptedBy: params.acceptanceTerm?.signer_name ?? null,
    acceptedAt: params.acceptanceTerm?.accepted_at ?? null,
  });

  const { uri } = await Print.printToFileAsync({ html });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle: "Relatório de entrega técnica" });
  }

  return uri;
}
