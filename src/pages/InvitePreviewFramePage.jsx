import React, { Suspense, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { translate } from "../i18n/strings";
import { getDigitalInviteTemplate } from "../templates/digitalInviteTemplates";
import { buildPreviewInvite, DEMO_MARK, PREVIEW_MSG } from "../utils/invitePreview";

const DEMO_ATTR = "data-lw-demo";
const FADE_CSS = `[${DEMO_ATTR}]{opacity:.4 !important;transition:opacity .2s}`;

/** Fades every element whose text still holds demo content (see DEMO_MARK). */
function fadeDemoText(root) {
  root.querySelectorAll(`[${DEMO_ATTR}]`).forEach((el) => el.removeAttribute(DEMO_ATTR));
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeValue.includes(DEMO_MARK)) node.parentElement?.setAttribute(DEMO_ATTR, "");
  }
}

/**
 * Preview mode: nothing is sent and no link leaves the preview.
 * RSVP forms, fields and outgoing links explain that they work once online.
 */
function useDisabledActions(lang) {
  const [tip, setTip] = useState(null);

  useEffect(() => {
    let timer;
    const show = (event, target) => {
      const box = target?.getBoundingClientRect?.();
      const x = event.clientX || (box ? box.left + box.width / 2 : window.innerWidth / 2);
      const y = event.clientY || (box ? box.top : window.innerHeight / 2);
      setTip({ x, y });
      clearTimeout(timer);
      timer = setTimeout(() => setTip(null), 2600);
    };
    const block = (event, target) => {
      event.preventDefault();
      event.stopPropagation();
      show(event, target);
    };

    const onClick = (event) => {
      const link = event.target.closest?.("a[href]");
      if (link && !link.getAttribute("href").startsWith("#")) return block(event, link);
      const button = event.target.closest?.("button");
      if (button && (button.type === "submit" || button.closest("form"))) block(event, button);
    };
    const onSubmit = (event) => block(event, event.target);
    const onFocus = (event) => {
      const field = event.target.closest?.("input, textarea, select");
      if (!field) return;
      field.blur();
      show(event, field);
    };

    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    document.addEventListener("focusin", onFocus, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
      document.removeEventListener("focusin", onFocus, true);
    };
  }, []);

  if (!tip) return null;
  const left = Math.min(Math.max(tip.x, 120), window.innerWidth - 120);
  const top = Math.max(tip.y - 12, 56);
  return (
    <div
      role="status"
      style={{ left, top }}
      className="pointer-events-none fixed z-[10000] w-max max-w-[220px] -translate-x-1/2 -translate-y-full rounded-[8px] bg-[#332B29] px-3 py-2 text-center font-glacial text-[13px] leading-[18px] text-white shadow-lg"
    >
      {translate(lang, "preview.own.disabled_action")}
    </div>
  );
}

/**
 * Rendered inside the preview iframe only (order form and checkout).
 * Gets the form values from the parent page; nothing leaves the browser.
 */
function InvitePreviewFramePage() {
  const [state, setState] = useState(null); // { templateId, values, locale, lang }
  const [replayKey, setReplayKey] = useState(0);
  const tip = useDisabledActions(state?.lang || "fr");

  useEffect(() => {
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex, nofollow";
    document.head.appendChild(robots);

    const onMessage = (event) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const { type, payload } = event.data || {};
      if (type === PREVIEW_MSG.data) setState(payload);
      if (type === PREVIEW_MSG.replay) {
        window.scrollTo(0, 0);
        setReplayKey((key) => key + 1);
      }
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: PREVIEW_MSG.ready }, window.location.origin);
    return () => {
      window.removeEventListener("message", onMessage);
      robots.remove();
    };
  }, []);

  const invite = useMemo(
    () => (state ? buildPreviewInvite(state.templateId, state.values, state.locale).invite : null),
    [state]
  );

  // Templates render in steps (lazy load, intro, reveal), some in portals: watch the whole page
  useLayoutEffect(() => {
    const root = document.body;
    if (!invite) return undefined;
    fadeDemoText(root);
    let frame = 0;
    const observer = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => fadeDemoText(root));
    });
    observer.observe(root, { childList: true, subtree: true, characterData: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [invite, replayKey]);

  const template = invite && getDigitalInviteTemplate(invite.template);
  if (!template) return null;
  const TemplateComponent = template.Component;

  return (
    <div lang={state.locale}>
      <style>{FADE_CSS}</style>
      <Suspense fallback={<div className="min-h-screen bg-[#F7F2EC]" />}>
        {/* Same key while typing: text changes don't replay the intro */}
        <TemplateComponent key={replayKey} invite={invite} />
      </Suspense>
      {tip}
    </div>
  );
}

export default InvitePreviewFramePage;
