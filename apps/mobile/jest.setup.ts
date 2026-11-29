// AsyncStorage é módulo nativo: nos testes usa o mock em memória da própria lib.
jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);
