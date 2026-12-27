import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { WHATSAPP_URL } from "../../config/siteContact";

function scrollToSection(e, id, navigateHome = false, navigate) {
  e.preventDefault();
  const el = document.getElementById(id);
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    window.history.replaceState(null, "", `#${id}`);
    return;
  }
  if (navigateHome && navigate) {
    navigate(`/#${id}`);
  }
}

/** Footer — Figma 2147:1257 (Desktop espresso 2-bandes · Mobile compact) */
function DigitalHomeFooter() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);

  const onSubmit = (e) => {
    e.preventDefault();
    setDone(true);
  };

  const goSection = (e, id) => scrollToSection(e, id, true, navigate);

  return (
    <footer className="bg-[#3D322E] px-4 pb-10 pt-10 text-[#EFE7E2] lg:bg-[#332B29] lg:px-12 lg:pb-12 lg:pt-16 xl:px-[160px]">
      <div className="mx-auto w-full max-w-[428px] lg:max-w-none">
        {/* Mobile Brand + Newsletter (Figma 2247:1800..1814) */}
        <div className="border-b border-white/15 pb-8 lg:hidden">
          <div className="text-center">
            <Link
              to="/"
              className="inline-block font-antic text-[26px] font-normal leading-tight tracking-[-0.02em] text-white"
            >
              Lovely Invitations
            </Link>
            <p className="mt-2 font-glacial text-[13px] font-normal leading-[18px] text-[#CFC3BC]">
              Des invitations pensées pour tous les moments qui comptent.
            </p>
            <p className="mt-1 font-glacial text-[11.5px] font-normal leading-4 text-[#A89B94]">
              Digitales &amp; imprimées · Fait avec soin en Tunisie
            </p>
          </div>

          <h2 className="mt-7 text-center font-lora text-[20px] font-normal leading-7 text-white">
            Rejoignez la communauté
          </h2>
          <p className="mx-auto mt-1.5 max-w-[296px] text-center font-glacial text-[13px] font-normal leading-[18px] text-[#CFC3BC]">
            Nos nouveautés, inspirations et offres exclusives, une fois par mois.
          </p>

          <form
            onSubmit={onSubmit}
            className="relative mx-auto mt-5 flex h-[52px] w-full max-w-[375px] items-center"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (done) setDone(false);
              }}
              placeholder="votre@email.com"
              className="h-[52px] w-full rounded-full border border-[#6B5C56] bg-[#4B3F3A] py-2.5 pl-5 pr-[134px] font-glacial text-[13.5px] text-white outline-none placeholder:text-[#A89B94]"
            />
            <button
              type="submit"
              className="absolute right-1 top-1/2 flex h-[44px] w-[124px] -translate-y-1/2 items-center justify-center rounded-full bg-lw-primary font-glacial text-[13.5px] font-bold text-white hover:bg-lw-primaryHover"
            >
              S&apos;inscrire
            </button>
          </form>
          {done ? (
            <p className="mt-2 text-center font-glacial text-xs text-[#EFE7E2]/80">
              Merci — inscription enregistrée.
            </p>
          ) : null}
        </div>

        {/* Desktop top band (Figma 2147:1257 Footer_Top_Band) */}
        <div className="hidden items-start justify-between gap-12 border-b border-white/15 pb-12 lg:flex">
          <div className="max-w-[440px]">
            <Link
              to="/"
              className="inline-block font-antic text-[32px] font-normal leading-[1.15] tracking-[-0.02em] text-white transition-opacity hover:opacity-90"
            >
              Lovely Invitations
            </Link>
            <p className="mt-3 font-glacial text-[16px] font-normal leading-6 text-[#EFE7E2]">
              Des invitations de mariage qui racontent votre histoire.
            </p>
            <p className="mt-1.5 font-glacial text-[13px] font-normal leading-5 text-[#B5AAA0]">
              Invitations digitales &amp; imprimées sur mesure · Tunisie
            </p>
          </div>

          <div className="w-full max-w-[440px]">
            <h2 className="font-lora text-[24px] font-medium leading-[1.2] tracking-[-0.01em] text-white">
              Rejoignez la communauté
            </h2>
            <p className="mt-1.5 font-glacial text-[14px] font-normal leading-5 text-[#D8CFC7]">
              Nos nouveautés, inspirations et offres exclusives, une fois par mois.
            </p>

            <form onSubmit={onSubmit} className="relative mt-5 flex h-[46px] w-full items-center">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (done) setDone(false);
                }}
                placeholder="votre@email.com"
                className="h-[46px] w-full rounded-full border border-white/20 bg-white/10 py-2.5 pl-5 pr-[124px] font-glacial text-[14px] text-white outline-none transition-colors placeholder:text-[#B5AAA0] focus:border-white/40"
              />
              <button
                type="submit"
                className="absolute right-0 top-1/2 flex h-[46px] w-[112px] -translate-y-1/2 items-center justify-center rounded-full bg-lw-primary font-glacial text-[14px] font-bold text-white transition-colors hover:bg-lw-primaryHover"
              >
                S&apos;inscrire
              </button>
            </form>
            {done ? (
              <p className="mt-2 font-glacial text-[12px] text-[#EFE7E2]/80">
                Merci — inscription enregistrée.
              </p>
            ) : null}
          </div>
        </div>

        {/* Navigation columns — Desktop 4 cols / Mobile 2 cols alignées à gauche (Figma 2247:1815) */}
        <div className="mt-8 grid grid-cols-2 gap-x-8 gap-y-8 border-b border-white/15 pb-8 text-left lg:mt-0 lg:grid-cols-4 lg:gap-12 lg:py-12">
          <div>
            <h3 className="font-glacial text-[12px] font-bold tracking-[0.12em] text-[#D8B9AE]">
              COLLECTION
            </h3>
            <ul className="mt-3.5 space-y-2.5 font-glacial text-[14px] font-normal leading-[1.45] text-[#EFE7E2]">
              <li>
                <Link to="/invitations-digital" className="transition-colors hover:text-white hover:underline">
                  Invitations Digitales
                </Link>
              </li>
              <li>
                <a
                  href="/#save-the-dates"
                  className="transition-colors hover:text-white hover:underline"
                  onClick={(e) => goSection(e, "save-the-dates")}
                >
                  Save the Dates
                </a>
              </li>
              <li>
                <Link to="/invitations-physique" className="transition-colors hover:text-white hover:underline">
                  Modèles Imprimés
                </Link>
              </li>
              <li>
                <a
                  href="/#forfaits"
                  className="transition-colors hover:text-white hover:underline"
                  onClick={(e) => goSection(e, "forfaits")}
                >
                  Forfaits &amp; Tarifs
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-glacial text-[12px] font-bold tracking-[0.12em] text-[#D8B9AE]">
              À PROPOS
            </h3>
            <ul className="mt-3.5 space-y-2.5 font-glacial text-[14px] font-normal leading-[1.45] text-[#EFE7E2]">
              <li>
                <a
                  href="/#experience"
                  className="transition-colors hover:text-white hover:underline"
                  onClick={(e) => goSection(e, "experience")}
                >
                  Notre histoire
                </a>
              </li>
              <li>
                <a
                  href="/#equipe"
                  className="transition-colors hover:text-white hover:underline"
                  onClick={(e) => goSection(e, "equipe")}
                >
                  Notre équipe
                </a>
              </li>
              <li>
                <a
                  href="/#our-story"
                  className="transition-colors hover:text-white hover:underline"
                  onClick={(e) => goSection(e, "our-story")}
                >
                  Témoignages
                </a>
              </li>
              <li>
                <a
                  href="/#communaute"
                  className="transition-colors hover:text-white hover:underline"
                  onClick={(e) => goSection(e, "communaute")}
                >
                  Communauté
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-glacial text-[12px] font-bold tracking-[0.12em] text-[#D8B9AE]">
              AIDE
            </h3>
            <ul className="mt-3.5 space-y-2.5 font-glacial text-[14px] font-normal leading-[1.45] text-[#EFE7E2]">
              <li>
                <a
                  href="/#faq"
                  className="transition-colors hover:text-white hover:underline"
                  onClick={(e) => goSection(e, "faq")}
                >
                  Questions fréquentes
                </a>
              </li>
              <li>
                <a
                  href="/#livraison"
                  className="transition-colors hover:text-white hover:underline"
                  onClick={(e) => goSection(e, "livraison")}
                >
                  Comment ça marche
                </a>
              </li>
              <li>
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-white hover:underline"
                >
                  Contact &amp; WhatsApp
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-glacial text-[12px] font-bold tracking-[0.12em] text-[#D8B9AE]">
              SUIVEZ-NOUS
            </h3>
            <ul className="mt-3.5 space-y-2.5 font-glacial text-[14px] font-normal leading-[1.45] text-[#EFE7E2]">
              <li>
                <a
                  href="https://www.instagram.com/invitationsmariagetn/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-white hover:underline"
                >
                  Instagram
                </a>
              </li>
              <li>
                <a
                  href="https://www.facebook.com/InvitationsMariage1"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-white hover:underline"
                >
                  Facebook
                </a>
              </li>
              <li>
                <a
                  href="https://www.tiktok.com/@invitationsmariagetn"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-white hover:underline"
                >
                  TikTok
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Legal bottom bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-2 text-center font-glacial text-[12.5px] font-normal leading-6 text-[#B5AAA0] lg:mt-8 lg:flex-row lg:text-left">
          <p>© 2026 Lovely Invitations. Tous droits réservés.</p>
          <p>
            <a href="/#faq" className="hover:text-white hover:underline" onClick={(e) => goSection(e, "faq")}>
              Confidentialité
            </a>{" "}
            ·{" "}
            <a href="/#faq" className="hover:text-white hover:underline" onClick={(e) => goSection(e, "faq")}>
              CGV
            </a>{" "}
            ·{" "}
            <a href="/#faq" className="hover:text-white hover:underline" onClick={(e) => goSection(e, "faq")}>
              Mentions légales
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}

export default DigitalHomeFooter;
