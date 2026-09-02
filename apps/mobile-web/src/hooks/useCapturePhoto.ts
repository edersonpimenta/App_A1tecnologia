import { useState } from "react";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { saveSiteSurveyPhoto } from "../offline/photoQueue";
import { useSession } from "../lib/SessionProvider";

/** Câmera + geolocalização no momento da foto — seção 5.9/3 do briefing
 * ("câmera integrada para fotos da visita técnica", fotos geolocalizadas). */
export function useCapturePhoto(siteSurveyId: string) {
  const { profile } = useSession();
  const [capturing, setCapturing] = useState(false);

  async function capture(sectionKey: string) {
    setCapturing(true);
    try {
      const cameraPermission = await ImagePicker.requestCameraPermissionsAsync();
      if (!cameraPermission.granted) {
        throw new Error("Permissão de câmera negada.");
      }

      const result = await ImagePicker.launchCameraAsync({
        quality: 0.7,
        allowsEditing: false,
      });
      if (result.canceled || !result.assets?.[0]) return null;

      let latitude: number | null = null;
      let longitude: number | null = null;
      try {
        const locationPermission = await Location.requestForegroundPermissionsAsync();
        if (locationPermission.granted) {
          const position = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          latitude = position.coords.latitude;
          longitude = position.coords.longitude;
        }
      } catch {
        // Sem GPS disponível (ex.: prédio fechado) — segue sem coordenadas,
        // a foto não deixa de ser salva por causa disso.
      }

      return await saveSiteSurveyPhoto({
        siteSurveyId,
        sectionKey,
        sourceUri: result.assets[0].uri,
        latitude,
        longitude,
        createdBy: profile?.id ?? null,
      });
    } finally {
      setCapturing(false);
    }
  }

  return { capture, capturing };
}
