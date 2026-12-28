import React, { Suspense, useState } from "react";
import {
  FiCheck,
  FiCopy,
  FiExternalLink,
  FiGrid,
  FiShare2,
} from "react-icons/fi";
import { getDigitalInviteTemplate } from "../../templates/digitalInviteTemplates";

const NATIVE_WIDTH = 430;
const SCREEN_WIDTH = 278;
const SCREEN_HEIGHT = 556;
const SCALE = SCREEN_WIDTH / NATIVE_WIDTH;

function InviteLiveSidebar({ purchase, onOpenShare }) {
  const [copied, setCopied] = useState(false);

  if (!purchase) return null;

  const templateEntry = getDigitalInviteTemplate(purchase.templateId);
  const TemplateComponent = templateEntry?.Component || null;
  const previewInvite = purchase.inviteData
    ? purchase.inviteData
    : templateEntry?.defaults
      ? {
          ...templateEntry.defaults,
          title: purchase.title || templateEntry.defaults.title,
        }
      : null;

  const handleCopy = async () => {
    if (!purchase.shareUrl) return;
    try {
      await navigator.clipboard.writeText(purchase.shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore clipboard refusal */
    }
  };

  return (
    <aside className="xl:sticky xl:top-24">
      <div className="rounded-3xl border border-[#EAE0D5] bg-white p-5 shadow-[0_14px_38px_-22px_rgba(75,66,66,0.22)]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#A97C72]">
              Aperçu en direct
            </p>
            <h2 className="mt-0.5 truncate font-lora text-lg font-medium text-[#4B4242]">
              {purchase.title}
            </h2>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
              purchase.isPublished
                ? "bg-[#EBF4EE] text-[#2F6A47]"
                : "bg-[#FBF3E4] text-[#8D6424]"
            }`}
          >
            {purchase.isPublished ? "En ligne" : "Modèle"}
          </span>
        </div>

        {/* Interactive Phone Frame */}
        <div className="mt-4 flex justify-center">
          <div
            className="relative rounded-[42px] border-[7px] border-[#262120] bg-[#1D1918] p-1.5 shadow-[0_22px_45px_-18px_rgba(38,33,32,0.45)]"
            style={{ width: SCREEN_WIDTH + 26 }}
          >
            {/* Top Dynamic Island notch */}
            <div className="pointer-events-none absolute left-1/2 top-3 z-20 h-4 w-20 -translate-x-1/2 rounded-full bg-[#1D1918]" />

            <div
              className="relative overflow-y-auto overflow-x-hidden rounded-[32px] bg-[#FAF6F1]"
              style={{
                width: SCREEN_WIDTH,
                height: SCREEN_HEIGHT,
                scrollbarWidth: "thin",
              }}
            >
              {TemplateComponent && previewInvite ? (
                <Suspense
                  fallback={
                    <div className="flex h-full items-center justify-center px-4 text-center text-xs text-[#756966]">
                      Chargement de votre invitation...
                    </div>
                  }
                >
                  <div
                    style={{
                      width: SCREEN_WIDTH,
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: NATIVE_WIDTH,
                        transform: `scale(${SCALE})`,
                        transformOrigin: "top left",
                      }}
                    >
                      <TemplateComponent
                        invite={previewInvite}
                        previewMode
                        demoInMockup
                      />
                    </div>
                  </div>
                </Suspense>
              ) : (
                <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                  <p className="font-lora text-base text-[#4B4242]">
                    {purchase.templateLabel || "Votre invitation"}
                  </p>
                  <p className="mt-2 text-xs leading-5 text-[#756966]">
                    L&apos;aperçu apparaîtra dès que votre invitation sera liée à votre espace.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Share & Actions footer */}
        <div className="mt-4 rounded-2xl border border-[#EFE6DC] bg-[#FAF6F1] p-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8E7D78]">
            Lien de cet achat
          </p>
          <p className="mt-1 truncate text-xs font-medium text-[#4B4242]">
            {purchase.shareUrl}
          </p>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E4D6C8] bg-white px-3 py-2 text-xs font-semibold text-[#4B4242] transition hover:border-[#A97C72] hover:text-[#A97C72]"
            >
              {copied ? <FiCheck size={13} /> : <FiCopy size={13} />}
              {copied ? "Copié ✓" : "Copier le lien"}
            </button>

            <button
              type="button"
              onClick={() => onOpenShare?.(purchase)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#A97C72] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#8E6258]"
            >
              <FiShare2 size={13} /> Partager / QR
            </button>
          </div>

          <div className="mt-2 flex items-center gap-2">
            <a
              href={purchase.routePath}
              target="_blank"
              rel="noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#E4D6C8] bg-white px-3 py-2 text-xs font-semibold text-[#4B4242] transition hover:bg-[#F7F2EC]"
            >
              <FiExternalLink size={13} /> Ouvrir en plein écran
            </a>
            <button
              type="button"
              onClick={() => onOpenShare?.(purchase)}
              aria-label="Afficher le QR Code"
              className="inline-flex items-center justify-center rounded-xl border border-[#E4D6C8] bg-white p-2 text-[#4B4242] transition hover:border-[#A97C72] hover:text-[#A97C72]"
            >
              <FiGrid size={15} />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}

export default InviteLiveSidebar;
