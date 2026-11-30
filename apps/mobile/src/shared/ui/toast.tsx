import Ionicons from "@expo/vector-icons/Ionicons";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AccessibilityInfo, Animated, Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCSSVariable } from "uniwind";
import { cn } from "@/shared/lib/cn";
import type { ButtonIconName } from "./button";

export const TOAST_DURATION_MS = 3000;
/** Altura dos rodapés fixos (botão + respiros): o toast aparece acima deles. */
const FOOTER_CLEARANCE = 80;

export type ToastType = "success" | "error";

export interface ToastOptions {
  type: ToastType;
  message: string;
}

interface CurrentToast extends ToastOptions {
  id: number;
}

type ShowToast = (options: ToastOptions) => void;

const ToastContext = createContext<ShowToast | null>(null);

const STYLE: Record<
  ToastType,
  { container: string; text: string; icon: ButtonIconName; token: string }
> = {
  success: {
    container: "bg-primary",
    text: "text-primary-foreground",
    icon: "checkmark-circle",
    token: "--color-primary-foreground",
  },
  error: {
    container: "bg-danger",
    text: "text-danger-foreground",
    icon: "alert-circle",
    token: "--color-danger-foreground",
  },
};

function ToastView({ toast, onClose }: Readonly<{ toast: CurrentToast; onClose: () => void }>) {
  const { bottom } = useSafeAreaInsets();
  const style = STYLE[toast.type];
  const iconToken = useCSSVariable(style.token);
  const opacity = useRef(new Animated.Value(0)).current;

  // Cada aviso monta um ToastView novo (key = id), então a entrada roda a cada aviso.
  useEffect(() => {
    Animated.timing(opacity, {
      toValue: 1,
      duration: 150,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [opacity]);

  return (
    <View
      pointerEvents="box-none"
      className="absolute inset-x-0 items-center px-4"
      style={{ bottom: bottom + FOOTER_CLEARANCE }}
    >
      <Animated.View style={{ opacity }} className="w-full max-w-md">
        <Pressable
          testID="toast"
          accessibilityRole={toast.type === "error" ? "alert" : "text"}
          accessibilityLabel={toast.message}
          accessibilityHint="Toque para fechar"
          accessibilityLiveRegion="polite"
          onPress={onClose}
          className={cn(
            "flex-row items-center gap-2 rounded-lg px-4 py-3 shadow-lg active:opacity-80",
            style.container,
          )}
        >
          <Ionicons
            name={style.icon}
            size={20}
            color={typeof iconToken === "string" ? iconToken : undefined}
          />
          <Text className={cn("flex-1 text-base font-medium", style.text)}>{toast.message}</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

/**
 * Avisos rápidos de sucesso ou erro. Fica na raiz, em volta da navegação: o aviso continua
 * visível depois que a tela que o disparou fecha (ex.: salvar e voltar). Um aviso novo
 * substitui o anterior.
 */
export function ToastProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [toast, setToast] = useState<CurrentToast | null>(null);
  const nextId = useRef(0);

  const show = useCallback<ShowToast>((options) => {
    nextId.current += 1;
    setToast({ ...options, id: nextId.current });
    AccessibilityInfo.announceForAccessibility(options.message);
  }, []);

  const close = useCallback(() => setToast(null), []);

  // Some sozinho; cada aviso novo reinicia o tempo.
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(close, TOAST_DURATION_MS);
    return () => clearTimeout(timer);
  }, [toast, close]);

  const value = useMemo(() => show, [show]);

  return (
    <ToastContext.Provider value={value}>
      <View className="flex-1">
        {children}
        {toast ? <ToastView key={toast.id} toast={toast} onClose={close} /> : null}
      </View>
    </ToastContext.Provider>
  );
}

/** `show({ type, message })`. Precisa do ToastProvider acima (no `_layout` raiz). */
export function useToast(): ShowToast {
  const show = useContext(ToastContext);
  if (!show) throw new Error("useToast precisa de um ToastProvider acima na árvore.");
  return show;
}
