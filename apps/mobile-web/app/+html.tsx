import { ScrollViewStyleReset } from "expo-router/html";
import React from "react";

/**
 * Documento HTML raiz usado apenas no build web (Fase 0 / PWA "Windows").
 * Aqui ficam as tags que fazem o Chrome/Edge oferecerem "Instalar app":
 * manifest.webmanifest (em apps/mobile-web/public/) + theme-color.
 */
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <meta name="theme-color" content="#0A2A43" />
        <meta name="description" content="CRM comercial interno da Antena1 Tecnologia" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" href="/icon-192.png" />

        <ScrollViewStyleReset />
      </head>
      <body>{children}</body>
    </html>
  );
}
