import { ActivityIndicator, View } from "react-native";

export function Loading() {
  return (
    <View className="flex-1 items-center justify-center p-6" accessibilityLabel="Carregando">
      <ActivityIndicator size="large" colorClassName="accent-primary" />
    </View>
  );
}
