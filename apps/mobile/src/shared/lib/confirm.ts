import { Alert, Platform } from "react-native";

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** Ação destrutiva (ex.: excluir): botão em vermelho no iOS. */
  destructive?: boolean;
}

/**
 * Pede confirmação e resolve `true` se a pessoa confirmar.
 * No web o `Alert` do React Native não faz nada, então usa `window.confirm`.
 */
export function confirmAsync({
  title,
  message,
  confirmLabel,
  cancelLabel = "Cancelar",
  destructive = false,
}: ConfirmOptions): Promise<boolean> {
  if (Platform.OS === "web") {
    return Promise.resolve(window.confirm(message ? `${title}\n\n${message}` : title));
  }

  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: cancelLabel, style: "cancel", onPress: () => resolve(false) },
        {
          text: confirmLabel,
          style: destructive ? "destructive" : "default",
          onPress: () => resolve(true),
        },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

/** Aviso simples com um botão "OK". No web usa `window.alert`. */
export function showAlert(title: string, message?: string): void {
  if (Platform.OS === "web") {
    window.alert(message ? `${title}\n\n${message}` : title);
    return;
  }
  Alert.alert(title, message);
}
