import { useEffect, useState } from "react";
import { defaultDigitalPricing, getDigitalPricing } from "../services/pricing";

const PRICING_TIMEOUT_MS = 4000;

/**
 * Catalogue prices, null while loading. The built-in ones are used when they
 * can't be loaded in time. Change `version` to load them again.
 */
export function useDigitalPricing(version = 0) {
  const [pricing, setPricing] = useState(null);
  useEffect(() => {
    let settled = false;
    const settle = (next) => {
      if (settled) return;
      settled = true;
      setPricing(next);
    };
    setPricing(null);
    const timer = setTimeout(() => settle(defaultDigitalPricing()), PRICING_TIMEOUT_MS);
    getDigitalPricing().then(settle, () => settle(defaultDigitalPricing()));
    return () => {
      settled = true;
      clearTimeout(timer);
    };
  }, [version]);
  return pricing;
}
