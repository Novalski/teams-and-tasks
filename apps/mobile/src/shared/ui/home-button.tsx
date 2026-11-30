import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Pressable, type ViewInstance } from "react-native";
import { useCSSVariable } from "uniwind";
import { Tooltip } from "./tooltip";

export const HOME_BUTTON_LABEL = "Ir para o início";

/**
 * Botão de header que volta direto para a Home, de qualquer tela.
 *
 * `dismissTo("/")` fecha as telas até a Home que já está na pilha (mantém o estado e o cache
 * dela). Se a Home não estiver na pilha (app aberto por deep link), substitui a tela atual.
 * `push` empilharia uma segunda Home; `replace` deixaria as telas de baixo na pilha.
 */
export function HomeButton() {
  const router = useRouter();
  const color = useCSSVariable("--color-foreground");
  const anchorRef = useRef<ViewInstance>(null);
  const [hintVisible, setHintVisible] = useState(false);
  const showHint = useCallback(() => setHintVisible(true), []);
  const hideHint = useCallback(() => setHintVisible(false), []);

  return (
    <>
      <Pressable
        ref={anchorRef}
        accessibilityRole="button"
        accessibilityLabel={HOME_BUTTON_LABEL}
        hitSlop={8}
        onPress={() => {
          hideHint();
          router.dismissTo("/");
        }}
        onLongPress={showHint}
        onHoverIn={showHint}
        onHoverOut={hideHint}
        className="min-h-11 min-w-11 items-center justify-center active:opacity-60"
      >
        <Ionicons
          name="home-outline"
          size={22}
          color={typeof color === "string" ? color : undefined}
        />
      </Pressable>
      <Tooltip
        text={HOME_BUTTON_LABEL}
        anchorRef={anchorRef}
        visible={hintVisible}
        onClose={hideHint}
      />
    </>
  );
}
