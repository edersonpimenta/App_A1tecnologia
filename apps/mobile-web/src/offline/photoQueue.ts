import * as Crypto from "expo-crypto";
import * as FileSystem from "expo-file-system/legacy";
import { getDb } from "./db";
import { supabase } from "../lib/supabase";
import { useSyncStore } from "./syncStore";

export interface LocalSiteSurveyPhoto {
  id: string;
  site_survey_id: string;
  section_key: string;
  local_uri: string;
  remote_path: string | null;
  latitude: number | null;
  longitude: number | null;
  taken_at: string;
  created_by: string | null;
  uploaded: number;
}

const PHOTOS_DIR = `${FileSystem.documentDirectory}site-survey-photos/`;

async function ensurePhotosDir() {
  const info = await FileSystem.getInfoAsync(PHOTOS_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(PHOTOS_DIR, { intermediates: true });
  }
}

/** Copia a foto capturada para um diretório persistente do app (a cache
 * pode ser limpa pelo SO a qualquer momento) e registra localmente,
 * pronta para entrar na fila de upload. */
export async function saveSiteSurveyPhoto(params: {
  siteSurveyId: string;
  sectionKey: string;
  sourceUri: string;
  latitude: number | null;
  longitude: number | null;
  createdBy: string | null;
}): Promise<LocalSiteSurveyPhoto> {
  await ensurePhotosDir();
  const id = Crypto.randomUUID();
  const destUri = `${PHOTOS_DIR}${id}.jpg`;
  await FileSystem.copyAsync({ from: params.sourceUri, to: destUri });

  const db = await getDb();
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO site_survey_photos
       (id, site_survey_id, section_key, local_uri, remote_path, latitude, longitude, taken_at, created_by, uploaded)
     VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?, 0)`,
    [id, params.siteSurveyId, params.sectionKey, destUri, params.latitude, params.longitude, now, params.createdBy],
  );

  useSyncStore.getState().bumpDataVersion();

  return {
    id,
    site_survey_id: params.siteSurveyId,
    section_key: params.sectionKey,
    local_uri: destUri,
    remote_path: null,
    latitude: params.latitude,
    longitude: params.longitude,
    taken_at: now,
    created_by: params.createdBy,
    uploaded: 0,
  };
}

const SIGNATURES_DIR = `${FileSystem.documentDirectory}site-survey-signatures/`;

/** Copia a assinatura capturada (SignaturePad) para um diretório persistente
 * — mesma lógica das fotos, mas 1 arquivo por visita técnica (sobrescreve
 * se o responsável assinar de novo). */
export async function persistSignatureFile(sourceUri: string, siteSurveyId: string): Promise<string> {
  const info = await FileSystem.getInfoAsync(SIGNATURES_DIR);
  if (!info.exists) await FileSystem.makeDirectoryAsync(SIGNATURES_DIR, { intermediates: true });

  const destUri = `${SIGNATURES_DIR}${siteSurveyId}.png`;
  await FileSystem.copyAsync({ from: sourceUri, to: destUri });
  return destUri;
}

/** Se `signatureUrl` ainda for um arquivo local (assinatura feita offline,
 * nunca sincronizada), sobe pro Storage e devolve o caminho remoto — usado
 * pelo motor de sync antes de enviar a linha de site_surveys. Se já for um
 * caminho remoto (ou nulo), devolve como está. */
export async function uploadSignatureIfLocal(
  siteSurveyId: string,
  signatureUrl: string | null,
): Promise<string | null> {
  if (!signatureUrl || !signatureUrl.startsWith(FileSystem.documentDirectory ?? "\0")) {
    return signatureUrl;
  }

  const remotePath = `${siteSurveyId}/signature.png`;
  const response = await fetch(signatureUrl);
  const blob = await response.blob();
  const { error } = await supabase.storage
    .from("site-survey-photos")
    .upload(remotePath, blob, { contentType: "image/png", upsert: true });
  if (error) throw error;
  return remotePath;
}

export async function listSiteSurveyPhotos(
  siteSurveyId: string,
  sectionKey?: string,
): Promise<LocalSiteSurveyPhoto[]> {
  const db = await getDb();
  const rows = sectionKey
    ? await db.getAllAsync<LocalSiteSurveyPhoto>(
        `SELECT * FROM site_survey_photos WHERE site_survey_id = ? AND section_key = ? ORDER BY taken_at ASC`,
        [siteSurveyId, sectionKey],
      )
    : await db.getAllAsync<LocalSiteSurveyPhoto>(
        `SELECT * FROM site_survey_photos WHERE site_survey_id = ? ORDER BY taken_at ASC`,
        [siteSurveyId],
      );
  return rows;
}

export async function deleteSiteSurveyPhoto(id: string): Promise<void> {
  const db = await getDb();
  const photo = await db.getFirstAsync<LocalSiteSurveyPhoto>(`SELECT * FROM site_survey_photos WHERE id = ?`, [id]);
  await db.runAsync(`DELETE FROM site_survey_photos WHERE id = ?`, [id]);
  if (photo) {
    await FileSystem.deleteAsync(photo.local_uri, { idempotent: true });
    if (photo.remote_path) {
      await supabase.storage.from("site-survey-photos").remove([photo.remote_path]);
    }
  }
  useSyncStore.getState().bumpDataVersion();
}

/** Sobe para o Storage as fotos ainda não enviadas e grava a linha
 * correspondente em site_survey_photos no Supabase. Parte do runFullSync. */
export async function pushPendingPhotos(): Promise<void> {
  const db = await getDb();
  const pending = await db.getAllAsync<LocalSiteSurveyPhoto>(
    `SELECT * FROM site_survey_photos WHERE uploaded = 0`,
  );

  for (const photo of pending) {
    try {
      const remotePath = `${photo.site_survey_id}/${photo.id}.jpg`;
      const fileInfo = await FileSystem.getInfoAsync(photo.local_uri);
      if (!fileInfo.exists) {
        // Arquivo sumiu do dispositivo (ex.: app reinstalado) — descarta a pendência.
        await db.runAsync(`DELETE FROM site_survey_photos WHERE id = ?`, [photo.id]);
        continue;
      }

      const response = await fetch(photo.local_uri);
      const blob = await response.blob();

      const { error: uploadError } = await supabase.storage
        .from("site-survey-photos")
        .upload(remotePath, blob, { contentType: "image/jpeg", upsert: true });
      if (uploadError) throw uploadError;

      const { error: insertError } = await supabase.from("site_survey_photos").upsert({
        id: photo.id,
        site_survey_id: photo.site_survey_id,
        section_key: photo.section_key,
        photo_url: remotePath,
        latitude: photo.latitude,
        longitude: photo.longitude,
        taken_at: photo.taken_at,
        created_by: photo.created_by,
      });
      if (insertError) throw insertError;

      await db.runAsync(`UPDATE site_survey_photos SET remote_path = ?, uploaded = 1 WHERE id = ?`, [
        remotePath,
        photo.id,
      ]);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn(`[sync] falha ao enviar foto ${photo.id}:`, err);
      break; // provavelmente offline — tenta de novo na próxima sincronização
    }
  }
}
