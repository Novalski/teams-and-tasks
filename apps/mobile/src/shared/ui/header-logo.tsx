import { Image, Text, View } from "react-native";
import logo from "../../../assets/images/logo.png";

export interface HeaderLogoProps {
  title: string;
}

/** Título do header com o logo (28 px; @2x e @3x escolhidos pelo React Native). */
export function HeaderLogo({ title }: Readonly<HeaderLogoProps>) {
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={title}
      className="flex-row items-center gap-2"
    >
      <Image
        testID="header-logo-image"
        source={logo}
        style={{ width: 28, height: 28 }}
        accessibilityIgnoresInvertColors
      />
      <Text className="text-lg font-semibold text-foreground" numberOfLines={1}>
        {title}
      </Text>
    </View>
  );
}
