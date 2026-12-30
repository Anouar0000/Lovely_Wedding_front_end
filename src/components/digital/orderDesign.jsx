import React from "react";

/**
 * Shared look of the order steps (Figma "cart essentiel"): extras, payment, confirmation.
 * Two columns on desktop: #F7F2EC form on the left, #EDE3DC summary on the right.
 */
export const labelClass =
  "block font-glacial text-[10.5px] font-bold uppercase leading-[13px] tracking-[0.04em] text-[#9E8B84]";

// 16px text: iOS zooms into smaller inputs
export const underlineInputClass =
  "mt-2 w-full min-w-0 appearance-none rounded-none border-b bg-transparent pb-2 font-glacial text-[16px] font-normal leading-[19px] text-[#3A2E2A] placeholder:text-[#3A2E2A]/45 transition-colors focus:border-[#8E0B29] focus:outline-none";

export const borderClass = (error) => (error ? "border-[#8E0B29]" : "border-[#DFD4C9]");

export const cardClass =
  "rounded-[20px] bg-white px-5 py-7 shadow-[0px_3px_20px_rgba(62,53,49,0.18)] sm:px-9 sm:py-9";

export const sectionTitleClass =
  "font-lora text-[26px] font-normal leading-[34px] text-[#3A2E2A] sm:text-[32px] sm:leading-[41px]";

export const ctaClass =
  "flex h-[56px] w-full items-center justify-center rounded-full bg-[#A1092B] px-6 font-glacial text-[16px] font-bold leading-[19px] text-white shadow-[0px_8px_20px_rgba(168,125,115,0.28)] transition-[background-color,box-shadow] duration-200 hover:bg-lw-primaryHover hover:shadow-[0_10px_24px_rgba(161,9,43,0.3)] disabled:cursor-not-allowed disabled:opacity-60";

export const ghostButtonClass =
  "inline-flex min-h-[40px] items-center justify-center rounded-full border border-[#8E0B29] bg-white px-4 font-glacial text-[13.5px] font-bold text-[#8E0B29] transition-colors hover:bg-[#FCF6F7]";

export const Divider = ({ className = "my-5" }) => (
  <div className={`${className} border-t border-[#E4D8CC]`} aria-hidden />
);

/** Page frame: header, the two columns, footer. */
export function OrderLayout({ header, footer, main, aside }) {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#F7F2EC] font-glacial text-[#3A2E2A]">
      {header}
      <main className="flex-1 bg-[#F7F2EC] lg:bg-[linear-gradient(to_right,#F7F2EC_0%,#F7F2EC_59.4%,#EDE3DC_59.4%,#EDE3DC_100%)]">
        <div className="mx-auto w-full lg:grid lg:grid-cols-[minmax(0,59.4%)_minmax(0,40.6%)] lg:px-12 xl:px-[160px]">
          <div className="px-4 pb-12 pt-8 lg:pb-20 lg:pl-0 lg:pr-12 lg:pt-12 xl:pr-20">{main}</div>
          {aside ? (
            <aside className="bg-[#EDE3DC] px-4 py-10 lg:bg-transparent lg:py-16 lg:pl-10 lg:pr-0 xl:pl-14">
              <div className="lg:sticky lg:top-10">{aside}</div>
            </aside>
          ) : null}
        </div>
      </main>
      {footer}
    </div>
  );
}

/** Red bar, cover, "FORMULE X · badge", template name; `action` sits on the right. */
export function EditorialStrip({ product, pack, price, action, children }) {
  return (
    <div className="mt-7 border-b border-[#E5DBD2] pb-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3.5">
          <span className="h-[64px] w-[3px] shrink-0 rounded-full bg-lw-primary" aria-hidden />
          <img
            src={product.cover}
            alt=""
            className="h-[64px] w-[44px] shrink-0 rounded-[4px] border border-[#E4D8CC] object-cover object-top"
            draggable={false}
          />
          <div className="min-w-0">
            <p className="font-glacial text-[10.5px] font-bold uppercase leading-[13px] tracking-[0.04em] text-lw-primary">
              FORMULE {pack.label.toUpperCase()} · {pack.badge}
            </p>
            <p className="mt-0.5 truncate font-lora text-[20px] font-normal leading-[26px] text-[#3A2E2A] sm:text-[22px] sm:leading-[28px]">
              Modèle {product.name}
            </p>
            <p className="mt-0.5 truncate font-glacial text-[12px] font-normal leading-[15px] text-[#766B65]">
              {pack.desc}
            </p>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-lora text-[20px] font-bold leading-[26px] text-lw-primary sm:text-[22px] sm:leading-[28px]">
            {price}
          </p>
          {action}
        </div>
      </div>
      {children}
    </div>
  );
}

/** One line of the summary column. */
export function RecapLine({ label, amount, notes = [], strong = true }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <p className={`font-glacial text-[15px] leading-[18px] text-[#3A2E2A] ${strong ? "font-bold" : ""}`}>
          {label}
        </p>
        <p className="shrink-0 font-glacial text-[15px] font-bold leading-[18px] text-[#3A2E2A]">
          {amount}
        </p>
      </div>
      {notes.filter(Boolean).map((note) => (
        <p key={note} className="mt-0.5 font-glacial text-[12.5px] font-normal leading-[16px] text-[#766B65]">
          {note}
        </p>
      ))}
    </div>
  );
}

export function RecapTotal({ amount, label = "Total à régler aujourd'hui" }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <span className="font-lora text-[20px] font-normal leading-[26px] text-[#3A2E2A] xl:text-[22px] xl:leading-[28px]">
        {label}
      </span>
      <span
        className="shrink-0 font-lora text-[26px] font-bold leading-[34px] text-[#8E0B29] xl:text-[28px] xl:leading-[36px]"
        aria-live="polite"
      >
        {amount}
      </span>
    </div>
  );
}

export function FieldError({ id, children }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-1.5 font-glacial text-[12.5px] leading-[16px] text-[#8E0B29]">
      {children}
    </p>
  );
}

export function Skeleton({ className }) {
  return <span aria-hidden className={`inline-block animate-pulse rounded bg-[#E4D8CC] ${className}`} />;
}
