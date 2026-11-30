// Imagens importadas viram um ImageSource do Metro (o @2x/@3x é escolhido pelo React Native).
declare module "*.png" {
  import type { ImageSourcePropType } from "react-native";

  const source: ImageSourcePropType;
  export default source;
}
