import React, { useState } from "react";
import { Text, View } from "react-native";
import { Button, Card, ChipSelect, Input, spacing, useTheme } from "@crm-antena1/ui";
import type { ContactDecisionRole } from "@crm-antena1/core";
import type { ContactInput } from "../api/contacts";
import { DECISION_ROLE_LABELS } from "../lib/formatters";

const ROLE_OPTIONS = Object.entries(DECISION_ROLE_LABELS).map(([value, label]) => ({
  value: value as ContactDecisionRole,
  label,
}));

interface ContactFormProps {
  initialValues?: Partial<ContactInput>;
  submitLabel: string;
  submitting?: boolean;
  onSubmit: (values: Partial<ContactInput>) => void;
}

export function ContactForm({ initialValues, submitLabel, submitting, onSubmit }: ContactFormProps) {
  const { colors } = useTheme();
  const [name, setName] = useState(initialValues?.name ?? "");
  const [jobTitle, setJobTitle] = useState(initialValues?.job_title ?? "");
  const [decisionRole, setDecisionRole] = useState<ContactDecisionRole>(
    initialValues?.decision_role ?? "influenciador",
  );
  const [phone, setPhone] = useState(initialValues?.phone ?? "");
  const [whatsapp, setWhatsapp] = useState(initialValues?.whatsapp ?? "");
  const [email, setEmail] = useState(initialValues?.email ?? "");
  const [lgpdOptIn, setLgpdOptIn] = useState(initialValues?.lgpd_opt_in ?? false);
  const [error, setError] = useState<string | null>(null);

  function handleSubmit() {
    if (!name.trim()) {
      setError("Informe o nome do contato.");
      return;
    }
    setError(null);
    onSubmit({
      name: name.trim(),
      job_title: jobTitle.trim() || null,
      decision_role: decisionRole,
      phone: phone.trim() || null,
      whatsapp: whatsapp.trim() || null,
      email: email.trim() || null,
      lgpd_opt_in: lgpdOptIn,
    });
  }

  return (
    <View style={{ gap: spacing.md }}>
      <Input label="Nome *" value={name} onChangeText={setName} placeholder="Maria Silva" />
      <Input label="Cargo" value={jobTitle ?? ""} onChangeText={setJobTitle} placeholder="Gerente Geral" />
      <ChipSelect label="Papel na decisão" options={ROLE_OPTIONS} value={decisionRole} onChange={setDecisionRole} />
      <Input label="Telefone" value={phone ?? ""} onChangeText={setPhone} keyboardType="phone-pad" />
      <Input
        label="WhatsApp"
        value={whatsapp ?? ""}
        onChangeText={setWhatsapp}
        keyboardType="phone-pad"
        placeholder="+55 84 99999-9999"
      />
      <Input label="E-mail" value={email ?? ""} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />

      <Card>
        <Button
          label={lgpdOptIn ? "✓ Consentimento LGPD registrado" : "Registrar consentimento LGPD"}
          variant={lgpdOptIn ? "primary" : "secondary"}
          onPress={() => setLgpdOptIn((prev) => !prev)}
        />
      </Card>

      {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
      <Button label={submitLabel} onPress={handleSubmit} loading={submitting} />
    </View>
  );
}
