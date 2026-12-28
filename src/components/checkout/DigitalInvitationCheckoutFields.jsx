import React from "react";
import { buildClientInviteSlug } from "../../services/digitalInvites";

const defaultFieldClass =
  "w-full rounded-[5px] border border-[#A19A9A] bg-white px-4 py-3 font-glacial text-[14px] leading-[18px] tracking-normal text-[#4B4242] outline-none transition focus:border-[#A97C72] disabled:opacity-60";

export const DEFAULT_INVITATION_DETAILS = {
  brideName: "",
  groomName: "",
  eventDate: "",
  eventTime: "",
  venueName: "",
  city: "",
  mapUrl: "",
  storyText: "",
};

function DigitalInvitationCheckoutFields({
  values,
  onChange,
  templateId = "invitation",
  disabled = false,
  fieldClass = defaultFieldClass,
  surfaceClass = "rounded-[8px] border border-[#C4BBB3] bg-white/80 p-4 sm:p-5",
}) {
  const updateField = (key, nextValue) => {
    onChange({
      ...values,
      [key]: nextValue,
    });
  };

  const previewSlug = buildClientInviteSlug({
    templateId,
    brideName: values.brideName,
    groomName: values.groomName,
    orderId: "xxxxxx",
  });

  const hostPreview =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : "https://lovelywedding.tn";

  return (
    <div className={surfaceClass}>
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#A97C72]">
        Personnalisation de votre e-invitation
      </p>
      <h3 className="mt-1 font-lora text-[20px] font-medium leading-[28px] text-[#4B4242]">
        Informations des mariés &amp; de la célébration
      </h3>
      <p className="mt-1 font-glacial text-[13px] leading-[18px] text-[#78716C]">
        Ces détails pré-remplissent votre e-invitation et génèrent son lien personnel aux prénoms
        des mariés.
      </p>

      <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block font-glacial text-[13px] font-bold text-[#4B4242]">
            Prénom de la mariée *
          </span>
          <input
            required
            type="text"
            placeholder="Ex: Dorra"
            value={values.brideName}
            onChange={(e) => updateField("brideName", e.target.value)}
            disabled={disabled}
            className={fieldClass}
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block font-glacial text-[13px] font-bold text-[#4B4242]">
            Prénom du marié *
          </span>
          <input
            required
            type="text"
            placeholder="Ex: Bilel"
            value={values.groomName}
            onChange={(e) => updateField("groomName", e.target.value)}
            disabled={disabled}
            className={fieldClass}
          />
        </label>
      </div>

      {/* Live link preview based on bride & groom names */}
      <div className="mt-3 rounded-[5px] border border-[#DFD2C4] bg-[#FAF6F1] px-3.5 py-2.5">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8E7D78]">
          Aperçu du lien généré
        </p>
        <p className="mt-0.5 truncate font-glacial text-[13px] font-bold text-[#4B4242]">
          {hostPreview}/{previewSlug}
        </p>
      </div>

      <div className="mt-3.5 grid gap-3.5 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block font-glacial text-[13px] font-bold text-[#4B4242]">
            Date du mariage *
          </span>
          <input
            required
            type="date"
            value={values.eventDate}
            onChange={(e) => updateField("eventDate", e.target.value)}
            disabled={disabled}
            className={fieldClass}
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block font-glacial text-[13px] font-bold text-[#4B4242]">
            Heure de début
          </span>
          <input
            type="text"
            placeholder="Ex: 19:00"
            value={values.eventTime}
            onChange={(e) => updateField("eventTime", e.target.value)}
            disabled={disabled}
            className={fieldClass}
          />
        </label>
      </div>

      <div className="mt-3.5 grid gap-3.5 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block font-glacial text-[13px] font-bold text-[#4B4242]">
            Lieu / Salle de réception *
          </span>
          <input
            required
            type="text"
            placeholder="Ex: Dar Sidi Bou Said"
            value={values.venueName}
            onChange={(e) => updateField("venueName", e.target.value)}
            disabled={disabled}
            className={fieldClass}
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block font-glacial text-[13px] font-bold text-[#4B4242]">
            Ville *
          </span>
          <input
            required
            type="text"
            placeholder="Ex: Sidi Bou Said"
            value={values.city}
            onChange={(e) => updateField("city", e.target.value)}
            disabled={disabled}
            className={fieldClass}
          />
        </label>
      </div>

      <label className="mt-3.5 block">
        <span className="mb-1.5 block font-glacial text-[13px] font-bold text-[#4B4242]">
          Lien Google Maps du lieu (optionnel)
        </span>
        <input
          type="url"
          placeholder="https://maps.google.com/..."
          value={values.mapUrl}
          onChange={(e) => updateField("mapUrl", e.target.value)}
          disabled={disabled}
          className={fieldClass}
        />
      </label>

      <label className="mt-3.5 block">
        <span className="mb-1.5 block font-glacial text-[13px] font-bold text-[#4B4242]">
          Petit mot / Notre histoire (optionnel)
        </span>
        <textarea
          rows={2}
          placeholder="Texte affiché sur votre invitation (laissez vide pour conserver le texte du modèle)."
          value={values.storyText}
          onChange={(e) => updateField("storyText", e.target.value)}
          disabled={disabled}
          className={fieldClass}
        />
      </label>
    </div>
  );
}

export default DigitalInvitationCheckoutFields;
