import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useSiteLanguage } from "../navigation/LanguageSwitch";
import { useT } from "../../i18n/useT";
import { track } from "../../lib/analytics";
import { buildPreviewInvite, PREVIEW_FRAME_PATH, PREVIEW_MSG } from "../../utils/invitePreview";

/** Templates are designed for phones: the preview is always rendered at this width. */
const FRAME_WIDTH = 430;
const UPDATE_DELAY_MS = 300;

/** Same rule as the checkout: the invitation is written in the language chosen on the site. */
export function useInviteLocale() {
  return useSiteLanguage() === "en" ? "en" : "fr";
}

/**
 * The couple's invitation in an iframe at phone width: the template's own
 * layout, animations and scrolling, nothing template-specific here.
 * replayToken: change it to play the intro again.
 */
function PreviewFrame({ templateId, values, replayToken = 0, skipIntro = false, style, className = "", hidden }) {
  const frameRef = useRef(null);
  const [ready, setReady] = useState(false);
  const lang = useSiteLanguage();
  const locale = useInviteLocale();

  const post = useCallback((message) => {
    frameRef.current?.contentWindow?.postMessage(message, window.location.origin);
  }, []);

  useEffect(() => {
    const onMessage = (event) => {
      if (event.origin !== window.location.origin) return;
      if (event.source !== frameRef.current?.contentWindow) return;
      if (event.data?.type === PREVIEW_MSG.ready) setReady(true);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // First data right away, then at most every 300ms while typing
  const sentOnce = useRef(false);
  useEffect(() => {
    if (!ready) return undefined;
    const send = () => {
      sentOnce.current = true;
      post({ type: PREVIEW_MSG.data, payload: { templateId, values, locale, lang } });
    };
    if (!sentOnce.current) {
      send();
      return undefined;
    }
    const timer = setTimeout(send, UPDATE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [ready, templateId, values, locale, lang, post]);

  const firstReplay = useRef(replayToken);
  useEffect(() => {
    if (ready && replayToken !== firstReplay.current) post({ type: PREVIEW_MSG.replay });
  }, [ready, replayToken, post]);

  const params = new URLSearchParams({ hideScrollbar: "1" });
  if (skipIntro) params.set("skipIntro", "1");

  return (
    <iframe
      ref={frameRef}
      src={`${PREVIEW_FRAME_PATH}?${params}`}
      title={templateId}
      tabIndex={hidden ? -1 : undefined}
      aria-hidden={hidden || undefined}
      className={`block border-0 bg-white ${className}`}
      style={style}
    />
  );
}

/** Desktop shows the panel, smaller screens the full screen preview: only one iframe is loaded. */
function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    setWidth(el.getBoundingClientRect().width);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

function Badge() {
  const t = useT();
  return (
    <span className="inline-flex h-7 items-center rounded-full bg-[#332B29] px-3 text-[12px] font-bold uppercase tracking-[0.12em] text-white">
      {t("preview.own.badge")}
    </span>
  );
}

const ghostButtonClass =
  "inline-flex min-h-[40px] items-center justify-center rounded-full border border-lw-primary bg-white px-4 text-[14px] font-bold text-lw-primary";

function ReplayButton({ onClick }) {
  const t = useT();
  return (
    <button type="button" onClick={onClick} className={ghostButtonClass}>
      {t("preview.own.cta.replay")}
    </button>
  );
}

function EmptyHint({ templateId, values }) {
  const t = useT();
  if (buildPreviewInvite(templateId, values).complete) return null;
  return <p className="text-[13px] leading-[18px] text-[#78716C]">{t("preview.own.empty_hint")}</p>;
}

/**
 * Full screen preview (mobile order form, and "See it again" at checkout).
 * Always mounted so it opens instantly; no route change, the page behind keeps its scroll.
 */
export function PreviewOverlay({ open, onClose, templateId, values, source }) {
  const t = useT();
  const [replay, setReplay] = useState(0);
  const backRef = useRef(null);
  const openedAt = useRef(0);
  const [areaRef, areaWidth] = useWidth();

  useEffect(() => {
    if (!open) return undefined;
    openedAt.current = Date.now();
    setReplay((n) => n + 1); // the intro plays each time it opens
    track("preview_opened", {
      template_id: templateId,
      source,
      filled_fields_ratio: buildPreviewInvite(templateId, values).filledRatio,
    });
    const opener = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    backRef.current?.focus();
    const onKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
      opener?.focus?.({ preventScroll: true });
      track("preview_closed", {
        template_id: templateId,
        duration_s: Math.round((Date.now() - openedAt.current) / 1000),
      });
    };
    // Opening is the trigger: values typed earlier don't reopen anything
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const frameWidth = Math.min(FRAME_WIDTH, Math.round(areaWidth) || FRAME_WIDTH);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("preview.own.badge")}
      aria-hidden={!open}
      className={`fixed inset-0 z-[90] flex flex-col bg-[#F7F2EC] ${
        open ? "" : "pointer-events-none invisible"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E0D8] bg-white px-4 py-2 pt-[max(8px,env(safe-area-inset-top,0px))]">
        <button
          ref={backRef}
          type="button"
          onClick={onClose}
          className="inline-flex min-h-[40px] items-center gap-1 text-[14px] font-bold text-lw-primary"
        >
          <span aria-hidden>←</span> {t("preview.own.cta.back")}
        </button>
        <div className="flex items-center gap-2">
          <Badge />
          <ReplayButton
            onClick={() => {
              setReplay((n) => n + 1);
              track("preview_replay_clicked", { template_id: templateId });
            }}
          />
        </div>
      </div>
      <div className="bg-white px-4 pb-2">
        <EmptyHint templateId={templateId} values={values} />
      </div>
      <div ref={areaRef} className="flex min-h-0 flex-1 justify-center">
        <PreviewFrame
          templateId={templateId}
          values={values}
          replayToken={replay}
          hidden={!open}
          style={{ width: frameWidth, height: "100%" }}
        />
      </div>
    </div>,
    document.body
  );
}

/** Checkout: a small picture of their invitation, and a way to see it full screen again. */
export function PreviewThumbnail({ templateId, values }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const scale = 0.3;

  return (
    <section className="flex items-center gap-4 border-t border-[#E8E0D8] pt-4">
      <div
        aria-hidden
        className="relative shrink-0 overflow-hidden rounded-[8px] border border-[#E8E0D8]"
        style={{ width: FRAME_WIDTH * scale, height: 760 * scale }}
      >
        <PreviewFrame
          templateId={templateId}
          values={values}
          skipIntro
          hidden
          className="pointer-events-none absolute left-0 top-0 origin-top-left"
          style={{ width: FRAME_WIDTH, height: 760, transform: `scale(${scale})` }}
        />
      </div>
      <div className="min-w-0">
        <h3 className="font-lora text-[18px] leading-6">{t("checkout.preview.title")}</h3>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`${ghostButtonClass} mt-3`}
        >
          {t("checkout.preview.cta")}
        </button>
      </div>
      <PreviewOverlay
        open={open}
        onClose={() => setOpen(false)}
        templateId={templateId}
        values={values}
        source="checkout"
      />
    </section>
  );
}
