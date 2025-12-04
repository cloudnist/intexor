import React from "react";
import { render, screen, act } from "@testing-library/react";
import {
  LanguageProvider,
  useLanguage,
  Localized,
  DEFAULT_LANGUAGE,
  DEFAULT_STORAGE_KEY,
  normalizeLanguage,
  getInitialLanguage,
  useLocalizedString,
  getLocalizedString,
  useCurrentLanguage,
  LocalizedTyped,
  type SupportedLanguage,
} from "../src/index";

// Helper component to expose language and setter
function Probe() {
  const { language, setLanguage } = useLanguage();
  return (
    <div>
      <div data-testid="lang">{language}</div>
      <button onClick={() => setLanguage("es")}>es</button>
    </div>
  );
}

describe("normalizeLanguage", () => {
  it("lowercases and strips region codes", () => {
    expect(normalizeLanguage("FR-FR")).toBe("fr");
    expect(normalizeLanguage("pt_BR")).toBe("pt");
  });

  it("falls back to default when undefined or empty", () => {
    expect(normalizeLanguage(undefined)).toBe(DEFAULT_LANGUAGE);
    expect(normalizeLanguage(null)).toBe(DEFAULT_LANGUAGE);
    expect(normalizeLanguage("")).toBe(DEFAULT_LANGUAGE);
    expect(normalizeLanguage("-")).toBe(DEFAULT_LANGUAGE);
  });
});

describe("getInitialLanguage", () => {
  const KEY = "lang";

  it("prefers localStorage over navigator.language", () => {
    localStorage.setItem(KEY, "es");
    Object.defineProperty(navigator, "language", {
      value: "fr-FR",
      configurable: true,
    });
    expect(getInitialLanguage(KEY)).toBe("es");
  });

  it("uses navigator.language when storage is empty", () => {
    localStorage.removeItem(KEY);
    Object.defineProperty(navigator, "language", {
      value: "de-DE",
      configurable: true,
    });
    expect(getInitialLanguage(KEY)).toBe("de");
  });

  it("falls back to DEFAULT_LANGUAGE when nothing is available", () => {
    localStorage.removeItem(KEY);
    Object.defineProperty(navigator, "language", {
      value: undefined,
      configurable: true,
    });
    expect(getInitialLanguage(KEY)).toBe(DEFAULT_LANGUAGE);
  });
});

describe("LanguageProvider initialization", () => {
  it("initializes from localStorage", () => {
    localStorage.setItem(DEFAULT_STORAGE_KEY, "fr");
    render(
      <LanguageProvider>
        <Probe />
      </LanguageProvider>
    );
    expect(screen.getByTestId("lang")).toHaveTextContent("fr");
  });

  it("respects initialLanguage prop over storage", () => {
    localStorage.setItem(DEFAULT_STORAGE_KEY, "es");
    render(
      <LanguageProvider initialLanguage="it">
        <Probe />
      </LanguageProvider>
    );
    expect(screen.getByTestId("lang")).toHaveTextContent("it");
  });

  it("honors custom storageKey", () => {
    localStorage.setItem("myapp_lang", "pt");
    render(
      <LanguageProvider storageKey="myapp_lang">
        <Probe />
      </LanguageProvider>
    );
    expect(screen.getByTestId("lang")).toHaveTextContent("pt");
  });
});

describe("Persistence and setLanguage", () => {
  it("updates state and writes to localStorage", () => {
    render(
      <LanguageProvider storageKey="lang">
        <Probe />
      </LanguageProvider>
    );
    expect(screen.getByTestId("lang")).toHaveTextContent(DEFAULT_LANGUAGE);

    act(() => {
      screen.getByText("es").click();
    });

    expect(screen.getByTestId("lang")).toHaveTextContent("es");
    expect(localStorage.getItem("lang")).toBe("es");
  });
});

describe("Cross-tab sync via storage events", () => {
  it("responds to storage event on the configured key", () => {
    render(
      <LanguageProvider storageKey="lang">
        <Probe />
      </LanguageProvider>
    );
    expect(screen.getByTestId("lang")).toHaveTextContent(DEFAULT_LANGUAGE);

    act(() => {
      // Simulate another tab changing the language
      localStorage.setItem("lang", "fr");
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: "lang",
          newValue: "fr",
        })
      );
    });

    expect(screen.getByTestId("lang")).toHaveTextContent("fr");
  });

  it("ignores storage events for other keys", () => {
    render(
      <LanguageProvider storageKey="lang">
        <Probe />
      </LanguageProvider>
    );

    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: "other",
          newValue: "ru",
        })
      );
    });

    expect(screen.getByTestId("lang")).toHaveTextContent(DEFAULT_LANGUAGE);
  });
});

describe("Localized fallback behavior", () => {
  it("renders exact language when available", () => {
    render(
      <LanguageProvider initialLanguage="es">
        <Localized children={{ en: "Hello", es: "Hola" }} />
      </LanguageProvider>
    );
    expect(screen.getByText("Hola")).toBeInTheDocument();
  });

  it("falls back to DEFAULT_LANGUAGE when missing", () => {
    render(
      <LanguageProvider initialLanguage="it">
        <Localized children={{ en: "Hello", es: "Hola" }} />
      </LanguageProvider>
    );
    expect(screen.getByText("Hello")).toBeInTheDocument();
  });

  it("returns null when no default provided", () => {
    const { container } = render(
      <LanguageProvider initialLanguage="it">
        <Localized children={{ es: "Hola" }} />
      </LanguageProvider>
    );
    expect(container.textContent).toBe("");
  });
});

describe("getLocalizedString and hook", () => {
  it("returns string for language or falls back", () => {
    const map = { en: "Yes", fr: "Oui" };
    expect(getLocalizedString(map, "fr")).toBe("Oui");
    expect(getLocalizedString(map, "es")).toBe("Yes");
  });

  it("useLocalizedString reflects current language", () => {
    function View() {
      const value = useLocalizedString({ en: "Yes", es: "Sí" });
      return <div data-testid="value">{value}</div>;
    }
    render(
      <LanguageProvider initialLanguage="es">
        <View />
      </LanguageProvider>
    );
    expect(screen.getByTestId("value")).toHaveTextContent("Sí");
  });
});

describe("useCurrentLanguage", () => {
  it("returns the current language only", () => {
    function View() {
      const lang = useCurrentLanguage();
      return <div data-testid="langOnly">{lang}</div>;
    }
    render(
      <LanguageProvider initialLanguage="de">
        <View />
      </LanguageProvider>
    );
    expect(screen.getByTestId("langOnly")).toHaveTextContent("de");
  });
});

describe("LocalizedTyped", () => {
  it("accepts only SupportedLanguage keys (compile-time)", () => {
    // This test is mainly for TypeScript type checking.
    // Runtime checks still render like Localized.
    render(
      <LanguageProvider initialLanguage="en">
        <LocalizedTyped children={{ en: <span>OK</span> }} />
      </LanguageProvider>
    );
    expect(screen.getByText("OK")).toBeInTheDocument();
  });
});

describe("SSR safety", () => {
  it("does not crash when window is undefined (simulated)", () => {
    // Simulate SSR by temporarily removing window properties
    const originalWindow = global.window;
    // @ts-expect-error intentionally unset
    delete (global as any).window;

    // getInitialLanguage should not throw even without window/navigator
    expect(() => getInitialLanguage("lang")).not.toThrow();

    // Restore window
    (global as any).window = originalWindow;
  });
});
