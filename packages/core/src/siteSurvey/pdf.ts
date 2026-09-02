import { SITE_SURVEY_SECTIONS, type SiteSurveyAnswers, type SiteSurveyField } from "./checklist";

export interface SiteSurveyPdfPhoto {
  uri: string;
  latitude: number | null;
  longitude: number | null;
}

export interface SiteSurveyPdfData {
  organizationName: string;
  dealTitle: string;
  responsibleName: string;
  createdAt: string; // ISO
  sections: SiteSurveyAnswers;
  photosBySection: Record<string, SiteSurveyPdfPhoto[]>;
  signatureUri: string | null;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatFieldValue(field: SiteSurveyField, value: unknown): string {
  if (value === undefined || value === null || value === "") return "—";
  if (field.type === "boolean") return value ? "Sim" : "Não";
  if (field.type === "select") {
    const option = field.options?.find((o) => o.value === value);
    return option ? escapeHtml(option.label) : escapeHtml(String(value));
  }
  const suffix = field.type === "number" && field.unit ? ` ${escapeHtml(field.unit)}` : "";
  return `${escapeHtml(String(value))}${suffix}`;
}

function formatDateBR(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("pt-BR", { timeZone: "UTC" });
}

/**
 * Gera o HTML do relatório de levantamento técnico — consumido por
 * expo-print (Print.printToFileAsync) no app para virar PDF localmente,
 * sem depender de servidor (offline-first). Função pura para poder testar
 * o conteúdo sem precisar de ambiente React Native.
 */
export function buildSiteSurveyHtml(data: SiteSurveyPdfData): string {
  const sectionsHtml = SITE_SURVEY_SECTIONS.map((section) => {
    const answers = data.sections[section.key] ?? {};
    const fieldsHtml = section.fields
      .map(
        (field) =>
          `<tr><td class="field-label">${escapeHtml(field.label)}</td><td class="field-value">${formatFieldValue(field, answers[field.id])}</td></tr>`,
      )
      .join("");

    const photos = data.photosBySection[section.key] ?? [];
    const photosHtml =
      photos.length > 0
        ? `<div class="photos">${photos
            .map(
              (p) =>
                `<img src="${p.uri}" class="photo" />${
                  p.latitude != null && p.longitude != null
                    ? `<div class="photo-geo">${p.latitude.toFixed(5)}, ${p.longitude.toFixed(5)}</div>`
                    : ""
                }`,
            )
            .join("")}</div>`
        : "";

    return `
      <section class="section">
        <h2>${escapeHtml(section.title)}</h2>
        <table>${fieldsHtml}</table>
        ${photosHtml}
      </section>
    `;
  }).join("");

  const signatureHtml = data.signatureUri
    ? `<div class="signature"><p>Responsável pelo levantamento: ${escapeHtml(data.responsibleName)}</p><img src="${data.signatureUri}" class="signature-img" /></div>`
    : `<div class="signature"><p>Responsável pelo levantamento: ${escapeHtml(data.responsibleName)} (não assinado)</p></div>`;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<style>
  body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: #14181F; padding: 24px; }
  h1 { color: #0A2A43; font-size: 20px; margin-bottom: 4px; }
  .subtitle { color: #6B7280; font-size: 12px; margin-bottom: 24px; }
  .section { margin-bottom: 20px; page-break-inside: avoid; }
  .section h2 { color: #0F3D63; font-size: 14px; border-bottom: 1px solid #D0D5DD; padding-bottom: 4px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  td { padding: 3px 0; vertical-align: top; }
  .field-label { color: #6B7280; width: 45%; }
  .field-value { color: #14181F; font-weight: 600; }
  .photos { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
  .photo { width: 140px; height: 140px; object-fit: cover; border-radius: 6px; }
  .photo-geo { font-size: 9px; color: #6B7280; }
  .signature { margin-top: 32px; border-top: 1px solid #D0D5DD; padding-top: 16px; }
  .signature-img { width: 220px; }
</style>
</head>
<body>
  <h1>Levantamento técnico — ${escapeHtml(data.organizationName)}</h1>
  <div class="subtitle">
    Negócio: ${escapeHtml(data.dealTitle)} · Data: ${formatDateBR(data.createdAt)}
  </div>
  ${sectionsHtml}
  ${signatureHtml}
</body>
</html>`;
}
