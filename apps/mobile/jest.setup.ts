// AsyncStorage é módulo nativo: nos testes usa o mock em memória da própria lib.
jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

// Safe area: o provider real espera a medição nativa (que não existe no Jest) para desenhar.
jest.mock(
  "react-native-safe-area-context",
  () => require("react-native-safe-area-context/jest/mock").default,
);
