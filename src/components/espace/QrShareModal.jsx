import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  FiCheck,
  FiCopy,
  FiDownload,
  FiGrid,
  FiMail,
  FiShare2,
  FiSmartphone,
  FiX,
} from "react-icons/fi";
import {
  FaFacebookMessenger,
  FaInstagram,
  FaWhatsapp,
} from "react-icons/fa";

function QrShareModal({
  open,
  onClose,
  purchase,
  guest = null,
  onMarkGuestSent = null,
}) {
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [qrError, setQrError] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [toast, setToast] = useState("");
  const [showQrForGuest, setShowQrForGuest] = useState(false);
  const [customMessage, setCustomMessage] = useState("");

  const shareUrl = purchase?.shareUrl || "";
  const title = purchase?.title || "Notre invitation";

  useEffect(() => {
    if (!open || !purchase) return;
    const defaultMsg = guest?.name
      ? `Bonjour ${guest.name}, nous avons le bonheur de vous inviter au mariage de ${title} ! Découvrez notre invitation et confirmez votre présence ici : ${shareUrl}`
      : `Vous êtes invité(e) à ${title} ! Découvrez notre invitation et confirmez votre présence ici : ${shareUrl}`;
    setCustomMessage(defaultMsg);
    setToast("");
    setCopiedLink(false);
    setCopiedMessage(false);
    setShowQrForGuest(false);
  }, [open, purchase, guest, title, shareUrl]);

  useEffect(() => {
    let active = true;
    const shouldRenderQr = open && shareUrl && (!guest || showQrForGuest);
    if (!shouldRenderQr) {
      setQrDataUrl("");
      setQrError("");
      return undefined;
    }

    QRCode.toDataURL(shareUrl, {
      width: 360,
      margin: 2,
      color: {
        dark: "#4B4242",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (active) {
          setQrDataUrl(url);
          setQrError("");
        }
      })
      .catch(() => {
        if (active) {
          setQrError("Impossible de générer le QR Code.");
        }
      });

    return () => {
      active = false;
    };
  }, [open, shareUrl, guest, showQrForGuest]);

  if (!open || !purchase) return null;

  const markSentIfGuest = () => {
    if (guest?.id) {
      onMarkGuestSent?.(guest.id);
    }
  };

  const contact = String(guest?.contact || "").trim();
  const waDigits = contact.replace(/\D/g, "");
  const phoneDigits = contact.replace(/[^\d+]/g, "");
  const emailTarget = contact.includes("@") ? encodeURIComponent(contact) : "";
  const activeMessage = customMessage.trim() || shareUrl;

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      /* ignore clipboard refusal */
    }
  };

  const handleCopyMessage = async (feedback = "Message copié dans le presse-papiers !") => {
    try {
      await navigator.clipboard.writeText(activeMessage);
      setCopiedMessage(true);
      setToast(feedback);
      markSentIfGuest();
      window.setTimeout(() => setCopiedMessage(false), 2400);
    } catch {
      setToast("Sélectionnez et copiez le message ci-dessus.");
    }
  };

  const handleOpenClipboardSocial = async (platformName, url) => {
    await handleCopyMessage(
      `Message copié ! Collez-le dans votre discussion ${platformName}.`
    );
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement("a");
    const safeName = (purchase.slug || purchase.id || "invitation")
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-");
    link.href = qrDataUrl;
    link.download = `lovely-wedding-${safeName}-qr.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleNativeShare = async () => {
    if (typeof navigator === "undefined" || !navigator.share) return;
    try {
      await navigator.share({
        title: `Invitation — ${title}`,
        text: activeMessage,
        url: shareUrl,
      });
      markSentIfGuest();
    } catch {
      /* user cancelled */
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#322C2A]/50 px-4 py-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-share-modal-title"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#EAE0D5] bg-[#FDFBF9] p-6 shadow-2xl sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer la fenêtre de partage"
          className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#EAE0D5] bg-white text-[#4B4242] transition hover:bg-[#F7F2EC]"
        >
          <FiX size={16} />
        </button>

        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A97C72]">
          {guest ? "Envoyer l'invitation" : "Partager l'invitation"}
        </p>
        <h3
          id="qr-share-modal-title"
          className="mt-1 font-lora text-2xl font-medium text-[#4B4242]"
        >
          {guest ? `Pour ${guest.name}` : title}
        </h3>
        <p className="mt-1 text-xs leading-5 text-[#756966]">
          {guest
            ? "Choisissez votre application préférée pour lui envoyer son invitation personnalisée."
            : "Partagez votre lien via Messenger, Instagram, WhatsApp, Email, SMS ou téléchargez le QR Code."}
        </p>

        {/* Link bar */}
        <div className="mt-4 rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8E7D78]">
            Lien personnel de l&apos;invitation
          </p>
          <div className="mt-1 flex items-center justify-between gap-2">
            <span className="truncate text-xs font-medium text-[#4B4242]">{shareUrl}</span>
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#A97C72] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#8E6258]"
            >
              {copiedLink ? <FiCheck size={12} /> : <FiCopy size={12} />}
              {copiedLink ? "Copié" : "Copier lien"}
            </button>
          </div>
        </div>

        {/* Editable invite message */}
        <div className="mt-3 rounded-2xl border border-[#EAE0D5] bg-white p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8E7D78]">
              Message d&apos;accompagnement
            </span>
            <button
              type="button"
              onClick={() => handleCopyMessage()}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#A97C72] hover:text-[#8E6258]"
            >
              {copiedMessage ? <FiCheck size={12} /> : <FiCopy size={12} />}
              {copiedMessage ? "Message copié ✓" : "Copier le message"}
            </button>
          </div>
          <textarea
            rows={3}
            value={customMessage}
            onChange={(e) => setCustomMessage(e.target.value)}
            className="mt-2 w-full rounded-xl border border-[#EFE6DC] bg-[#FCF9F6] p-2.5 text-xs leading-5 text-[#4B4242] focus:border-[#A97C72] focus:outline-none"
          />
        </div>

        {toast ? (
          <p className="mt-3 rounded-xl border border-[#CFE2D5] bg-[#F6FBF7] px-3.5 py-2 text-xs font-semibold text-[#2F6A47]">
            {toast}
          </p>
        ) : null}

        {/* All social & messaging channels */}
        <div className="mt-4">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8E7D78]">
            Envoyer via
          </p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <button
              type="button"
              onClick={() =>
                handleOpenClipboardSocial("Messenger", "https://www.messenger.com/")
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#EAE0D5] bg-white px-3 py-2.5 text-xs font-semibold text-[#4B4242] transition hover:border-[#A97C72] hover:text-[#A97C72]"
            >
              <FaFacebookMessenger size={14} className="text-[#0084FF]" /> Messenger
            </button>

            <button
              type="button"
              onClick={() =>
                handleOpenClipboardSocial(
                  "Instagram",
                  "https://www.instagram.com/direct/inbox/"
                )
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#EAE0D5] bg-white px-3 py-2.5 text-xs font-semibold text-[#4B4242] transition hover:border-[#A97C72] hover:text-[#A97C72]"
            >
              <FaInstagram size={14} className="text-[#E1306C]" /> Instagram
            </button>

            <a
              href={`https://wa.me/${waDigits}?text=${encodeURIComponent(activeMessage)}`}
              target="_blank"
              rel="noreferrer"
              onClick={markSentIfGuest}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#EAE0D5] bg-white px-3 py-2.5 text-xs font-semibold text-[#4B4242] transition hover:border-[#A97C72] hover:text-[#A97C72]"
            >
              <FaWhatsapp size={14} className="text-[#25D366]" /> WhatsApp
            </a>

            <a
              href={`mailto:${emailTarget}?subject=${encodeURIComponent(`Invitation — ${title}`)}&body=${encodeURIComponent(activeMessage)}`}
              onClick={markSentIfGuest}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#EAE0D5] bg-white px-3 py-2.5 text-xs font-semibold text-[#4B4242] transition hover:border-[#A97C72] hover:text-[#A97C72]"
            >
              <FiMail size={14} className="text-[#A97C72]" /> Email
            </a>

            <a
              href={`sms:${phoneDigits}?&body=${encodeURIComponent(activeMessage)}`}
              onClick={markSentIfGuest}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#EAE0D5] bg-white px-3 py-2.5 text-xs font-semibold text-[#4B4242] transition hover:border-[#A97C72] hover:text-[#A97C72]"
            >
              <FiSmartphone size={14} className="text-[#4B4242]" /> SMS
            </a>

            <button
              type="button"
              onClick={() => handleCopyMessage()}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#EAE0D5] bg-white px-3 py-2.5 text-xs font-semibold text-[#4B4242] transition hover:border-[#A97C72] hover:text-[#A97C72]"
            >
              {copiedMessage ? <FiCheck size={14} /> : <FiCopy size={14} />}
              Copier texte
            </button>
          </div>
        </div>

        {typeof navigator !== "undefined" && typeof navigator.share === "function" ? (
          <button
            type="button"
            onClick={handleNativeShare}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#4B4242] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-[#322C2A]"
          >
            <FiShare2 size={14} /> Autres applications (appareil)
          </button>
        ) : null}

        {/* QR Code section (prominent for general share, toggleable for individual guest) */}
        {guest && !showQrForGuest ? (
          <button
            type="button"
            onClick={() => setShowQrForGuest(true)}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#EAE0D5] bg-white px-4 py-2.5 text-xs font-semibold text-[#4B4242] transition hover:bg-[#F7F2EC]"
          >
            <FiGrid size={14} /> Afficher le QR Code pour {guest.name}
          </button>
        ) : (
          <div className="mt-4 flex flex-col items-center rounded-2xl border border-[#EAE0D5] bg-white p-5">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR Code pour ${title}`}
                className="h-40 w-40 rounded-xl border border-[#F3ECE4] p-1.5"
              />
            ) : qrError ? (
              <p className="py-10 text-xs text-rose-700">{qrError}</p>
            ) : (
              <div className="flex h-40 w-40 items-center justify-center rounded-xl bg-[#F7F2EC] text-xs text-[#756966]">
                Génération du QR...
              </div>
            )}

            <button
              type="button"
              onClick={handleDownloadQr}
              disabled={!qrDataUrl}
              className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#EAE0D5] bg-[#F7F2EC] px-4 py-2 text-xs font-semibold text-[#4B4242] transition hover:bg-[#EFE6DC] disabled:opacity-50"
            >
              <FiDownload size={14} /> Télécharger le QR Code (PNG)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default QrShareModal;
