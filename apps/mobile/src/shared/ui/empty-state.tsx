import { Text, View } from "react-native";
import { Button } from "./button";

export interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: Readonly<EmptyStateProps>) {
  return (
    <View className="flex-1 items-center justify-center gap-2 p-6">
      <Text className="text-center text-lg font-semibold text-foreground">{title}</Text>
      {description ? <Text className="text-center text-muted">{description}</Text> : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} className="mt-2" />
      ) : null}
    </View>
  );
}
