import Ionicons from "@expo/vector-icons/Ionicons";
import { TASK_STATUSES, type TaskStatus } from "@teams-and-tasks/contracts";
import { useEffect, useRef, useState } from "react";
import { Modal, Pressable, useWindowDimensions, View, type ViewInstance } from "react-native";
import { useCSSVariable } from "uniwind";
import { cn } from "@/shared/lib/cn";
import { CHIP_HIT_SLOP } from "@/shared/ui";
import { TASK_STATUS_LABELS } from "../task-status";
import { StatusBadge } from "./status-badge";

const GAP = 4;
const SCREEN_MARGIN = 8;

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Size {
  width: number;
  height: number;
}

export interface StatusButtonProps {
  status: TaskStatus;
  onChange: (status: TaskStatus) => void;
  disabled?: boolean;
}

interface Position {
  top: number;
  left: number;
}

/**
 * Onde abrir as opções, sempre dentro da tela:
 * - na horizontal, alinhadas pela direita do selo (no card, o selo fica no canto direito); se
 *   não couberem, alinhadas pela esquerda (ex.: selo perto da borda esquerda, no detalhe);
 * - na vertical, logo abaixo do selo; sem espaço embaixo, logo acima.
 */
export function placeStatusMenu(anchor: Rect, menu: Size, screen: Size): Position {
  const maxLeft = screen.width - menu.width - SCREEN_MARGIN;
  let left = anchor.x + anchor.width - menu.width;
  if (left < SCREEN_MARGIN) left = anchor.x;
  left = Math.max(SCREEN_MARGIN, Math.min(left, maxLeft));

  let top = anchor.y + anchor.height + GAP;
  if (top + menu.height > screen.height - SCREEN_MARGIN) top = anchor.y - GAP - menu.height;
  top = Math.max(SCREEN_MARGIN, top);

  return { top, left };
}

/**
 * Selo de status que abre as 4 opções logo abaixo dele. As opções ficam num Modal transparente
 * para não serem cortadas pela lista nem empurrarem o conteúdo do card.
 */
export function StatusButton({ status, onChange, disabled = false }: Readonly<StatusButtonProps>) {
  const anchorRef = useRef<ViewInstance>(null);
  const screen = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<Rect | null>(null);
  const [menuSize, setMenuSize] = useState<Size | null>(null);
  const foreground = useCSSVariable("--color-foreground");

  useEffect(() => {
    if (!open) {
      setAnchor(null);
      return;
    }
    anchorRef.current?.measureInWindow((x, y, width, height) => setAnchor({ x, y, width, height }));
  }, [open]);

  // Precisa da posição do selo e do tamanho real das opções (medido no primeiro quadro, ainda
  // invisível, para não aparecerem num lugar e pularem para outro).
  const position =
    anchor && menuSize
      ? placeStatusMenu(anchor, menuSize, { width: screen.width, height: screen.height })
      : null;

  const choose = (next: TaskStatus) => {
    setOpen(false);
    if (next !== status) onChange(next);
  };

  const label = TASK_STATUS_LABELS[status];

  return (
    <>
      <Pressable
        ref={anchorRef}
        accessibilityRole="button"
        accessibilityLabel={`Status: ${label}`}
        accessibilityHint="Abre as opções de status"
        accessibilityState={{ expanded: open, disabled }}
        disabled={disabled}
        hitSlop={CHIP_HIT_SLOP}
        onPress={() => setOpen(true)}
        className={cn("active:opacity-80", disabled && "opacity-50")}
      >
        <StatusBadge status={status} showChevron />
      </Pressable>

      <Modal transparent visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
        {/* Fundo: tocar fora fecha. Não acessível, senão agruparia as opções num só elemento. */}
        <Pressable
          testID="status-options-backdrop"
          accessible={false}
          className={cn("flex-1 bg-black/20", !anchor && "items-center justify-center")}
          onPress={() => setOpen(false)}
        >
          {/* Sem a posição do selo (não medida), as opções aparecem centralizadas. */}
          <View
            testID="status-options"
            accessibilityRole="radiogroup"
            accessibilityLabel="Status"
            onLayout={(event) => {
              const { width, height } = event.nativeEvent.layout;
              setMenuSize((current) =>
                current?.width === width && current.height === height ? current : { width, height },
              );
            }}
            className={cn(
              "min-w-48 overflow-hidden rounded-lg border border-border bg-surface",
              anchor && "absolute",
            )}
            style={anchor ? (position ?? { opacity: 0 }) : undefined}
          >
            {TASK_STATUSES.map((option, index) => {
              const checked = option === status;
              return (
                <Pressable
                  key={option}
                  accessibilityRole="radio"
                  accessibilityLabel={TASK_STATUS_LABELS[option]}
                  accessibilityState={{ checked }}
                  onPress={() => choose(option)}
                  className={cn(
                    "min-h-11 flex-row items-center justify-between gap-3 px-3 active:opacity-60",
                    index > 0 && "border-t border-border",
                  )}
                >
                  <StatusBadge status={option} />
                  {checked ? (
                    <Ionicons
                      name="checkmark"
                      size={18}
                      color={typeof foreground === "string" ? foreground : undefined}
                    />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>
    </>
  );
}
