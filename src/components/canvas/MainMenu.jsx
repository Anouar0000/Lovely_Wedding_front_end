import React from "react";

function TextBlockIcon() {
  return (
    <svg width={29} height={29} viewBox="0 0 29 29" fill="none" aria-hidden>
      <rect x={2.5} y={2.5} width={24} height={24} rx={2} stroke="#292D32" strokeWidth={1.5} />
      <path d="M8 10h13M8 14.5h10M8 19h13" stroke="#292D32" strokeWidth={1.5} strokeLinecap="round" />
    </svg>
  );
}

function DesignIcon() {
  return (
    <svg width={29} height={29} viewBox="0 0 29 29" fill="none" aria-hidden>
      <rect x={2.5} y={2.5} width={24} height={24} rx={2} stroke="#292D32" strokeWidth={1.5} />
      <path
        d="M7 19.5l4.5-5.5 3.5 3.5 3-4 4 6H7z"
        stroke="#292D32"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <circle cx={11} cy={10} r={1.75} stroke="#292D32" strokeWidth={1.5} />
    </svg>
  );
}

function MainMenu({ onAddText, onAddArabicText, onShowApparenceMenu }) {
  return (
    <div className="w-full border-t border-[#E4D8CC] bg-white font-glacial text-[#3A2E2A] shadow-[0_-4px_20px_rgba(62,53,49,0.08)]">
      <div className="mx-auto flex h-[84px] max-w-[430px] items-center justify-around px-3">
        <button
          type="button"
          onClick={onAddText}
          className="flex flex-col items-center gap-1.5 px-2 py-1 text-[#3A2E2A] transition-colors hover:text-lw-primary"
        >
          <TextBlockIcon />
          <span className="text-[13px] font-medium leading-tight">Texte FR</span>
        </button>

        {onAddArabicText ? (
          <button
            type="button"
            onClick={onAddArabicText}
            className="flex flex-col items-center gap-1.5 px-2 py-1 text-lw-primary transition-opacity hover:opacity-80"
          >
            <span
              className="flex size-[29px] items-center justify-center rounded-[4px] border-[1.5px] border-lw-primary text-[16px] font-bold leading-none"
              style={{ fontFamily: "'Amiri', serif" }}
            >
              ع
            </span>
            <span className="text-[13px] font-bold leading-tight">نص عربي</span>
          </button>
        ) : null}

        <button
          type="button"
          onClick={onShowApparenceMenu}
          className="flex flex-col items-center gap-1.5 px-2 py-1 text-[#3A2E2A] transition-colors hover:text-lw-primary"
        >
          <DesignIcon />
          <span className="text-[13px] font-medium leading-tight">Design</span>
        </button>
      </div>
    </div>
  );
}

export default MainMenu;
