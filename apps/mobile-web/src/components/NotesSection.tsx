import React, { useState } from "react";
import { Text, View } from "react-native";
import { Button, Card, Input, spacing, useTheme } from "@crm-antena1/ui";
import { useCreateNote, useNotes } from "../api/notes";
import { formatDateBR } from "../lib/formatters";

interface NotesSectionProps {
  dealId?: string;
  organizationId?: string;
}

export function NotesSection({ dealId, organizationId }: NotesSectionProps) {
  const { colors } = useTheme();
  const filter = { dealId, organizationId };
  const { data: notes } = useNotes(filter);
  const { mutate: createNote, isPending } = useCreateNote(filter);
  const [body, setBody] = useState("");

  return (
    <View style={{ gap: spacing.sm }}>
      <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16 }}>Notas</Text>

      <Card style={{ gap: spacing.sm }}>
        <Input placeholder="Escreva uma nota..." value={body} onChangeText={setBody} multiline />
        <Button
          label="Adicionar nota"
          loading={isPending}
          onPress={() => createNote(body, { onSuccess: () => setBody("") })}
        />
      </Card>

      {(notes ?? []).length === 0 ? (
        <Text style={{ color: colors.textMuted }}>Nenhuma nota ainda.</Text>
      ) : (
        (notes ?? []).map((note) => (
          <Card key={note.id}>
            <Text style={{ color: colors.text }}>{note.body}</Text>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>
              {formatDateBR(note.created_at)}
            </Text>
          </Card>
        ))
      )}
    </View>
  );
}
