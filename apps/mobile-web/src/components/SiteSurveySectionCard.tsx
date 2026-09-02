import React, { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Badge, Card, spacing, useTheme } from "@crm-antena1/ui";
import type { SiteSurveySection } from "@crm-antena1/core";
import { SiteSurveyFieldInput } from "./SiteSurveyFieldInput";
import { SiteSurveyPhotoGallery } from "./SiteSurveyPhotoGallery";
import { useSaveSiteSurveySection } from "../api/siteSurveys";

interface SiteSurveySectionCardProps {
  siteSurveyId: string;
  section: SiteSurveySection;
  initialAnswers: Record<string, unknown>;
  defaultOpen?: boolean;
}

export function SiteSurveySectionCard({
  siteSurveyId,
  section,
  initialAnswers,
  defaultOpen,
}: SiteSurveySectionCardProps) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(!!defaultOpen);
  const [answers, setAnswers] = useState(initialAnswers);
  const { mutate: saveSection } = useSaveSiteSurveySection(siteSurveyId);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const filledCount = section.fields.filter((f) => {
    const v = answers[f.id];
    return v !== undefined && v !== null && v !== "";
  }).length;

  function handleFieldChange(fieldId: string, value: unknown) {
    const next = { ...answers, [fieldId]: value };
    setAnswers(next);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      saveSection({ sectionKey: section.key, answers: next });
    }, 400);
  }

  useEffect(
    () => () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    },
    [],
  );

  return (
    <Card style={{ gap: spacing.sm }}>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}
      >
        <Text style={{ color: colors.text, fontWeight: "700", flex: 1 }}>{section.title}</Text>
        <Badge
          label={`${filledCount}/${section.fields.length}`}
          tone={filledCount === section.fields.length ? "success" : "neutral"}
        />
      </Pressable>

      {open ? (
        <View style={{ gap: spacing.md }}>
          {section.fields.map((field) => (
            <SiteSurveyFieldInput
              key={field.id}
              field={field}
              value={answers[field.id]}
              onChange={(value) => handleFieldChange(field.id, value)}
            />
          ))}
          {section.allowsPhotos ? (
            <SiteSurveyPhotoGallery siteSurveyId={siteSurveyId} sectionKey={section.key} />
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}
