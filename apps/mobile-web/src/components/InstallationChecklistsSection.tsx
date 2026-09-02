import React, { useState } from "react";
import { Image, Linking, Text, View } from "react-native";
import { Badge, Button, Card, ChipSelect, spacing, useTheme } from "@crm-antena1/ui";
import { calculateChecklistProgress, SERVICE_TYPE_LABELS, type InstallationServiceType } from "@crm-antena1/core";
import {
  getSignedChecklistPhotoUrl,
  useCapturePhotoForChecklistItem,
  useChecklistItems,
  useCreateChecklist,
  useInstallationChecklists,
  useToggleChecklistItem,
} from "../api/installationChecklists";
import { useSession } from "../lib/SessionProvider";

const SERVICE_TYPE_OPTIONS = Object.entries(SERVICE_TYPE_LABELS).map(([value, label]) => ({
  value: value as InstallationServiceType,
  label,
}));

function ChecklistItemRow({ checklistId, item }: { checklistId: string; item: { id: string; label: string; done: boolean; photo_url: string | null } }) {
  const { colors } = useTheme();
  const { profile } = useSession();
  const { mutate: toggleItem } = useToggleChecklistItem(checklistId);
  const { mutate: capturePhoto, isPending: capturing } = useCapturePhotoForChecklistItem(checklistId);

  return (
    <View style={{ gap: spacing.xs }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
        <Text
          style={{ color: item.done ? colors.success : colors.text, flex: 1 }}
          onPress={() => toggleItem({ id: item.id, done: !item.done, doneBy: profile?.id ?? null })}
        >
          {item.done ? "✓ " : "○ "}
          {item.label}
        </Text>
        <Button
          label="📷"
          variant="secondary"
          loading={capturing}
          onPress={() => capturePhoto({ itemId: item.id, doneBy: profile?.id ?? null })}
        />
      </View>
      {item.photo_url ? (
        <ChecklistItemPhoto path={item.photo_url} />
      ) : null}
    </View>
  );
}

function ChecklistItemPhoto({ path }: { path: string }) {
  const [uri, setUri] = useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    getSignedChecklistPhotoUrl(path).then((signedUrl) => {
      if (!cancelled) setUri(signedUrl);
    });
    return () => {
      cancelled = true;
    };
  }, [path]);

  if (!uri) return null;
  return (
    <Image
      source={{ uri }}
      style={{ width: 64, height: 64, borderRadius: 6 }}
      onError={() => Linking.openURL(uri).catch(() => {})}
    />
  );
}

interface InstallationChecklistsSectionProps {
  projectId: string;
}

function ChecklistCard({ checklistId, serviceType }: { checklistId: string; serviceType: InstallationServiceType }) {
  const { colors } = useTheme();
  const { data: items } = useChecklistItems(checklistId);
  const progress = calculateChecklistProgress(items ?? []);

  return (
    <Card style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Text style={{ color: colors.text, fontWeight: "700" }}>{SERVICE_TYPE_LABELS[serviceType]}</Text>
        <Badge label={`${progress.done}/${progress.total}`} tone={progress.percent === 100 ? "success" : "neutral"} />
      </View>
      {(items ?? []).map((item) => (
        <ChecklistItemRow key={item.id} checklistId={checklistId} item={item} />
      ))}
    </Card>
  );
}

export function InstallationChecklistsSection({ projectId }: InstallationChecklistsSectionProps) {
  const { colors } = useTheme();
  const { data: checklists } = useInstallationChecklists(projectId);
  const { mutate: createChecklist, isPending } = useCreateChecklist(projectId);
  const [showAdd, setShowAdd] = useState(false);

  const existingTypes = new Set((checklists ?? []).map((c) => c.service_type));
  const availableTypes = SERVICE_TYPE_OPTIONS.filter((o) => !existingTypes.has(o.value));

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16 }}>Checklist de instalação</Text>
        <Button label={showAdd ? "Fechar" : "+ Checklist"} variant="secondary" onPress={() => setShowAdd((v) => !v)} />
      </View>

      {showAdd && availableTypes.length > 0 ? (
        <ChipSelect
          options={availableTypes}
          value={null}
          onChange={(serviceType) => {
            createChecklist(serviceType);
            setShowAdd(false);
          }}
        />
      ) : null}

      {isPending ? <Text style={{ color: colors.textMuted }}>Criando checklist...</Text> : null}

      {(checklists ?? []).map((checklist) => (
        <ChecklistCard key={checklist.id} checklistId={checklist.id} serviceType={checklist.service_type} />
      ))}
    </View>
  );
}
