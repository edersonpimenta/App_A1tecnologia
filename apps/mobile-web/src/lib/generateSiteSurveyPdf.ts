import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { buildSiteSurveyHtml, type SiteSurveyPdfPhoto } from "@crm-antena1/core";
import { listSiteSurveyPhotos } from "../offline/photoQueue";
import type { SiteSurvey } from "../api/siteSurveys";

interface GeneratePdfParams {
  survey: SiteSurvey;
  organizationName: string;
  dealTitle: string;
  responsibleName: string;
}

/** Gera o PDF localmente (expo-print, sem servidor) e abre o menu de
 * compartilhar do sistema — funciona offline; as fotos/assinatura usadas
 * são as cópias locais no dispositivo. */
export async function generateAndShareSiteSurveyPdf(params: GeneratePdfParams): Promise<string> {
  const photos = await listSiteSurveyPhotos(params.survey.id);
  const photosBySection: Record<string, SiteSurveyPdfPhoto[]> = {};
  for (const photo of photos) {
    const list = photosBySection[photo.section_key] ?? (photosBySection[photo.section_key] = []);
    list.push({ uri: photo.local_uri, latitude: photo.latitude, longitude: photo.longitude });
  }

  const html = buildSiteSurveyHtml({
    organizationName: params.organizationName,
    dealTitle: params.dealTitle,
    responsibleName: params.responsibleName,
    createdAt: params.survey.created_at,
    sections: params.survey.sections,
    photosBySection,
    signatureUri: params.survey.signature_url,
  });

  const { uri } = await Print.printToFileAsync({ html });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: "application/pdf",
      dialogTitle: "Relatório de levantamento técnico",
    });
  }

  return uri;
}
