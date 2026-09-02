import React, { useState } from "react";
import { Text, View } from "react-native";
import { Button, Card, Input, Screen, spacing, useTheme } from "@crm-antena1/ui";
import { useSession } from "../../src/lib/SessionProvider";

export default function LoginScreen() {
  const { signInWithPassword, signInWithGoogle } = useSession();
  const { colors } = useTheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    setError(null);
    setSubmitting(true);
    const { error: signInError } = await signInWithPassword(email, password);
    setSubmitting(false);
    if (signInError) setError(signInError);
  }

  async function handleGoogle() {
    setError(null);
    const { error: signInError } = await signInWithGoogle();
    if (signInError) setError(signInError);
  }

  return (
    <Screen scroll>
      <View style={{ flex: 1, justifyContent: "center", gap: spacing.lg }}>
        <View style={{ alignItems: "center", gap: spacing.xs }}>
          <Text style={{ color: colors.primary, fontSize: 28, fontWeight: "700" }}>
            CRM Antena1
          </Text>
          <Text style={{ color: colors.textMuted }}>Acesso restrito à equipe Antena1</Text>
        </View>

        <Card style={{ gap: spacing.md }}>
          <Input
            label="E-mail"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            placeholder="voce@antena1.com.br"
          />
          <Input
            label="Senha"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
          />
          {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
          <Button label="Entrar" onPress={handleSubmit} loading={submitting} />
          <Button label="Entrar com Google" variant="secondary" onPress={handleGoogle} />
        </Card>
      </View>
    </Screen>
  );
}
