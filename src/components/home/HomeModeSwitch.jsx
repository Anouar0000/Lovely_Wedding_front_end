import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiPrinter, FiSmartphone } from "react-icons/fi";
import { prefersReducedMotion } from "../navigation/navHooks";

/**
 * Digitale / Imprimée switch shown at the top of the two home pages (above the hero).
 * The pill slides first, then we navigate, so the movement is visible.
 * @param {"digitale" | "imprimee"} mode
 */
function HomeModeSwitch({ mode }) {
  const navigate = useNavigate();
  const [selected, setSelected] = useState(mode);

  useEffect(() => setSelected(mode), [mode]);

  const choose = (next) => {
    if (next === selected) return;
    setSelected(next);
    const path = next === "imprimee" ? "/imprimee" : "/";
    window.setTimeout(() => navigate(path), prefersReducedMotion() ? 0 : 280);
  };

  const isPrint = selected === "imprimee";
  const tabClass = (on) =>
    `relative z-10 flex h-full flex-1 items-center justify-center gap-2 rounded-full px-3 font-glacial text-[14px] leading-none transition-colors duration-300 motion-reduce:transition-none lg:font-urbanist lg:text-[17px] ${
      on ? "font-semibold text-white" : "font-medium text-[#766B65] hover:text-lw-primary"
    }`;
  const iconClass = "size-[16px] shrink-0 lg:size-[22px]";

  return (
    <div className="relative z-20 flex justify-center bg-[#F7F2EC] px-4 pb-3 pt-6 lg:pb-0 lg:pt-[clamp(16px,3.8dvh,48px)]">
      <div
        className="relative inline-flex h-12 w-[244px] items-center rounded-full border border-[#E6DCD2] bg-white p-1 lg:h-[clamp(50px,6.5dvh,62px)] lg:w-[315px] lg:p-[6px]"
        role="tablist"
        aria-label="Type d'invitation"
      >
        <span
          aria-hidden
          className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-lw-primary shadow-[0_8px_10px_rgba(168,125,115,0.28)] transition-transform duration-300 ease-[cubic-bezier(.65,0,.35,1)] motion-reduce:transition-none lg:inset-y-[6px] lg:left-[6px] lg:w-[calc(50%-6px)]"
          style={{ transform: isPrint ? "translateX(100%)" : "translateX(0)" }}
        />
        <button
          type="button"
          role="tab"
          aria-selected={!isPrint}
          className={tabClass(!isPrint)}
          onClick={() => choose("digitale")}
        >
          <FiSmartphone className={iconClass} aria-hidden />
          Digitale
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={isPrint}
          className={tabClass(isPrint)}
          onClick={() => choose("imprimee")}
        >
          <FiPrinter className={iconClass} aria-hidden />
          Imprimée
        </button>
      </div>
    </div>
  );
}

export default HomeModeSwitch;
