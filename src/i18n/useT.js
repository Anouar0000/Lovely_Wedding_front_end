import { useCallback } from "react";
import { useSiteLanguage } from "../components/navigation/LanguageSwitch";
import { translate } from "./strings";

/** const t = useT(); t("preview.cta.order") */
export function useT() {
  const lang = useSiteLanguage();
  return useCallback((key, values) => translate(lang, key, values), [lang]);
}
