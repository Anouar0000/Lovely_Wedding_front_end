import React, { useState } from "react";
import { WHATSAPP_URL } from "../../config/siteContact";

const FAQ_ITEMS = [
  {
    q: "Quel est le délai pour recevoir mon invitation ?",
    a: "Votre invitation digitale est prête sous 24h à 48h après réception de vos informations. Pour les créations Sur Mesure ou imprimées, comptez 3 à 5 jours ouvrés.",
  },
  {
    q: "Puis-je modifier mon invitation après sa création ?",
    a: "Oui ! Vous bénéficiez de 30 jours de modifications illimitées après l'envoi, et vous pouvez aussi ajuster vos informations mariés & lien directement depuis votre Espace Client.",
  },
  {
    q: "Mes invités ont-ils besoin d'une application pour l'ouvrir ?",
    a: "Aucune application n'est nécessaire : votre invitation s'ouvre instantanément dans n'importe quel navigateur mobile ou ordinateur sur WhatsApp, Instagram, Messenger ou SMS.",
  },
  {
    q: "Proposez-vous des invitations bilingues (français / arabe) ?",
    a: "Oui, la formule Signature inclut 2 langues (FR / AR ou FR / EN) et la formule Sur Mesure prend en charge jusqu'à 3 langues avec calligraphie soignée.",
  },
  {
    q: "Comment fonctionne le suivi des confirmations (RSVP) ?",
    a: "Chaque réponse et mot doux saisi sur votre invitation est publié en direct dans votre Espace Client, avec compteur d'invités, check-list d'envoi et export CSV.",
  },
];

/** FAQ — Mobile accordéon · Desktop Figma 2148:1295 */
function FaqSection() {
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <section id="faq" className="scroll-mt-24 bg-white px-4 py-12 lg:px-12 lg:py-24 xl:px-[160px]">
      <div className="mx-auto w-full max-w-[428px] lg:grid lg:max-w-none lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:items-start lg:gap-12 min-[1440px]:grid-cols-[minmax(0,440px)_minmax(0,1fr)] min-[1440px]:gap-16">
        {/* Left Title Block (Figma 2247:1773..1774 left-aligned on mobile & desktop) */}
        <div className="text-left">
          <h2 className="font-lora text-[26px] font-medium leading-9 tracking-[-0.01em] text-[#332B29] lg:text-[42px] lg:leading-[52px]">
            Questions fréquentes
          </h2>
          <p className="mt-2 max-w-[308px] font-glacial text-[16px] font-normal leading-6 text-[#4B4242] lg:mt-2.5 lg:max-w-md lg:text-[18px] lg:leading-[28px]">
            Tout ce que vous devez savoir avant de créer votre invitation.
          </p>
        </div>

        {/* Right Minimalist Accordion List (Figma FAQ_Minimal_List 2148:1300) */}
        <div className="mt-8 border-t border-[#E6DCD2] lg:mt-0">
          {FAQ_ITEMS.map((item, i) => {
            const isOpen = openIdx === i;
            return (
              <div key={item.q} className="border-b border-[#E6DCD2]">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIdx(isOpen ? -1 : i)}
                  className="flex w-full items-center justify-between gap-4 py-5 text-left focus-visible:outline-none"
                >
                  <span className="font-lora text-[17px] font-normal leading-snug text-[#3E3531] lg:text-[19px]">
                    {item.q}
                  </span>
                  <span
                    aria-hidden
                    className="flex h-6 w-6 shrink-0 items-center justify-center font-glacial text-[22px] font-normal leading-none text-lw-primary transition-transform duration-200"
                  >
                    {isOpen ? "−" : "+"}
                  </span>
                </button>

                <div
                  className="grid transition-[grid-template-rows,opacity] duration-300 ease-out"
                  style={{
                    gridTemplateRows: isOpen ? "1fr" : "0fr",
                    opacity: isOpen ? 1 : 0,
                  }}
                >
                  <div className="overflow-hidden">
                    <p className="pb-5 pr-8 font-glacial text-[15px] font-normal leading-[22px] text-[#766B65] lg:text-[15.5px]">
                      {item.a}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}

          <p className="mt-6 text-left font-glacial text-[14.5px] text-[#766B65]">
            Une autre question ?{" "}
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-lw-primary underline underline-offset-4 hover:text-lw-primaryHover"
            >
              Écrivez-nous sur WhatsApp →
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}

export default FaqSection;
