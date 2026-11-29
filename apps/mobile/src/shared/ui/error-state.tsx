import { Text, View } from "react-native";
import { isApiError } from "@/shared/api/api-error";
import { getErrorMessage } from "@/shared/api/error-messages";
import { Button } from "./button";

export interface ErrorStateProps {
  error: unknown;
  onRetry?: () => void;
  retrying?: boolean;
}

export function ErrorState({ error, onRetry, retrying }: ErrorStateProps) {
  const requestId = isApiError(error) ? error.requestId : undefined;

  return (
    <View className="flex-1 items-center justify-center gap-3 p-6" accessibilityRole="alert">
      <Text className="text-center text-base text-foreground">{getErrorMessage(error)}</Text>
      {onRetry ? (
        <Button label="Tentar novamente" variant="secondary" loading={retrying} onPress={onRetry} />
      ) : null}
      {requestId ? (
        // Selecionável: o usuário pode copiar e enviar ao suporte, que acha a requisição no log.
        <Text selectable className="text-xs text-muted">
          Código do erro: {requestId}
        </Text>
      ) : null}
    </View>
  );
}
