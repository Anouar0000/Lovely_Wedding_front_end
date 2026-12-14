import React from "react";
import { useNavigate } from "react-router-dom";
import { FiPrinter, FiSmartphone } from "react-icons/fi";

/** Switcher Digitale / Imprimée — Figma #1902:498 (desktop 315×62, couleur #A97C72) */
export function InvitationModeSwitcher({ mode, navigate: navigateProp, wrapperClassName }) {
  const routerNavigate = useNavigate();
  const navigate = navigateProp || routerNavigate;
  const activeClass =
    "flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-[#A97C72] px-3 font-glacial text-[14px] font-semibold leading-none text-white shadow-[0_6px_16px_rgba(168,125,115,0.32)] transition-colors lg:h-full lg:font-urbanist lg:text-[17px]";
  const inactiveClass =
    "flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-transparent px-3 font-glacial text-[14px] font-medium leading-none text-[#A97C72] transition-colors hover:bg-[#F7F2EC]/70 lg:h-full lg:font-urbanist lg:text-[18px]";

  return (
    <div className={wrapperClassName}>
      <div
        className="inline-flex h-12 w-[244px] items-center gap-1 rounded-full bg-white p-1 shadow-[0_4px_16px_rgba(62,53,49,0.06)] lg:pointer-events-auto lg:h-[62px] lg:w-[315px] lg:p-[6px]"
        role="tablist"
        aria-label="Type d'invitation"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "digitale"}
          className={mode === "digitale" ? activeClass : inactiveClass}
          onClick={() => {
            if (mode !== "digitale") navigate("/");
          }}
        >
          <FiSmartphone className="size-[16px] shrink-0 lg:size-[24px]" aria-hidden />
          Digitale
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "imprimee"}
          className={mode === "imprimee" ? activeClass : inactiveClass}
          onClick={() => {
            if (mode !== "imprimee") navigate("/imprimee");
          }}
        >
          <FiPrinter className="size-[16px] shrink-0 lg:size-[24px]" aria-hidden />
          Imprimée
        </button>
      </div>
    </div>
  );
}

export default InvitationModeSwitcher;
