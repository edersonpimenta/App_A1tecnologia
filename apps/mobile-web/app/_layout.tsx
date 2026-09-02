import "../src/global.css";
import React from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider, useTheme } from "@crm-antena1/ui";
import { SessionProvider } from "../src/lib/SessionProvider";
import { SyncProvider } from "../src/lib/SyncProvider";
import { queryClient } from "../src/lib/queryClient";

function ThemedStack() {
  const { scheme } = useTheme();
  return (
    <>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(app)" />
        <Stack.Screen name="p/[token]" />
        <Stack.Screen name="portal/[token]" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <SessionProvider>
          <SyncProvider>
            <ThemedStack />
          </SyncProvider>
        </SessionProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
