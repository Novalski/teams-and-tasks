import { type RefObject, useEffect, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  Text,
  useWindowDimensions,
  type ViewInstance,
} from "react-native";

export const TOOLTIP_DURATION_MS = 3000;
const GAP = 4;
const SCREEN_MARGIN = 8;

export interface TooltipProps {
  text: string;
  /** Elemento junto ao qual a dica aparece (logo abaixo, alinhada pela direita). */
  anchorRef: RefObject<ViewInstance | null>;
  visible: boolean;
  onClose: () => void;
}

interface Position {
  top: number;
  right: number;
}

/**
 * Dica curta para botões de ícone. Abre por toque longo (celular) ou hover (web) e
 * fecha sozinha. Usa Modal para não ser cortada pelo header.
 */
export function Tooltip({ text, anchorRef, visible, onClose }: Readonly<TooltipProps>) {
  const { width } = useWindowDimensions();
  const [position, setPosition] = useState<Position | null>(null);

  useEffect(() => {
    if (!visible) {
      setPosition(null);
      return;
    }
    anchorRef.current?.measureInWindow((x, y, anchorWidth, anchorHeight) => {
      setPosition({
        top: y + anchorHeight + GAP,
        right: Math.max(SCREEN_MARGIN, width - (x + anchorWidth)),
      });
    });
    const timer = setTimeout(onClose, TOOLTIP_DURATION_MS);
    return () => clearTimeout(timer);
  }, [visible, anchorRef, width, onClose]);

  if (!visible || !position) return null;

  // No web a dica não pode capturar o mouse (senão o hover sai e ela pisca);
  // no celular, tocar em qualquer lugar fecha.
  const isWeb = Platform.OS === "web";

  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <Pressable
        className="flex-1"
        onPress={onClose}
        pointerEvents={isWeb ? "none" : "auto"}
        accessible={false}
      >
        <Text
          accessibilityLiveRegion="polite"
          className="absolute max-w-64 rounded-md bg-foreground px-3 py-2 text-sm text-background"
          style={position}
        >
          {text}
        </Text>
      </Pressable>
    </Modal>
  );
}
