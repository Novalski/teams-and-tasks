import { Text, View } from "react-native";
import { getErrorMessage } from "@/shared/api/error-messages";
import { Button } from "./button";

export interface RefreshErrorBannerProps {
  error: unknown;
  onRetry: () => void;
  retrying?: boolean;
}

const TITLE = "Não foi possível atualizar.";

/** Aviso no topo de uma tela que continua mostrando dados em cache após falhar ao atualizar. */
export function RefreshErrorBanner({
  error,
  onRetry,
  retrying,
}: Readonly<RefreshErrorBannerProps>) {
  const message = getErrorMessage(error);

  return (
    <View className="flex-row items-center gap-3 rounded-xl border border-danger bg-surface p-3">
      {/* O texto é um único alerta para o leitor de tela; o botão fica fora, focável à parte. */}
      <View
        accessible
        accessibilityRole="alert"
        accessibilityLabel={`${TITLE} ${message}`}
        className="flex-1 gap-0.5"
      >
        <Text className="font-semibold text-foreground">{TITLE}</Text>
        <Text className="text-sm text-muted">{message}</Text>
      </View>
      <Button label="Tentar novamente" variant="secondary" loading={retrying} onPress={onRetry} />
    </View>
  );
}
