import React, { useEffect, useState } from "react";
import { Image, Text, View } from "react-native";
import { Button, spacing, useTheme } from "@crm-antena1/ui";
import { deleteSiteSurveyPhoto, listSiteSurveyPhotos, type LocalSiteSurveyPhoto } from "../offline/photoQueue";
import { useCapturePhoto } from "../hooks/useCapturePhoto";
import { useSyncStore } from "../offline/syncStore";

interface SiteSurveyPhotoGalleryProps {
  siteSurveyId: string;
  sectionKey: string;
}

export function SiteSurveyPhotoGallery({ siteSurveyId, sectionKey }: SiteSurveyPhotoGalleryProps) {
  const { colors } = useTheme();
  const { capture, capturing } = useCapturePhoto(siteSurveyId);
  const [photos, setPhotos] = useState<LocalSiteSurveyPhoto[]>([]);
  const dataVersion = useSyncStore((s) => s.dataVersion);

  useEffect(() => {
    let cancelled = false;
    listSiteSurveyPhotos(siteSurveyId, sectionKey).then((rows) => {
      if (!cancelled) setPhotos(rows);
    });
    return () => {
      cancelled = true;
    };
  }, [siteSurveyId, sectionKey, dataVersion]);

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
        {photos.map((photo) => (
          <View key={photo.id} style={{ gap: 4 }}>
            <Image
              source={{ uri: photo.local_uri }}
              style={{ width: 88, height: 88, borderRadius: 8, backgroundColor: colors.surface }}
            />
            <Text
              style={{ color: colors.danger, fontSize: 11, textAlign: "center" }}
              onPress={() => deleteSiteSurveyPhoto(photo.id).then(() => setPhotos((p) => p.filter((x) => x.id !== photo.id)))}
            >
              remover
            </Text>
          </View>
        ))}
      </View>
      <Button
        label={`📷 Tirar foto (${photos.length})`}
        variant="secondary"
        loading={capturing}
        onPress={async () => {
          const photo = await capture(sectionKey);
          if (photo) setPhotos((prev) => [...prev, photo]);
        }}
      />
    </View>
  );
}
