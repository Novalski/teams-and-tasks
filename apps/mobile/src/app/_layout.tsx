import "../global.css";

import { QueryClientProvider } from "@tanstack/react-query";
import { Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect, useState } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { createQueryClient } from "@/shared/api/query-client";
import { bootstrapTheme, ThemeToggle, useAppTheme, useNavigationTheme } from "@/shared/theme";

// Antes do primeiro render: o app já abre no tema padrão (escuro).
void bootstrapTheme();

const renderHeaderRight = () => <ThemeToggle />;

export default function RootLayout() {
  // Um cliente por montagem do app (e não um singleton de módulo), o que isola os testes.
  const [queryClient] = useState(createQueryClient);
  const { theme } = useAppTheme();
  const navigationTheme = useNavigationTheme();
  const background = navigationTheme.colors.background;

  // Fundo da janela nativa: evita o branco por trás das transições no tema escuro.
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(background);
  }, [background]);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider value={navigationTheme}>
          <Stack screenOptions={{ headerRight: renderHeaderRight }}>
            <Stack.Screen name="index" options={{ title: "Teams & Tasks" }} />
          </Stack>
          <StatusBar style={theme === "dark" ? "light" : "dark"} />
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
