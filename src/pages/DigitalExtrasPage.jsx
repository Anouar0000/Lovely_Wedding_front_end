import React, { useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  FiArrowLeft,
  FiAward,
  FiCheck,
  FiChevronDown,
  FiClock,
  FiGift,
  FiGlobe,
  FiPlay,
  FiPlus,
  FiTrash2,
} from "react-icons/fi";
import SiteHeader from "../components/navigation/SiteHeader";
import DigitalHomeFooter from "../components/home/DigitalHomeFooter";
import { DIGITAL_PRODUCTS } from "./DigitalProductDetailPage";
import {
  DIGITAL_EXTRAS,
  DIGITAL_PACKS,
  normalizeAddonIds,
  resolveDigitalExtras,
  resolveDigitalPack,
  toggleAddonId,
} from "../data/digital/orderAddons";

const CURRENCIES = {
  DT: { code: "DT", rate: 1, format: (v) => `${Math.round(v)} DT` },
  EUR: { code: "EUR", rate: 0.3, format: (v) => `${Math.round(v * 0.3)} €` },
  USD: { code: "USD", rate: 0.32, format: (v) => `${Math.round(v * 0.32)} $` },
};

const GOLD_AMPERSAND_STYLE = {
  backgroundImage:
    "linear-gradient(135deg, #FFE7B8 0%, #D4B27D 35%, #9E7B47 70%, #F0D5A8 100%)",
  WebkitBackgroundClip: "text",
  WebkitTextFillColor: "transparent",
  backgroundClip: "text",
};

function ExtraIcon({ type }) {
  switch (type) {
    case "play":
      return <FiPlay className="ml-0.5 size-[15px] fill-[#A1092B] text-[#A1092B]" aria-hidden />;
    case "clock":
      return <FiClock className="size-[16px] text-[#8E0B29]" strokeWidth={1.7} aria-hidden />;
    case "globe":
      return <FiGlobe className="size-[16px] text-[#8E0B29]" strokeWidth={1.6} aria-hidden />;
    case "gift":
      return <FiGift className="size-[16px] text-[#8E0B29]" strokeWidth={1.6} aria-hidden />;
    default:
      return <FiAward className="size-[16px] text-[#8E0B29]" strokeWidth={1.6} aria-hidden />;
  }
}

/**
 * Cart Essentiel — Figma "cart essentiel" (1440px split #F7F2EC / #EDE3DC)
 * Personnalisation de l'invitation + options "Sublimer votre invitation" + Récapitulatif en direct
 */
function DigitalExtrasPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const product = DIGITAL_PRODUCTS[slug] || DIGITAL_PRODUCTS["sidi-bousaid"];

  const [packId, setPackId] = useState(() => resolveDigitalPack(location.state?.pack).id);
  const [showPackSwitcher, setShowPackSwitcher] = useState(false);

  const [extraIds, setExtraIds] = useState(() => {
    const fromState = normalizeAddonIds(
      location.state?.extraIds ?? location.state?.extraId,
      DIGITAL_EXTRAS
    );
    return fromState.length ? fromState : [DIGITAL_EXTRAS[0].id];
  });

  // Form fields (Figma Personnalisez votre invitation)
  const [brideName, setBrideName] = useState("");
  const [groomName, setGroomName] = useState("");
  const [brideLastName, setBrideLastName] = useState("");
  const [groomLastName, setGroomLastName] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [ceremonyType, setCeremonyType] = useState("");
  const [eventTime, setEventTime] = useState("");
  const [venueName, setVenueName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [extraCeremonies, setExtraCeremonies] = useState([]);

  // Currency & Promo code
  const [currencyCode, setCurrencyCode] = useState("DT");
  const [showCurrencyMenu, setShowCurrencyMenu] = useState(false);
  const [showPromoInput, setShowPromoInput] = useState(false);
  const [promoDraft, setPromoDraft] = useState("");
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoError, setPromoError] = useState("");

  const pack = resolveDigitalPack(packId);
  const selectedExtras = useMemo(() => resolveDigitalExtras(extraIds), [extraIds]);
  const currency = CURRENCIES[currencyCode] || CURRENCIES.DT;
  const formatPrice = (dt) => currency.format(dt);

  const subtotal = useMemo(
    () => pack.price + selectedExtras.reduce((sum, item) => sum + item.price, 0),
    [pack.price, selectedExtras]
  );
  const discountDt = appliedPromo ? Math.round(subtotal * appliedPromo.rate) : 0;
  const total = Math.max(0, subtotal - discountDt);
  const articlesCount = 1 + selectedExtras.length;

  const coupleLine = useMemo(() => {
    const couple =
      brideName.trim() || groomName.trim()
        ? `${brideName.trim() || "Mariée"} & ${groomName.trim() || "Mari"}`
        : "Dorra & Houssem";
    const datePart = eventDate.trim() || "Date à confirmer";
    return `${couple} · ${datePart}`;
  }, [brideName, groomName, eventDate]);

  const handleAddCeremony = () => {
    setExtraCeremonies((prev) => [
      ...prev,
      { id: Date.now() + prev.length, date: "", type: "", time: "", venue: "" },
    ]);
  };

  const handleUpdateCeremony = (id, field, value) => {
    setExtraCeremonies((prev) =>
      prev.map((c) => (c.id === id ? { ...c, [field]: value } : c))
    );
  };

  const handleRemoveCeremony = (id) => {
    setExtraCeremonies((prev) => prev.filter((c) => c.id !== id));
  };

  const handleApplyPromo = (e) => {
    e.preventDefault();
    const code = promoDraft.trim().toUpperCase();
    if (!code) return;
    if (code === "LOVELY10" || code === "BIENVENUE10") {
      setAppliedPromo({ code, rate: 0.1 });
      setPromoError("");
    } else {
      setAppliedPromo(null);
      setPromoError("Code promo invalide ou expiré.");
    }
  };

  const handleConfirm = () => {
    navigate(`/invitations-digital/${product.slug}/checkout`, {
      state: {
        pack: pack.id,
        extraIds,
        sectionIds: [],
        total,
        promoCode: appliedPromo?.code || null,
        personalization: {
          brideName: brideName.trim(),
          groomName: groomName.trim(),
          brideLastName: brideLastName.trim(),
          groomLastName: groomLastName.trim(),
          eventDate: eventDate.trim(),
          ceremonyType: ceremonyType.trim(),
          eventTime: eventTime.trim(),
          venueName: venueName.trim(),
          whatsapp: whatsapp.trim(),
          email: email.trim(),
          extraCeremonies,
        },
      },
    });
  };

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#F7F2EC] font-glacial text-[#3A2E2A]">
      <SiteHeader />

      {/* Main Two-Column Split Workspace (#F7F2EC left / #EDE3DC right on desktop) */}
      <main className="flex-1 bg-[#F7F2EC] lg:bg-[linear-gradient(to_right,#F7F2EC_0%,#F7F2EC_59.4%,#EDE3DC_59.4%,#EDE3DC_100%)]">
        <div className="mx-auto w-full lg:grid lg:grid-cols-[minmax(0,59.4%)_minmax(0,40.6%)] lg:px-12 xl:px-[160px]">
          {/* ── LEFT COLUMN (#F7F2EC) ── */}
          <div className="px-4 pb-12 pt-8 lg:pb-20 lg:pl-0 lg:pr-12 lg:pt-12 xl:pr-20">
            {/* Back Link */}
            <Link
              to={`/invitations-digital/${product.slug}`}
              className="inline-flex items-center gap-1.5 font-glacial text-[15px] font-normal leading-[18px] text-[#766B65] transition-colors hover:text-lw-primary"
            >
              <FiArrowLeft className="size-4" aria-hidden />
              <span>Retour à {product.name}</span>
            </Link>

            {/* Plan_No_Box_Editorial Strip */}
            <div className="mt-7 border-b border-[#E5DBD2] pb-6">
              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3.5">
                  <span
                    className="h-[64px] w-[3px] shrink-0 rounded-full bg-lw-primary"
                    aria-hidden
                  />
                  <img
                    src={product.cover}
                    alt={product.name}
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
                    {formatPrice(pack.price)}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowPackSwitcher((v) => !v)}
                    className="mt-0.5 font-glacial text-[12px] font-normal leading-[14px] text-[#766B65] underline underline-offset-2 transition-colors hover:text-lw-primary"
                  >
                    {showPackSwitcher ? "Fermer" : "Changer"}
                  </button>
                </div>
              </div>

              {/* Inline Pack Switcher when clicking "Changer" */}
              {showPackSwitcher ? (
                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {Object.values(DIGITAL_PACKS).map((p) => {
                    const active = p.id === pack.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setPackId(p.id);
                          setShowPackSwitcher(false);
                        }}
                        className={`rounded-[12px] border px-3 py-2.5 text-left transition-colors ${
                          active
                            ? "border-[#8E0B29] bg-[#FCF6F7]"
                            : "border-[#E4D8CC] bg-white hover:border-[#C4A69C]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-lora text-[15px] font-medium text-[#3A2E2A]">
                            {p.label}
                          </span>
                          <span className="font-glacial text-[13px] font-bold text-lw-primary">
                            {formatPrice(p.price)}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-1 font-glacial text-[11px] text-[#766B65]">
                          {p.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>

            {/* Section 1: Personnalisez votre invitation */}
            <section className="mt-9">
              <h1 className="font-lora text-[26px] font-normal leading-[34px] text-[#3A2E2A] sm:text-[32px] sm:leading-[41px]">
                Personnalisez votre invitation
              </h1>

              {/* White Elevated Form Card (Rectangle 185) */}
              <div className="mt-6 rounded-[20px] bg-white px-5 py-7 shadow-[0px_3px_20px_rgba(62,53,49,0.18)] sm:px-9 sm:py-9">
                {/* Row 1: Prénoms with Gold Italic & */}
                <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-3 sm:gap-5">
                  <div>
                    <label
                      htmlFor="lw-bride-first"
                      className="block font-glacial text-[10.5px] font-bold uppercase leading-[13px] tracking-[0.04em] text-[#9E8B84]"
                    >
                      PRÉNOM DE LA MARIÉE
                    </label>
                    <input
                      id="lw-bride-first"
                      type="text"
                      value={brideName}
                      onChange={(e) => setBrideName(e.target.value)}
                      placeholder="Dorra"
                      className="mt-1.5 w-full border-b-[1.5px] border-[#8E0B29] bg-transparent pb-1.5 font-lora text-[22px] font-normal leading-[30px] text-[#3A2E2A] placeholder:text-[#3A2E2A]/45 focus:outline-none sm:text-[26px] sm:leading-[33px]"
                    />
                  </div>

                  <span
                    aria-hidden
                    className="pb-1 text-center font-lora text-[28px] italic leading-[36px] select-none sm:text-[32px] sm:leading-[41px]"
                    style={GOLD_AMPERSAND_STYLE}
                  >
                    &amp;
                  </span>

                  <div>
                    <label
                      htmlFor="lw-groom-first"
                      className="block font-glacial text-[10.5px] font-bold uppercase leading-[13px] tracking-[0.04em] text-[#9E8B84]"
                    >
                      PRÉNOM DU MARI
                    </label>
                    <input
                      id="lw-groom-first"
                      type="text"
                      value={groomName}
                      onChange={(e) => setGroomName(e.target.value)}
                      placeholder="Houssem"
                      className="mt-1.5 w-full border-b border-[#DFD4C9] bg-transparent pb-1.5 font-lora text-[22px] font-normal leading-[30px] text-[#3A2E2A] placeholder:text-[#3A2E2A]/45 transition-colors focus:border-[#8E0B29] focus:outline-none sm:text-[26px] sm:leading-[33px]"
                    />
                  </div>
                </div>

                {/* Row 2: Noms de famille */}
                <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-7">
                  <div>
                    <label
                      htmlFor="lw-bride-last"
                      className="block font-glacial text-[10.5px] font-bold uppercase leading-[13px] tracking-[0.04em] text-[#9E8B84]"
                    >
                      NOM DE LA MARIÉE
                    </label>
                    <input
                      id="lw-bride-last"
                      type="text"
                      value={brideLastName}
                      onChange={(e) => setBrideLastName(e.target.value)}
                      placeholder="Belshiekh"
                      className="mt-2 w-full border-b border-[#DFD4C9] bg-transparent pb-2 font-glacial text-[16px] font-normal leading-[19px] text-[#3A2E2A] placeholder:text-[#3A2E2A]/45 transition-colors focus:border-[#8E0B29] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="lw-groom-last"
                      className="block font-glacial text-[10.5px] font-bold uppercase leading-[13px] tracking-[0.04em] text-[#9E8B84]"
                    >
                      NOM DU MARI
                    </label>
                    <input
                      id="lw-groom-last"
                      type="text"
                      value={groomLastName}
                      onChange={(e) => setGroomLastName(e.target.value)}
                      placeholder="Trabelsi"
                      className="mt-2 w-full border-b border-[#DFD4C9] bg-transparent pb-2 font-glacial text-[16px] font-normal leading-[19px] text-[#3A2E2A] placeholder:text-[#3A2E2A]/45 transition-colors focus:border-[#8E0B29] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Row 3: Date & Type de cérémonie */}
                <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-7">
                  <div>
                    <label
                      htmlFor="lw-event-date"
                      className="block font-glacial text-[10.5px] font-bold uppercase leading-[13px] tracking-[0.04em] text-[#9E8B84]"
                    >
                      DATE DU MARIAGE
                    </label>
                    <input
                      id="lw-event-date"
                      type="text"
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      placeholder="18 Juillet 2026"
                      className="mt-2 w-full border-b border-[#DFD4C9] bg-transparent pb-2 font-glacial text-[16px] font-normal leading-[19px] text-[#3A2E2A] placeholder:text-[#3A2E2A]/45 transition-colors focus:border-[#8E0B29] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="lw-ceremony-type"
                      className="block font-glacial text-[10.5px] font-bold uppercase leading-[13px] tracking-[0.04em] text-[#9E8B84]"
                    >
                      TYPE DE CÉRÉMONIE
                    </label>
                    <input
                      id="lw-ceremony-type"
                      type="text"
                      value={ceremonyType}
                      onChange={(e) => setCeremonyType(e.target.value)}
                      placeholder="Contrat de mariage"
                      className="mt-2 w-full border-b border-[#DFD4C9] bg-transparent pb-2 font-glacial text-[16px] font-normal leading-[19px] text-[#3A2E2A] placeholder:text-[#3A2E2A]/45 transition-colors focus:border-[#8E0B29] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Row 4: Heure & Lieu / Ville */}
                <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-7">
                  <div>
                    <label
                      htmlFor="lw-event-time"
                      className="block font-glacial text-[10.5px] font-bold uppercase leading-[13px] tracking-[0.04em] text-[#9E8B84]"
                    >
                      HEURE
                    </label>
                    <input
                      id="lw-event-time"
                      type="text"
                      value={eventTime}
                      onChange={(e) => setEventTime(e.target.value)}
                      placeholder="18H"
                      className="mt-2 w-full border-b border-[#DFD4C9] bg-transparent pb-2 font-glacial text-[16px] font-normal leading-[19px] text-[#3A2E2A] placeholder:text-[#3A2E2A]/45 transition-colors focus:border-[#8E0B29] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="lw-venue"
                      className="block font-glacial text-[10.5px] font-bold uppercase leading-[13px] tracking-[0.04em] text-[#9E8B84]"
                    >
                      LIEU / VILLE
                    </label>
                    <input
                      id="lw-venue"
                      type="text"
                      value={venueName}
                      onChange={(e) => setVenueName(e.target.value)}
                      placeholder="Club Nautique, Sidi Bou Saïd"
                      className="mt-2 w-full border-b border-[#DFD4C9] bg-transparent pb-2 font-glacial text-[16px] font-normal leading-[19px] text-[#3A2E2A] placeholder:text-[#3A2E2A]/45 transition-colors focus:border-[#8E0B29] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Row 5: WhatsApp & Email */}
                <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-7">
                  <div>
                    <label
                      htmlFor="lw-whatsapp"
                      className="block font-glacial text-[10.5px] font-bold uppercase leading-[13px] tracking-[0.04em] text-[#9E8B84]"
                    >
                      WHATSAPP (POUR VALIDER L&apos;APERÇU)
                    </label>
                    <input
                      id="lw-whatsapp"
                      type="tel"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder="+216 20 000 000"
                      className="mt-2 w-full border-b border-[#DFD4C9] bg-transparent pb-2 font-glacial text-[16px] font-normal leading-[19px] text-[#3A2E2A] placeholder:text-[#3A2E2A]/45 transition-colors focus:border-[#8E0B29] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="lw-email"
                      className="block font-glacial text-[10.5px] font-bold uppercase leading-[13px] tracking-[0.04em] text-[#9E8B84]"
                    >
                      ADRESSE EMAIL
                    </label>
                    <input
                      id="lw-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="dorra@email.com"
                      className="mt-2 w-full border-b border-[#DFD4C9] bg-transparent pb-2 font-glacial text-[16px] font-normal leading-[19px] text-[#3A2E2A] placeholder:text-[#3A2E2A]/45 transition-colors focus:border-[#8E0B29] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Extra Ceremonies */}
                {extraCeremonies.map((ceremony, idx) => (
                  <div
                    key={ceremony.id}
                    className="mt-7 rounded-[14px] border border-[#EAE0D5] bg-[#FAF7F4] p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-glacial text-[11px] font-bold uppercase tracking-[0.05em] text-[#8E0B29]">
                        Autre cérémonie #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveCeremony(ceremony.id)}
                        className="inline-flex items-center gap-1 font-glacial text-[12px] text-[#766B65] hover:text-lw-primary"
                      >
                        <FiTrash2 className="size-3.5" aria-hidden />
                        Retirer
                      </button>
                    </div>
                    <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <input
                        type="text"
                        value={ceremony.date}
                        onChange={(e) => handleUpdateCeremony(ceremony.id, "date", e.target.value)}
                        placeholder="Date (ex. 19 Juillet 2026)"
                        className="border-b border-[#DFD4C9] bg-transparent pb-1.5 font-glacial text-[15px] text-[#3A2E2A] placeholder:text-[#9E8B84] focus:border-[#8E0B29] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={ceremony.type}
                        onChange={(e) => handleUpdateCeremony(ceremony.id, "type", e.target.value)}
                        placeholder="Type (ex. Soirée / Outeya / Henné)"
                        className="border-b border-[#DFD4C9] bg-transparent pb-1.5 font-glacial text-[15px] text-[#3A2E2A] placeholder:text-[#9E8B84] focus:border-[#8E0B29] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={ceremony.time}
                        onChange={(e) => handleUpdateCeremony(ceremony.id, "time", e.target.value)}
                        placeholder="Heure (ex. 20H)"
                        className="border-b border-[#DFD4C9] bg-transparent pb-1.5 font-glacial text-[15px] text-[#3A2E2A] placeholder:text-[#9E8B84] focus:border-[#8E0B29] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={ceremony.venue}
                        onChange={(e) => handleUpdateCeremony(ceremony.id, "venue", e.target.value)}
                        placeholder="Lieu / Ville"
                        className="border-b border-[#DFD4C9] bg-transparent pb-1.5 font-glacial text-[15px] text-[#3A2E2A] placeholder:text-[#9E8B84] focus:border-[#8E0B29] focus:outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* + Ajouter une autre date / cérémonie */}
              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={handleAddCeremony}
                  className="inline-flex items-center gap-1 font-glacial text-[14px] font-bold leading-[17px] text-[#8E0B29] underline underline-offset-2 transition-opacity hover:opacity-80"
                >
                  <FiPlus className="size-3.5" aria-hidden />
                  <span>Ajouter une autre date / cérémonie</span>
                </button>
              </div>

              {/* Designer reassurance note */}
              <div className="mt-4 pl-1">
                <p className="font-glacial text-[12.5px] font-bold leading-[17px] text-[#8E0B29]">
                  ✦ Pas besoin de tout préparer maintenant : vous enverrez vos photos,
                </p>
                <p className="pl-3.5 font-glacial text-[12.5px] font-normal leading-[17px] text-[#6E625C]">
                  programme &amp; musique directement à votre designer juste après.
                </p>
              </div>
            </section>

            {/* Section Divider */}
            <div className="my-10 border-t border-[#E4D8CC]" aria-hidden />

            {/* Section 2: Sublimer votre invitation */}
            <section>
              <h2 className="font-lora text-[26px] font-normal leading-[34px] text-[#3A2E2A] sm:text-[32px] sm:leading-[41px]">
                Sublimer votre invitation
              </h2>

              {/* White Elevated Options Card (Rectangle 186) */}
              <div className="mt-6 rounded-[20px] bg-white p-5 shadow-[0px_3px_20px_rgba(62,53,49,0.18)] sm:p-7">
                <div className="flex flex-col gap-3.5">
                  {DIGITAL_EXTRAS.map((item) => {
                    const active = extraIds.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setExtraIds((ids) => toggleAddonId(ids, item.id))}
                        className={`flex w-full items-center justify-between gap-3 rounded-[14px] px-4 py-3.5 text-left transition-all duration-200 ${
                          active
                            ? "border-[1.3px] border-[#8E0B29] bg-[#FCF6F7]"
                            : "border border-[#E8DDD3] bg-white hover:border-[#C4A69C]"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-3.5">
                          <span className="flex size-[38px] shrink-0 items-center justify-center rounded-full bg-[#F7F2EC]">
                            <ExtraIcon type={item.icon} />
                          </span>
                          <span className="min-w-0">
                            <span className="block font-glacial text-[14.5px] font-bold leading-[18px] text-[#3A2E2A]">
                              {item.label}
                            </span>
                            <span className="mt-0.5 block font-glacial text-[12.5px] font-normal leading-[16px] text-[#6E625C]">
                              + {formatPrice(item.price)} · {item.desc}
                            </span>
                          </span>
                        </span>

                        <span
                          aria-hidden
                          className={`flex size-6 shrink-0 items-center justify-center rounded-full transition-colors ${
                            active
                              ? "bg-[#A1092B] text-white"
                              : "border border-[#332B29] bg-transparent"
                          }`}
                        >
                          {active ? <FiCheck className="size-3.5" strokeWidth={2.5} /> : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>

          {/* ── RIGHT COLUMN (#EDE3DC Récapitulatif) ── */}
          <aside className="bg-[#EDE3DC] px-4 py-10 lg:bg-transparent lg:py-16 lg:pl-10 lg:pr-0 xl:pl-14">
            <div className="lg:sticky lg:top-10">
              {/* Header + Currency Dropdown */}
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-lora text-[26px] font-normal leading-[33px] text-[#3A2E2A]">
                  Récapitulatif
                </h2>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowCurrencyMenu((v) => !v)}
                    className="inline-flex items-center gap-1 font-glacial text-[13.5px] font-bold leading-[16px] text-[#3A2E2A] hover:text-lw-primary"
                    aria-expanded={showCurrencyMenu}
                  >
                    <span>{currency.code}</span>
                    <FiChevronDown className="size-3.5" aria-hidden />
                  </button>

                  {showCurrencyMenu ? (
                    <div className="absolute right-0 top-full z-30 mt-1.5 w-24 overflow-hidden rounded-[10px] border border-[#E4D8CC] bg-white shadow-md">
                      {Object.keys(CURRENCIES).map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => {
                            setCurrencyCode(code);
                            setShowCurrencyMenu(false);
                          }}
                          className={`block w-full px-3 py-2 text-left font-glacial text-[13px] transition-colors ${
                            code === currencyCode
                              ? "bg-[#FCF6F7] font-bold text-lw-primary"
                              : "text-[#3A2E2A] hover:bg-[#F7F2EC]"
                          }`}
                        >
                          {code}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>

              <p className="mt-2 font-glacial text-[13px] font-normal leading-[16px] text-[#766B65]">
                {articlesCount} {articlesCount > 1 ? "articles" : "article"}
              </p>

              <div className="my-5 border-t border-[#E4D8CC]" aria-hidden />

              {/* Line Items */}
              <div className="space-y-5">
                {/* Base Model + Pack */}
                <div>
                  <div className="flex items-baseline justify-between gap-4">
                    <p className="font-glacial text-[15px] font-bold leading-[18px] text-[#3A2E2A]">
                      Modèle {product.name} — {pack.label}
                    </p>
                    <p className="shrink-0 font-glacial text-[15px] font-bold leading-[18px] text-[#3A2E2A]">
                      {formatPrice(pack.price)}
                    </p>
                  </div>
                  <p className="mt-1 font-glacial text-[12.5px] font-normal leading-[16px] text-[#766B65]">
                    {coupleLine}
                  </p>
                  <p className="mt-0.5 font-glacial text-[12.5px] font-normal leading-[16px] text-[#766B65]">
                    Paiement unique
                  </p>
                </div>

                {/* Selected Extras */}
                {selectedExtras.map((extra) => (
                  <div key={extra.id}>
                    <div className="flex items-baseline justify-between gap-4">
                      <p className="font-glacial text-[14.5px] font-bold leading-[18px] text-[#3A2E2A]">
                        {extra.label}
                      </p>
                      <p className="shrink-0 font-glacial text-[14.5px] font-bold leading-[18px] text-[#3A2E2A]">
                        {formatPrice(extra.price)}
                      </p>
                    </div>
                    <p className="mt-0.5 font-glacial text-[12.5px] font-normal leading-[16px] text-[#766B65]">
                      Option supplémentaire
                    </p>
                  </div>
                ))}
              </div>

              <div className="my-5 border-t border-[#E4D8CC]" aria-hidden />

              {/* Promo Code */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowPromoInput((v) => !v)}
                  className="font-glacial text-[13.5px] font-bold leading-[16px] text-[#8E0B29] underline underline-offset-2 transition-opacity hover:opacity-80"
                >
                  Ajouter un code promo
                </button>

                {showPromoInput ? (
                  <form onSubmit={handleApplyPromo} className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={promoDraft}
                      onChange={(e) => setPromoDraft(e.target.value)}
                      placeholder="Ex. LOVELY10"
                      className="min-w-0 flex-1 rounded-full border border-[#D8C9BC] bg-white px-4 py-2 font-glacial text-[13px] text-[#3A2E2A] focus:border-[#8E0B29] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="shrink-0 rounded-full bg-[#3A2E2A] px-4 py-2 font-glacial text-[12.5px] font-bold text-white transition-colors hover:bg-lw-primary"
                    >
                      Appliquer
                    </button>
                  </form>
                ) : null}

                {appliedPromo ? (
                  <p className="mt-2 font-glacial text-[12px] font-bold text-[#8E0B29]">
                    Code {appliedPromo.code} appliqué (-{formatPrice(discountDt)})
                  </p>
                ) : null}
                {promoError ? (
                  <p className="mt-1.5 font-glacial text-[12px] text-[#8E0B29]">{promoError}</p>
                ) : null}
              </div>

              {/* Subtotal */}
              <div className="mt-6">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="font-glacial text-[15px] font-bold leading-[18px] text-[#3A2E2A]">
                    Sous-total
                  </span>
                  <span className="font-glacial text-[15px] font-bold leading-[18px] text-[#3A2E2A]">
                    {formatPrice(subtotal)}
                  </span>
                </div>
                <p className="mt-1 text-right font-glacial text-[11.5px] font-normal leading-[14px] text-[#8A7E78]">
                  Aucun abonnement · Sans frais cachés
                </p>
              </div>

              <div className="my-5 border-t border-[#E4D8CC]" aria-hidden />

              {/* WhatsApp Designer Process Note */}
              <p className="font-glacial text-[13px] font-normal leading-[19px] text-[#766B65]">
                Vos photos, programme et musique seront transmis directement à votre designer sur
                WhatsApp après validation. Modifications illimitées pendant 30 jours.
              </p>

              <div className="my-6 border-t border-[#E4D8CC]" aria-hidden />

              {/* Total */}
              <div className="flex items-baseline justify-between gap-4">
                <span className="font-lora text-[20px] font-normal leading-[26px] text-[#3A2E2A] xl:text-[22px] xl:leading-[28px]">
                  Total à régler aujourd&apos;hui
                </span>
                <span className="shrink-0 font-lora text-[26px] font-bold leading-[34px] text-[#8E0B29] xl:text-[28px] xl:leading-[36px]">
                  {formatPrice(total)}
                </span>
              </div>

              <div className="mt-1.5 space-y-0.5 text-right">
                <p className="font-glacial text-[12px] font-normal leading-[15px] text-[#8A7E78]">
                  Aperçu validé avant l&apos;envoi final
                </p>
                <p className="font-glacial text-[11.5px] font-normal leading-[14px] text-[#8A7E78]">
                  Paiement unique sécurisé
                </p>
              </div>

              {/* Primary CTA */}
              <button
                type="button"
                onClick={handleConfirm}
                className="mt-7 flex h-[56px] w-full items-center justify-center rounded-full bg-[#A1092B] px-6 font-glacial text-[16px] font-bold leading-[19px] text-white shadow-[0px_8px_20px_rgba(168,125,115,0.28)] transition-[background-color,box-shadow] duration-200 hover:bg-lw-primaryHover hover:shadow-[0_10px_24px_rgba(161,9,43,0.3)]"
              >
                Confirmer mon invitation
              </button>
            </div>
          </aside>
        </div>
      </main>

      <DigitalHomeFooter />
    </div>
  );
}

export default DigitalExtrasPage;
