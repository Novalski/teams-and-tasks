import "../global.css";

import { QueryClientProvider } from "@tanstack/react-query";
import { Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { createQueryClient } from "@/shared/api/query-client";
import { keepSplashVisible, useHideSplashWhenReady } from "@/shared/lib/splash";
import { bootstrapTheme, ThemeToggle, useAppTheme, useNavigationTheme } from "@/shared/theme";
import { HeaderLogo, HomeButton, ToastProvider } from "@/shared/ui";

// Antes do primeiro render: a splash (escura) fica visível enquanto o tema salvo é lido;
// o app já começa no tema padrão (escuro), então não pisca ao trocar.
keepSplashVisible();
const themeReady = bootstrapTheme();

// Fora da Home: casa (volta direto ao início) e tema. Na Home, só o tema.
const renderHeaderRight = () => (
  <View className="flex-row items-center gap-1">
    <HomeButton />
    <ThemeToggle />
  </View>
);
const renderHomeHeaderRight = () => <ThemeToggle />;
const renderHomeTitle = () => <HeaderLogo title="Teams & Tasks" />;

export default function RootLayout() {
  // Um cliente por montagem do app (e não um singleton de módulo), o que isola os testes.
  const [queryClient] = useState(createQueryClient);
  const { theme } = useAppTheme();
  const navigationTheme = useNavigationTheme();
  const background = navigationTheme.colors.background;
  useHideSplashWhenReady(themeReady);

  // Fundo da janela nativa: evita o branco por trás das transições no tema escuro.
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(background);
  }, [background]);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider value={navigationTheme}>
          {/* Em volta da navegação: o aviso de "salvo" continua visível depois de voltar. */}
          <ToastProvider>
            {/* Stack sem abas: a Home é o menu (cards e resumo levam às listas). */}
            <Stack screenOptions={{ headerRight: renderHeaderRight }}>
              <Stack.Screen
                name="index"
                options={{
                  title: "Teams & Tasks",
                  headerTitle: renderHomeTitle,
                  headerRight: renderHomeHeaderRight,
                }}
              />
              <Stack.Screen name="teams/index" options={{ title: "Times" }} />
              <Stack.Screen name="teams/new" options={{ title: "Novo time" }} />
              <Stack.Screen name="teams/[id]" options={{ title: "Editar time" }} />
              <Stack.Screen name="tasks/index" options={{ title: "Tarefas" }} />
              <Stack.Screen name="tasks/new" options={{ title: "Nova tarefa" }} />
              <Stack.Screen name="tasks/[id]/index" options={{ title: "Tarefa" }} />
              <Stack.Screen name="tasks/[id]/edit" options={{ title: "Editar tarefa" }} />
              <Stack.Screen name="+not-found" options={{ title: "Não encontrada" }} />
            </Stack>
          </ToastProvider>
          <StatusBar style={theme === "dark" ? "light" : "dark"} />
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
