import React, { useEffect, useRef } from "react";
import { AppState } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { runFullSync } from "../offline/syncEngine";
import { useSyncStore } from "../offline/syncStore";
import { useSession } from "./SessionProvider";

/**
 * Dispara sincronização ao logar, ao a conectividade voltar e ao o app
 * voltar ao primeiro plano — sem polling, sem tarefa em background (fora de
 * escopo para 4 usuários). Fica dentro do SessionProvider: só sincroniza
 * com sessão ativa (RLS exige usuário autenticado).
 */
export function SyncProvider({ children }: { children: React.ReactNode }) {
  const { session } = useSession();
  const wasOffline = useRef(false);

  useEffect(() => {
    if (!session) return;

    runFullSync();

    const unsubscribeNetInfo = NetInfo.addEventListener((state) => {
      const isOnline = !!state.isConnected && state.isInternetReachable !== false;
      useSyncStore.getState().setOnline(isOnline);
      if (isOnline && wasOffline.current) runFullSync();
      wasOffline.current = !isOnline;
    });

    const appStateSub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") runFullSync();
    });

    return () => {
      unsubscribeNetInfo();
      appStateSub.remove();
    };
  }, [session]);

  return <>{children}</>;
}
