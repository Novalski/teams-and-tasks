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

export interface StatusButtonProps {
  status: TaskStatus;
  onChange: (status: TaskStatus) => void;
  disabled?: boolean;
}

interface Position {
  top: number;
  right: number;
}

/**
 * Selo de status que abre as 4 opções logo abaixo dele. As opções ficam num Modal transparente
 * para não serem cortadas pela lista nem empurrarem o conteúdo do card.
 */
export function StatusButton({ status, onChange, disabled = false }: Readonly<StatusButtonProps>) {
  const anchorRef = useRef<ViewInstance>(null);
  const { width } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<Position | null>(null);
  const foreground = useCSSVariable("--color-foreground");

  useEffect(() => {
    if (!open) {
      setPosition(null);
      return;
    }
    anchorRef.current?.measureInWindow((x, y, anchorWidth, anchorHeight) => {
      setPosition({
        top: y + anchorHeight + GAP,
        right: Math.max(SCREEN_MARGIN, width - (x + anchorWidth)),
      });
    });
  }, [open, width]);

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
          className={cn("flex-1 bg-black/20", !position && "items-center justify-center")}
          onPress={() => setOpen(false)}
        >
          {/* Sem medida (ex.: primeiro quadro), as opções aparecem centralizadas. */}
          <View
            testID="status-options"
            accessibilityRole="radiogroup"
            accessibilityLabel="Status"
            className={cn(
              "min-w-48 overflow-hidden rounded-lg border border-border bg-surface",
              position && "absolute",
            )}
            style={position ?? undefined}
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
