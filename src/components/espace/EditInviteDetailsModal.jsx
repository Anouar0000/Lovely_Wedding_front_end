import React, { useEffect, useState } from "react";
import { FiCheck, FiLink2, FiX } from "react-icons/fi";
import {
  buildClientInviteSlug,
  sanitizeInviteSlug,
  updateClientInviteAndSlug,
} from "../../services/digitalInvites";

const inputClass =
  "w-full rounded-xl border border-[#DFD2C4] bg-white px-3.5 py-2.5 text-xs text-[#4B4242] placeholder:text-[#9E8E89] focus:border-[#A97C72] focus:outline-none disabled:opacity-60";

function EditInviteDetailsModal({ open, onClose, purchase, user, onSaved }) {
  const invite = purchase?.inviteData || null;

  const [brideName, setBrideName] = useState("");
  const [groomName, setGroomName] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventTime, setEventTime] = useState("");
  const [venueName, setVenueName] = useState("");
  const [city, setCity] = useState("");
  const [mapUrl, setMapUrl] = useState("");
  const [storyText, setStoryText] = useState("");
  const [slugInput, setSlugInput] = useState("");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !invite) return;
    const rawCouple = String(invite.coupleNames || "").trim();
    const parts = rawCouple.split(/\s*[&+]\s*/);
    const derivedBride = invite.brideName || parts[0] || "";
    const derivedGroom = invite.groomName || parts[1] || "";

    setBrideName(derivedBride);
    setGroomName(derivedGroom);
    setEventDate(invite.eventDate || "");
    setEventTime(invite.time || invite.eventTime || "");
    setVenueName(invite.venueName || invite.celebration1Title || "");
    setCity(invite.city || "");
    setMapUrl(invite.mapUrl || invite.celebration1MapUrl || "");
    setStoryText(invite.storyText || invite.ourStoryText || "");
    setSlugInput(invite.slug || invite.id || "");
    setSlugManuallyEdited(false);
    setError("");
  }, [open, invite]);

  // Automatically suggest a <bride>-et-<groom>-<orderSuffix> link as the names are typed
  useEffect(() => {
    if (!open || !invite || slugManuallyEdited) return;
    if (!brideName.trim() && !groomName.trim()) return;
    const nextSuggested = buildClientInviteSlug({
      templateId: invite.template || purchase?.templateId,
      brideName,
      groomName,
      orderId: invite.orderId || invite.id,
    });
    setSlugInput(nextSuggested);
  }, [open, invite, purchase?.templateId, brideName, groomName, slugManuallyEdited]);

  if (!open || !invite) return null;

  const canRenameSlug = Boolean(invite.orderId);
  const cleanedPreviewSlug =
    sanitizeInviteSlug(slugInput) || invite.slug || invite.id;
  const origin =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : "";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!brideName.trim() || !groomName.trim()) {
      setError("Veuillez renseigner les prénoms de la mariée et du marié.");
      return;
    }

    setSaving(true);
    try {
      const updatedInvite = await updateClientInviteAndSlug({
        user,
        currentInvite: invite,
        invitationDetails: {
          brideName,
          groomName,
          eventDate,
          eventTime,
          venueName,
          city,
          mapUrl,
          storyText,
        },
        desiredSlug: canRenameSlug ? cleanedPreviewSlug : invite.id,
      });
      onSaved?.(updatedInvite, invite.id);
      onClose();
    } catch (err) {
      setError(
        err?.message || "Impossible d'enregistrer les modifications pour le moment."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#322C2A]/50 px-4 py-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-invite-modal-title"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#EAE0D5] bg-[#FDFBF9] p-6 shadow-2xl sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#EAE0D5] bg-white text-[#4B4242] transition hover:bg-[#F7F2EC]"
        >
          <FiX size={16} />
        </button>

        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A97C72]">
          Personnaliser mon lien &amp; mes informations
        </p>
        <h3
          id="edit-invite-modal-title"
          className="mt-1 font-lora text-2xl font-medium text-[#4B4242]"
        >
          Modifier l&apos;invitation
        </h3>
        <p className="mt-1 text-xs leading-5 text-[#756966]">
          Mettez à jour les prénoms des mariés, la date, le lieu et le lien personnel de votre
          e-invitation.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold text-[#4B4242]">
                Prénom de la mariée *
              </span>
              <input
                required
                type="text"
                value={brideName}
                onChange={(e) => setBrideName(e.target.value)}
                disabled={saving}
                placeholder="Ex: Dorra"
                className={inputClass}
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold text-[#4B4242]">
                Prénom du marié *
              </span>
              <input
                required
                type="text"
                value={groomName}
                onChange={(e) => setGroomName(e.target.value)}
                disabled={saving}
                placeholder="Ex: Bilel"
                className={inputClass}
              />
            </label>
          </div>

          {/* Link slug editor */}
          <div className="rounded-2xl border border-[#EAE0D5] bg-white p-3.5">
            <label className="block">
              <span className="mb-1 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#4B4242]">
                <FiLink2 size={12} className="text-[#A97C72]" />
                Lien personnel de l&apos;invitation
              </span>
              <input
                type="text"
                value={slugInput}
                onChange={(e) => {
                  setSlugManuallyEdited(true);
                  setSlugInput(e.target.value);
                }}
                disabled={saving || !canRenameSlug}
                placeholder="dorra-et-bilel-8zrp7n"
                className={inputClass}
              />
            </label>
            <p className="mt-1.5 truncate text-[11px] font-medium text-[#A97C72]">
              {origin}/{cleanedPreviewSlug}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold text-[#4B4242]">
                Date du mariage
              </span>
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                disabled={saving}
                className={inputClass}
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold text-[#4B4242]">
                Heure de début
              </span>
              <input
                type="text"
                value={eventTime}
                onChange={(e) => setEventTime(e.target.value)}
                disabled={saving}
                placeholder="Ex: 19:00"
                className={inputClass}
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold text-[#4B4242]">
                Lieu / Salle
              </span>
              <input
                type="text"
                value={venueName}
                onChange={(e) => setVenueName(e.target.value)}
                disabled={saving}
                placeholder="Ex: Dar Sidi Bou Said"
                className={inputClass}
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold text-[#4B4242]">
                Ville
              </span>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                disabled={saving}
                placeholder="Ex: Sidi Bou Said"
                className={inputClass}
              />
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold text-[#4B4242]">
              Lien Google Maps (optionnel)
            </span>
            <input
              type="url"
              value={mapUrl}
              onChange={(e) => setMapUrl(e.target.value)}
              disabled={saving}
              placeholder="https://maps.google.com/..."
              className={inputClass}
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold text-[#4B4242]">
              Notre histoire / Message (optionnel)
            </span>
            <textarea
              rows={2}
              value={storyText}
              onChange={(e) => setStoryText(e.target.value)}
              disabled={saving}
              className={inputClass}
            />
          </label>

          {error ? (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
              {error}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-full border border-[#DFD2C4] bg-white px-4 py-2 text-xs font-semibold text-[#4B4242] transition hover:bg-[#F7F2EC]"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#A97C72] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#8E6258] disabled:opacity-60"
            >
              <FiCheck size={13} />
              {saving ? "Enregistrement..." : "Mettre à jour le lien"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditInviteDetailsModal;
