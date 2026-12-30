import React, { useEffect, useState } from "react";
import { FiLock, FiX } from "react-icons/fi";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";

/**
 * Formulaire « Écrire un avis » — réservé aux comptes connectés.
 */
function WriteReviewModal({ open, onClose, onSubmit, productName = "" }) {
  const { user, profile, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const defaultName = profile?.fullName || user?.displayName || "";
  const [name, setName] = useState(defaultName);
  const [rating, setRating] = useState(5);
  const [text, setText] = useState("");
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return undefined;
    setName(profile?.fullName || user?.displayName || "");
    setRating(5);
    setText("");
    setSent(false);
    setSubmitting(false);
    setError("");
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose, profile?.fullName, user?.displayName]);

  if (!open) return null;

  const returnState = { from: `${location.pathname}${location.search}` };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      setError("Vous devez être connecté pour publier un avis.");
      return;
    }
    setError("");
    const trimmedName = name.trim();
    const trimmedText = text.trim();
    if (!trimmedName) {
      setError("Indiquez votre nom.");
      return;
    }
    if (!trimmedText) {
      setError("Écrivez votre avis.");
      return;
    }
    const now = new Date();
    const dateLabel = `Posté le ${now.getDate()} ${now.toLocaleDateString("fr-FR", {
      month: "long",
    })} ${now.getFullYear()}`;

    try {
      setSubmitting(true);
      await onSubmit?.({
        name: trimmedName,
        meta: productName ? `Avis client • ${productName}` : "Avis client",
        text: `“${trimmedText}”`,
        date: dateLabel,
        rating,
      });
      setSent(true);
    } catch (err) {
      setError(err?.message || "Impossible de publier votre avis pour le moment.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-[#332B29]/45 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="write-review-title"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85vh] w-full max-w-[440px] overflow-hidden rounded-t-[24px] bg-white shadow-[0_16px_48px_rgba(51,43,41,0.22)] sm:rounded-[24px]"
      >
        <div className="flex items-center justify-between border-b border-[#EAE0D5] px-6 py-4">
          <h2
            id="write-review-title"
            className="font-lora text-[20px] font-medium leading-7 text-[#332B29]"
          >
            Écrire un avis{productName ? ` · ${productName}` : ""}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex size-8 items-center justify-center rounded-full text-[#766B65] transition-colors hover:bg-[#F7F2EC] hover:text-[#332B29]"
          >
            <FiX className="size-5" strokeWidth={1.6} />
          </button>
        </div>

        <div className="max-h-[min(70vh,calc(100dvh-5rem))] overflow-y-auto px-6 pb-[max(24px,env(safe-area-inset-bottom,0px))] pt-5">
          {loading ? (
            <p className="py-8 text-center font-glacial text-[14px] text-[#78716C]">
              Vérification de votre compte…
            </p>
          ) : !user ? (
            <div className="py-4 text-center">
              <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#FCF6F7] text-lw-primary">
                <FiLock className="size-5" aria-hidden />
              </span>
              <h3 className="mt-4 font-lora text-[21px] font-medium text-[#332B29]">
                Connectez-vous pour écrire un avis
              </h3>
              <p className="mt-2 font-glacial text-[14px] leading-5 text-[#78716C]">
                Un compte Lovely Wedding est nécessaire pour partager votre expérience
                {productName ? ` sur ${productName}` : ""}.
              </p>

              <div className="mt-6 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onClose?.();
                    navigate("/login", { state: returnState });
                  }}
                  className="inline-flex h-12 w-full items-center justify-center rounded-full bg-lw-primary font-glacial text-[15px] font-bold text-white transition-colors hover:bg-lw-primaryHover"
                >
                  Se connecter
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose?.();
                    navigate("/signup", { state: returnState });
                  }}
                  className="inline-flex h-12 w-full items-center justify-center rounded-full border-[1.5px] border-lw-primary bg-white font-glacial text-[15px] font-bold text-lw-primary transition-colors hover:bg-[#FCF6F7]"
                >
                  Créer un compte
                </button>
              </div>
            </div>
          ) : sent ? (
            <div className="py-8 text-center">
              <p className="font-lora text-[22px] text-[#332B29]">Merci pour votre avis !</p>
              <p className="mt-2 font-glacial text-[14px] text-[#78716C]">
                Votre témoignage a bien été publié
                {productName ? ` pour ${productName}` : ""}.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 inline-flex h-12 items-center justify-center rounded-full bg-lw-primary px-8 font-glacial text-[14px] font-bold text-white transition-colors hover:bg-lw-primaryHover"
              >
                Fermer
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <label className="block">
                <span className="font-glacial text-[13px] font-bold text-[#766B65]">Votre nom</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-[10px] border border-[#E4D8CC] bg-[#FAF7F4] px-3.5 font-glacial text-[14px] text-[#332B29] outline-none focus:border-lw-primary"
                  placeholder="Ex. Lilia & Rayen"
                  autoComplete="name"
                />
              </label>

              <fieldset>
                <legend className="font-glacial text-[13px] font-bold text-[#766B65]">Note</legend>
                <div className="mt-1.5 flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      aria-label={`${n} étoile${n > 1 ? "s" : ""}`}
                      aria-pressed={rating === n}
                      onClick={() => setRating(n)}
                      className={`text-[24px] leading-none transition-transform hover:scale-110 ${
                        n <= rating ? "text-[#D4A43C]" : "text-[#E8E0D8]"
                      }`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </fieldset>

              <label className="block">
                <span className="font-glacial text-[13px] font-bold text-[#766B65]">
                  Votre avis
                </span>
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  rows={4}
                  className="mt-1.5 w-full resize-none rounded-[10px] border border-[#E4D8CC] bg-[#FAF7F4] px-3.5 py-2.5 font-glacial text-[14px] text-[#332B29] outline-none focus:border-lw-primary"
                  placeholder="Partagez votre expérience…"
                />
              </label>

              {error ? (
                <p className="font-glacial text-[13px] text-lw-primary" role="alert">
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={submitting}
                className="mt-1 flex h-12 w-full items-center justify-center rounded-full bg-lw-primary font-glacial text-[15px] font-bold text-white transition-colors hover:bg-lw-primaryHover disabled:opacity-50"
              >
                {submitting ? "Publication…" : "Publier mon avis"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default WriteReviewModal;
