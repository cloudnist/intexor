import "@testing-library/jest-dom";

let originalNavigatorLanguage: PropertyDescriptor | undefined;

beforeAll(() => {
  originalNavigatorLanguage = Object.getOwnPropertyDescriptor(navigator, "language");
});

beforeEach(() => {
  localStorage.clear();
  // Default navigator to en-US unless overridden in a test
  Object.defineProperty(navigator, "language", {
    value: "en-US",
    configurable: true,
  });
});

afterAll(() => {
  if (originalNavigatorLanguage) {
    Object.defineProperty(navigator, "language", originalNavigatorLanguage);
  }
});
