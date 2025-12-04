"use client";

import {
    createContext,
    useContext,
    useState,
    useEffect,
    useMemo,
    useCallback,
    type ReactNode,
} from "react";

export type LanguageCode = string;
export type StorageKey = string;

export const DEFAULT_LANGUAGE: LanguageCode = "en";
export const DEFAULT_STORAGE_KEY: StorageKey = "lang";

export const normalizeLanguage = (lang?: string | null): LanguageCode => {
    const value = (lang ?? DEFAULT_LANGUAGE).toLowerCase();
    return value.split(/[-_]/)[0] || DEFAULT_LANGUAGE;
};

export const getInitialLanguage = (storageKey: string = DEFAULT_STORAGE_KEY): LanguageCode => {
    const saved =
        typeof window !== "undefined" ? localStorage.getItem(storageKey) : null;
    const fromNavigator =
        typeof navigator !== "undefined" ? navigator.language : null;
    return normalizeLanguage(saved ?? fromNavigator ?? DEFAULT_LANGUAGE);
};

export interface LanguageContextValue {
    language: LanguageCode;
    setLanguage: (lang: LanguageCode) => void;
}

const LanguageContext = createContext<LanguageContextValue>({
    language: DEFAULT_LANGUAGE,
    setLanguage: () => { },
});

export const useLanguage = (): LanguageContextValue =>
    useContext(LanguageContext);

export type LanguageProviderProps = {
    children: ReactNode;
    initialLanguage?: LanguageCode;
    storageKey?: StorageKey;
};

export const LanguageProvider = ({
    children,
    initialLanguage,
    storageKey = DEFAULT_STORAGE_KEY,
}: LanguageProviderProps) => {
    const [language, setLanguageState] = useState<LanguageCode>(DEFAULT_LANGUAGE);

    useEffect(() => {
        if (typeof window === "undefined") return;

        const initial = normalizeLanguage(initialLanguage ?? getInitialLanguage(storageKey));
        setLanguageState(initial);

        const handleStorage = (event: StorageEvent) => {
            if (event.key !== storageKey) return;
            setLanguageState(normalizeLanguage(event.newValue ?? (initialLanguage || DEFAULT_LANGUAGE)));
        };

        window.addEventListener("storage", handleStorage);
        return () => window.removeEventListener("storage", handleStorage);
    }, [initialLanguage, storageKey]);

    const setLanguage = useCallback((newLanguage: LanguageCode) => {
        setLanguageState(newLanguage);
        if (typeof window !== "undefined") {
            localStorage.setItem(storageKey, newLanguage);
        }
    }, [storageKey]);

    const value = useMemo(() => ({ language, setLanguage }), [language, setLanguage]);

    return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const getLocalizedString = (
    obj: Record<LanguageCode, string>,
    language: LanguageCode
): string => {
    return obj[language] ?? obj[DEFAULT_LANGUAGE] ?? "";
};

export const useLocalizedString = (
    obj: Record<LanguageCode, string>
): string => {
    const { language } = useLanguage();
    return getLocalizedString(obj, language);
};

export const useCurrentLanguage = (): LanguageCode => {
    return useLanguage().language;
};

export const Localized = ({ children }: { children: Record<LanguageCode, ReactNode>; }): ReactNode => {
    const { language } = useLanguage();
    return children[language] ?? children[DEFAULT_LANGUAGE] ?? null;
};

export type SupportedLanguage =
    | "aa" | "ab" | "ae" | "af" | "ak" | "am" | "an" | "ar" | "as" | "av" | "ay" | "az"
    | "ba" | "be" | "bg" | "bi" | "bm" | "bn" | "bo" | "br" | "bs"
    | "ca" | "ce" | "ch" | "co" | "cr" | "cs" | "cu" | "cv" | "cy"
    | "da" | "de" | "dv" | "dz"
    | "ee" | "el" | "en" | "eo" | "es" | "et" | "eu"
    | "fa" | "ff" | "fi" | "fj" | "fo" | "fr" | "fy"
    | "ga" | "gd" | "gl" | "gn" | "gu" | "gv"
    | "ha" | "he" | "hi" | "hr" | "hu" | "hy"
    | "id" | "is" | "it"
    | "ja" | "jv"
    | "ka" | "kk" | "kl" | "km" | "kn" | "ko" | "ku" | "ky"
    | "la" | "lb" | "lo" | "lt" | "lv"
    | "mg" | "mi" | "mk" | "ml" | "mn" | "mr" | "ms" | "mt" | "my"
    | "na" | "nb" | "nd" | "ne" | "ng" | "nl" | "nn" | "no" | "nr" | "nv" | "ny"
    | "oc" | "oj" | "om" | "or" | "os"
    | "pa" | "pi" | "pl" | "ps" | "pt"
    | "qu"
    | "rm" | "rn" | "ro" | "ru" | "rw"
    | "sa" | "sc" | "sd" | "se" | "sg" | "si" | "sk" | "sl" | "sm" | "sn" | "so" | "sq" | "sr" | "ss" | "st" | "su" | "sv" | "sw"
    | "ta" | "te" | "tg" | "th" | "ti" | "tk" | "tl" | "tn" | "to" | "tr" | "ts" | "tt" | "tw" | "ty"
    | "ug" | "uk" | "ur" | "uz"
    | "ve" | "vi" | "vo"
    | "wa" | "wo"
    | "xh"
    | "yi" | "yo"
    | "za" | "zh" | "zu";

export const LocalizedTyped = ({
    children,
}: {
    children: Partial<Record<SupportedLanguage, ReactNode>>;
}): ReactNode => {
    return <Localized children={children as Record<LanguageCode, ReactNode>} />;
};

export default LanguageProvider;
