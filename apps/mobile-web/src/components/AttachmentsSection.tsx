import React from "react";
import { Linking, Text, View } from "react-native";
import { Button, Card, spacing, useTheme } from "@crm-antena1/ui";
import { getSignedAttachmentUrl, useAttachments, useUploadAttachment } from "../api/attachments";
import { formatDateBR } from "../lib/formatters";

interface AttachmentsSectionProps {
  dealId?: string;
  organizationId?: string;
}

function formatSize(bytes: number | null) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AttachmentsSection({ dealId, organizationId }: AttachmentsSectionProps) {
  const { colors } = useTheme();
  const filter = { dealId, organizationId };
  const { data: attachments } = useAttachments(filter);
  const { mutate: upload, isPending } = useUploadAttachment(filter);

  async function handleOpen(path: string) {
    const url = await getSignedAttachmentUrl(path);
    Linking.openURL(url);
  }

  return (
    <View style={{ gap: spacing.sm }}>
      <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16 }}>Anexos</Text>

      <Button label="Anexar arquivo" variant="secondary" loading={isPending} onPress={() => upload()} />

      {(attachments ?? []).length === 0 ? (
        <Text style={{ color: colors.textMuted }}>Nenhum anexo ainda.</Text>
      ) : (
        (attachments ?? []).map((attachment) => (
          <Card key={attachment.id} onPress={() => handleOpen(attachment.file_url)}>
            <Text style={{ color: colors.primary, fontWeight: "600" }}>{attachment.file_name}</Text>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>
              {formatSize(attachment.size_bytes)} · {formatDateBR(attachment.created_at)}
            </Text>
          </Card>
        ))
      )}
    </View>
  );
}
