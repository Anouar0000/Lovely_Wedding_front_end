import React, { useEffect, useMemo, useRef, useState } from "react";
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
import { prefersReducedMotion } from "../components/navigation/navHooks";
import { PreviewOverlay } from "../components/digital/InvitePreview";
import {
  FieldError,
  borderClass,
  ghostButtonClass,
  labelClass,
  underlineInputClass,
} from "../components/digital/orderDesign";
import { DIGITAL_PRODUCTS } from "./DigitalProductDetailPage";
import { isEssentielV2Enabled } from "../config/featureFlags";
import {
  DIGITAL_EXTRAS,
  DIGITAL_PACKS,
  getOrderFormExtras,
  normalizeAddonIds,
  resolveDigitalPack,
  toggleAddonId,
} from "../data/digital/orderAddons";
import { getOrderFormSchema } from "../data/digital/orderFormSchema";
import { useDigitalPricing } from "../hooks/useDigitalPricing";
import { useT } from "../i18n/useT";
import { track } from "../lib/analytics";
import { compressImageToDataUrl } from "../services/inviteMediaUpload";
import { CHECKOUT_PATH, readCheckout, saveCheckout } from "../utils/checkout";
import {
  EMPTY_FORM,
  MAX_CEREMONIES,
  coreFields,
  readExtrasDraft,
  saveExtrasDraft,
  templateFields,
  toOrder,
  toTemplateValues,
  validateExtrasForm,
} from "../utils/extrasForm";
import { todayIso } from "../utils/orderForm";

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

// Same limits as cleanDetails in functions/validateOrder.js
const DETAIL_MAX = {
  brideLastName: 40,
  groomLastName: 40,
  ceremonyType: 60,
  eventTime: 20,
  venueName: 80,
  whatsapp: 30,
  email: 200,
};

const nameInputClass =
  "mt-1.5 w-full bg-transparent pb-1.5 font-lora text-[22px] font-normal leading-[30px] text-[#3A2E2A] placeholder:text-[#3A2E2A]/45 transition-colors focus:border-[#8E0B29] focus:outline-none sm:text-[26px] sm:leading-[33px]";
const ceremonyInputClass =
  "min-w-0 border-b border-[#DFD4C9] bg-transparent pb-1.5 font-glacial text-[16px] text-[#3A2E2A] placeholder:text-[#9E8B84] focus:border-[#8E0B29] focus:outline-none";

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

/** Photo picker in the page's style. */
function PhotoField({ id, value, onChange }) {
  const t = useT();
  const [failed, setFailed] = useState(false);
  const pick = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      onChange(await compressImageToDataUrl(file, { maxEdge: 1000 }));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  };
  return (
    <div className="mt-3 flex flex-wrap items-center gap-3">
      {value ? (
        <img src={value} alt="" className="size-16 rounded-[8px] border border-[#E4D8CC] object-cover" />
      ) : null}
      <span className={`${ghostButtonClass} relative overflow-hidden focus-within:ring-2 focus-within:ring-[#8E0B29] focus-within:ring-offset-2`}>
        {t(value ? "order.image.replace" : "order.image.choose")}
        <input
          id={id}
          type="file"
          accept="image/*"
          onChange={pick}
          className="absolute inset-0 w-full cursor-pointer opacity-0"
        />
      </span>
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          className="min-h-[40px] px-1 font-glacial text-[13px] text-[#766B65] underline underline-offset-2 hover:text-lw-primary"
        >
          {t("order.image.remove")}
        </button>
      ) : null}
      {failed ? (
        <p role="alert" className="w-full font-glacial text-[12.5px] text-[#8E0B29]">
          {t("error.image_invalid")}
        </p>
      ) : null}
    </div>
  );
}

const INPUT_TYPES = { date: "date", time: "time", url: "url" };
const WIDE_TYPES = ["textarea", "url", "address", "image"];

/** A field the design doesn't have (photo, address, quote…), drawn in the same style. */
function TemplateField({ field, value, error, onChange }) {
  const t = useT();
  const id = `order-x-${field.key}`;
  const errorId = `${id}-error`;
  const label = (
    <label htmlFor={id} className={labelClass}>
      {t(field.labelKey)}
      {field.required ? null : <span className="font-normal normal-case"> · facultatif</span>}
    </label>
  );
  const shared = {
    id,
    value,
    maxLength: field.maxLength,
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? errorId : undefined,
    onChange: (e) => onChange(e.target.value),
    className: `${underlineInputClass} ${borderClass(error)}`,
  };
  let control;
  if (field.type === "image") control = <PhotoField id={id} value={value} onChange={onChange} />;
  else if (field.type === "textarea") control = <textarea rows={2} {...shared} className={`${shared.className} resize-none`} />;
  else {
    control = (
      <input
        type={INPUT_TYPES[field.type] || "text"}
        placeholder={field.type === "url" ? "https://" : undefined}
        inputMode={field.type === "url" ? "url" : undefined}
        autoCapitalize={field.type === "url" ? "none" : undefined}
        autoComplete="off"
        {...shared}
      />
    );
  }
  return (
    <div className={`min-w-0 ${WIDE_TYPES.includes(field.type) ? "sm:col-span-2" : ""}`}>
      {label}
      {control}
      {field.type === "textarea" ? (
        <p className="mt-1 text-right font-glacial text-[11.5px] text-[#9E8B84]">
          {value.trim().length}/{field.maxLength}
        </p>
      ) : null}
      <FieldError id={errorId}>{error ? t(error.key, error.values) : null}</FieldError>
    </div>
  );
}

/** Saves the draft shortly after a change, and when leaving the page. */
function useDraft(enabled, slug, draft) {
  const latest = useRef(draft);
  latest.current = draft;
  useEffect(() => {
    if (!enabled) return undefined;
    const timer = setTimeout(() => saveExtrasDraft(slug, latest.current), 300);
    return () => clearTimeout(timer);
  }, [enabled, slug, draft]);
  useEffect(() => {
    if (!enabled) return undefined;
    const flush = () => saveExtrasDraft(slug, latest.current);
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [enabled, slug]);
}

/**
 * Cart Essentiel — Figma "cart essentiel" (1440px split #F7F2EC / #EDE3DC)
 * Personnalisation de l'invitation + options "Sublimer votre invitation" + Récapitulatif en direct
 * With essentiel_v2_flow: step 2 of the order (fields checked, saved on the device), then payment.
 */
function DigitalExtrasPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const t = useT();
  const v2 = isEssentielV2Enabled();
  const product = DIGITAL_PRODUCTS[slug] || DIGITAL_PRODUCTS["sidi-bousaid"];
  const schema = getOrderFormSchema(product.slug);
  const formRef = useRef(null);

  const [draft] = useState(() => (v2 ? readExtrasDraft(product.slug) : null));

  const [packId, setPackId] = useState(
    () => resolveDigitalPack(location.state?.pack ?? draft?.packId).id
  );
  const [showPackSwitcher, setShowPackSwitcher] = useState(false);

  const [extraIds, setExtraIds] = useState(() => {
    const fromState = normalizeAddonIds(
      location.state?.extraIds ?? location.state?.extraId,
      DIGITAL_EXTRAS
    );
    if (fromState.length) return fromState;
    if (draft?.extraIds) return normalizeAddonIds(draft.extraIds, DIGITAL_EXTRAS);
    return [DIGITAL_EXTRAS[0].id];
  });

  // Form fields (Figma Personnalisez votre invitation)
  const [form, setForm] = useState(() => draft?.form || EMPTY_FORM);
  const setField = (name, value) => setForm((prev) => ({ ...prev, [name]: value }));
  const setTemplateField = (key, value) =>
    setForm((prev) => ({ ...prev, extra: { ...prev.extra, [key]: value } }));
  const { brideName, groomName, eventDate, extraCeremonies } = form;

  const [errors, setErrors] = useState({});
  const [submitFailed, setSubmitFailed] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  // Currency & Promo code
  const [currencyCode, setCurrencyCode] = useState("DT");
  const [showCurrencyMenu, setShowCurrencyMenu] = useState(false);
  const [showPromoInput, setShowPromoInput] = useState(false);
  const [promoDraft, setPromoDraft] = useState("");
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoError, setPromoError] = useState("");

  const pricing = useDigitalPricing();
  const priceOfPack = (p) => (v2 && pricing ? pricing.packs[p.id]?.price ?? p.price : p.price);
  const priceOfExtra = (e) => (v2 && pricing ? pricing.extras[e.id]?.price ?? e.price : e.price);

  const pack = resolveDigitalPack(packId);
  const selfServe = pack.flowType === "self_serve";
  const offeredExtras = v2 ? getOrderFormExtras(pack) : DIGITAL_EXTRAS;
  const selectedExtras = useMemo(
    () => offeredExtras.filter((e) => extraIds.includes(e.id)),
    [offeredExtras, extraIds]
  );
  const visibleExtraIds = selectedExtras.map((e) => e.id);
  const currency = CURRENCIES[currencyCode] || CURRENCIES.DT;
  const formatPrice = (dt) => currency.format(dt);

  const subtotal =
    priceOfPack(pack) + selectedExtras.reduce((sum, item) => sum + priceOfExtra(item), 0);
  const discountDt = !v2 && appliedPromo ? Math.round(subtotal * appliedPromo.rate) : 0;
  const total = Math.max(0, subtotal - discountDt);
  const articlesCount = 1 + selectedExtras.length;

  useDraft(v2, product.slug, { form, packId, extraIds });

  const viewTracked = useRef(false);
  useEffect(() => {
    if (!v2 || viewTracked.current) return;
    viewTracked.current = true;
    track("order_form_viewed", { template_id: product.slug, plan: packId });
    if (draft) track("order_draft_restored", { template_id: product.slug });
  }, [v2, product.slug, packId, draft]);

  const core = coreFields(schema);
  const extraFields = v2 && selfServe ? templateFields(schema) : [];
  const previewValues = useMemo(
    () => toTemplateValues(schema, form, true),
    [schema, form]
  );

  const coupleLine = useMemo(() => {
    const couple =
      brideName.trim() || groomName.trim()
        ? `${brideName.trim() || "Mariée"} & ${groomName.trim() || "Mari"}`
        : "Dorra & Houssem";
    const date = eventDate.trim();
    let datePart = date || "Date à confirmer";
    if (v2 && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      datePart = new Date(`${date}T12:00:00`).toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    }
    return `${couple} · ${datePart}`;
  }, [brideName, groomName, eventDate, v2]);

  // Errors already shown go away as soon as they are fixed
  useEffect(() => {
    if (!Object.keys(errors).length) return;
    const next = validateExtrasForm(schema, form, selfServe);
    setErrors((prev) => {
      const kept = {};
      Object.keys(prev).forEach((k) => {
        if (next[k]) kept[k] = next[k];
      });
      return kept;
    });
    // Only when the form changes; `errors` itself would loop
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, selfServe]);

  // Essentiel: the template's box sizes. Other plans: a designer lays it out, only the names are fixed
  const maxLengthOf = (name) =>
    (selfServe || ["brideName", "groomName"].includes(name) ? core[name]?.maxLength : null) ||
    DETAIL_MAX[name];

  const errorText = (name) => (errors[name] ? t(errors[name].key, errors[name].values) : null);
  const fieldProps = (name) => ({
    id: `order-${name}`,
    value: form[name],
    onChange: (e) => setField(name, e.target.value),
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `order-${name}-error` : undefined,
    maxLength: v2 ? maxLengthOf(name) : undefined,
  });

  const handleAddCeremony = () => {
    setForm((prev) =>
      prev.extraCeremonies.length >= MAX_CEREMONIES
        ? prev
        : {
            ...prev,
            extraCeremonies: [
              ...prev.extraCeremonies,
              { id: Date.now() + prev.extraCeremonies.length, date: "", type: "", time: "", venue: "" },
            ],
          }
    );
  };

  const handleUpdateCeremony = (id, field, value) => {
    setForm((prev) => ({
      ...prev,
      extraCeremonies: prev.extraCeremonies.map((c) => (c.id === id ? { ...c, [field]: value } : c)),
    }));
  };

  const handleRemoveCeremony = (id) => {
    setForm((prev) => ({
      ...prev,
      extraCeremonies: prev.extraCeremonies.filter((c) => c.id !== id),
    }));
  };

  const toggleExtra = (id) => {
    const next = toggleAddonId(extraIds, id);
    setExtraIds(next);
    if (v2) {
      track("extra_toggled", { extra_id: id, action: next.includes(id) ? "add" : "remove" });
    }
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

  const confirmV2 = () => {
    const nextErrors = validateExtrasForm(schema, form, selfServe);
    const invalid = Object.keys(nextErrors);
    setErrors(nextErrors);
    setSubmitFailed(invalid.length > 0);
    if (invalid.length) {
      track("order_form_error", { field_keys: invalid });
      // First in page order
      const first = [...formRef.current.querySelectorAll("input, textarea")].find((el) =>
        invalid.some((name) => el.id === `order-${name.replace(/^x:/, "x-")}`)
      );
      first?.focus({ preventScroll: true });
      first?.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "center",
      });
      return;
    }

    const { invitationData, details } = toOrder(schema, form, selfServe);
    track("order_form_submitted", {
      template_id: product.slug,
      plan: pack.id,
      extras_count: visibleExtraIds.length,
      total,
    });
    saveExtrasDraft(product.slug, { form, packId, extraIds });
    // Contact details typed here prefill the payment step; what's already there stays
    const saved = readCheckout();
    const previous = saved?.slug === product.slug ? saved.contact : null;
    saveCheckout({
      slug: product.slug,
      planId: pack.id,
      extraIds: visibleExtraIds,
      contact: {
        fullName: previous?.fullName || "",
        email: previous?.email || form.email.trim(),
        phone: previous?.phone || form.whatsapp.trim(),
      },
    });
    navigate(CHECKOUT_PATH, { state: { invitationData, details } });
  };

  const handleConfirm = () => {
    if (v2) {
      confirmV2();
      return;
    }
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
          brideLastName: form.brideLastName.trim(),
          groomLastName: form.groomLastName.trim(),
          eventDate: eventDate.trim(),
          ceremonyType: form.ceremonyType.trim(),
          eventTime: form.eventTime.trim(),
          venueName: form.venueName.trim(),
          whatsapp: form.whatsapp.trim(),
          email: form.email.trim(),
          extraCeremonies,
        },
      },
    });
  };

  const textField = (name, label, { type = "text", placeholder } = {}) => (
    <div className="min-w-0">
      <label htmlFor={`order-${name}`} className={labelClass}>
        {label}
      </label>
      <input
        type={type}
        placeholder={placeholder}
        min={v2 && name === "eventDate" ? todayIso() : undefined}
        {...fieldProps(name)}
        className={`${underlineInputClass} ${borderClass(errors[name])}`}
      />
      <FieldError id={`order-${name}-error`}>{errorText(name)}</FieldError>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#F7F2EC] font-glacial text-[#3A2E2A]">
      <SiteHeader />

      {/* Main Two-Column Split Workspace (#F7F2EC left / #EDE3DC right on desktop) */}
      <main className="flex-1 bg-[#F7F2EC] lg:bg-[linear-gradient(to_right,#F7F2EC_0%,#F7F2EC_59.4%,#EDE3DC_59.4%,#EDE3DC_100%)]">
        <div className="mx-auto w-full lg:grid lg:grid-cols-[minmax(0,59.4%)_minmax(0,40.6%)] lg:px-12 xl:px-[160px]">
          {/* ── LEFT COLUMN (#F7F2EC) ── */}
          <div ref={formRef} className="px-4 pb-12 pt-8 lg:pb-20 lg:pl-0 lg:pr-12 lg:pt-12 xl:pr-20">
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
                    {formatPrice(priceOfPack(pack))}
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
                            {formatPrice(priceOfPack(p))}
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
              <div className="flex flex-wrap items-end justify-between gap-3">
                <h1 className="font-lora text-[26px] font-normal leading-[34px] text-[#3A2E2A] sm:text-[32px] sm:leading-[41px]">
                  Personnalisez votre invitation
                </h1>
                {v2 && selfServe ? (
                  <button
                    type="button"
                    onClick={() => setPreviewOpen(true)}
                    className={ghostButtonClass}
                  >
                    {t("preview.own.cta.open")}
                  </button>
                ) : null}
              </div>

              {submitFailed && Object.keys(errors).length ? (
                <p
                  role="alert"
                  className="mt-5 rounded-[12px] border border-[#8E0B29] bg-[#FCF6F7] px-4 py-3 font-glacial text-[14px] text-[#8E0B29]"
                >
                  {t("error.form_invalid")}
                </p>
              ) : null}

              {/* White Elevated Form Card (Rectangle 185) */}
              <div className="mt-6 rounded-[20px] bg-white px-5 py-7 shadow-[0px_3px_20px_rgba(62,53,49,0.18)] sm:px-9 sm:py-9">
                {/* Row 1: Prénoms with Gold Italic & */}
                <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-3 sm:gap-5">
                  <div className="min-w-0">
                    <label htmlFor="order-brideName" className={labelClass}>
                      PRÉNOM DE LA MARIÉE
                    </label>
                    <input
                      type="text"
                      placeholder="Dorra"
                      {...fieldProps("brideName")}
                      className={`${nameInputClass} border-b-[1.5px] border-[#8E0B29]`}
                    />
                  </div>

                  <span
                    aria-hidden
                    className="pb-1 text-center font-lora text-[28px] italic leading-[36px] select-none sm:text-[32px] sm:leading-[41px]"
                    style={GOLD_AMPERSAND_STYLE}
                  >
                    &amp;
                  </span>

                  <div className="min-w-0">
                    <label htmlFor="order-groomName" className={labelClass}>
                      PRÉNOM DU MARI
                    </label>
                    <input
                      type="text"
                      placeholder="Houssem"
                      {...fieldProps("groomName")}
                      className={`${nameInputClass} border-b ${
                        errors.groomName ? "border-[#8E0B29]" : "border-[#DFD4C9]"
                      }`}
                    />
                  </div>
                </div>
                {errors.brideName || errors.groomName ? (
                  <div className="grid grid-cols-2 gap-3 sm:gap-5">
                    <FieldError id="order-brideName-error">{errorText("brideName")}</FieldError>
                    <FieldError id="order-groomName-error">{errorText("groomName")}</FieldError>
                  </div>
                ) : null}

                {/* Row 2: Noms de famille */}
                <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-7">
                  {textField("brideLastName", "NOM DE LA MARIÉE", { placeholder: "Belshiekh" })}
                  {textField("groomLastName", "NOM DU MARI", { placeholder: "Trabelsi" })}
                </div>

                {/* Row 3: Date & Type de cérémonie */}
                <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-7">
                  {textField("eventDate", "DATE DU MARIAGE", {
                    type: v2 ? "date" : "text",
                    placeholder: "18 Juillet 2026",
                  })}
                  {textField("ceremonyType", "TYPE DE CÉRÉMONIE", {
                    placeholder: "Contrat de mariage",
                  })}
                </div>

                {/* Row 4: Heure & Lieu / Ville */}
                <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-7">
                  {textField("eventTime", "HEURE", { type: v2 ? "time" : "text", placeholder: "18H" })}
                  {textField("venueName", "LIEU / VILLE", {
                    placeholder: "Club Nautique, Sidi Bou Saïd",
                  })}
                </div>

                {/* Row 5: WhatsApp & Email */}
                <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-7">
                  {textField(
                    "whatsapp",
                    v2 && selfServe ? "WHATSAPP" : "WHATSAPP (POUR VALIDER L'APERÇU)",
                    { type: "tel", placeholder: "+216 20 000 000" }
                  )}
                  {textField("email", "ADRESSE EMAIL", {
                    type: "email",
                    placeholder: "dorra@email.com",
                  })}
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
                        type={v2 ? "date" : "text"}
                        aria-label={`Date, autre cérémonie ${idx + 1}`}
                        value={ceremony.date}
                        onChange={(e) => handleUpdateCeremony(ceremony.id, "date", e.target.value)}
                        placeholder="Date (ex. 19 Juillet 2026)"
                        className={ceremonyInputClass}
                      />
                      <input
                        type="text"
                        aria-label={`Type, autre cérémonie ${idx + 1}`}
                        maxLength={60}
                        value={ceremony.type}
                        onChange={(e) => handleUpdateCeremony(ceremony.id, "type", e.target.value)}
                        placeholder="Type (ex. Soirée / Outeya / Henné)"
                        className={ceremonyInputClass}
                      />
                      <input
                        type={v2 ? "time" : "text"}
                        aria-label={`Heure, autre cérémonie ${idx + 1}`}
                        value={ceremony.time}
                        onChange={(e) => handleUpdateCeremony(ceremony.id, "time", e.target.value)}
                        placeholder="Heure (ex. 20H)"
                        className={ceremonyInputClass}
                      />
                      <input
                        type="text"
                        aria-label={`Lieu, autre cérémonie ${idx + 1}`}
                        maxLength={80}
                        value={ceremony.venue}
                        onChange={(e) => handleUpdateCeremony(ceremony.id, "venue", e.target.value)}
                        placeholder="Lieu / Ville"
                        className={ceremonyInputClass}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* + Ajouter une autre date / cérémonie */}
              {extraCeremonies.length < MAX_CEREMONIES ? (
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
              ) : null}

              {/* Essentiel: what the template shows besides the names, date and venue */}
              {extraFields.length ? (
                <div className="mt-8">
                  <h2 className="font-lora text-[22px] font-normal leading-[29px] text-[#3A2E2A]">
                    Les détails de votre modèle
                  </h2>
                  <p className="mt-1 font-glacial text-[13px] leading-[18px] text-[#766B65]">
                    Ils s&apos;affichent tels quels sur votre invitation, en ligne juste après le
                    paiement.
                  </p>
                  <div className="mt-5 grid grid-cols-1 gap-7 rounded-[20px] bg-white px-5 py-7 shadow-[0px_3px_20px_rgba(62,53,49,0.18)] sm:grid-cols-2 sm:px-9 sm:py-9">
                    {extraFields.map((field) => (
                      <TemplateField
                        key={field.key}
                        field={field}
                        value={form.extra[field.key] || ""}
                        error={errors[`x:${field.key}`]}
                        onChange={(value) => setTemplateField(field.key, value)}
                      />
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Designer reassurance note */}
              {v2 && selfServe ? null : (
                <div className="mt-4 pl-1">
                  <p className="font-glacial text-[12.5px] font-bold leading-[17px] text-[#8E0B29]">
                    ✦ Pas besoin de tout préparer maintenant : vous enverrez vos photos,
                  </p>
                  <p className="pl-3.5 font-glacial text-[12.5px] font-normal leading-[17px] text-[#6E625C]">
                    programme &amp; musique directement à votre designer juste après.
                  </p>
                </div>
              )}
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
                  {offeredExtras.map((item) => {
                    const active = extraIds.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleExtra(item.id)}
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
                              + {formatPrice(priceOfExtra(item))} · {item.desc}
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
                      {formatPrice(priceOfPack(pack))}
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
                        {formatPrice(priceOfExtra(extra))}
                      </p>
                    </div>
                    <p className="mt-0.5 font-glacial text-[12.5px] font-normal leading-[16px] text-[#766B65]">
                      Option supplémentaire
                    </p>
                  </div>
                ))}
              </div>

              <div className="my-5 border-t border-[#E4D8CC]" aria-hidden />

              {/* Promo Code (not offered in the new flow for now) */}
              {v2 ? null : (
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
              )}

              {/* Subtotal */}
              <div className={v2 ? "" : "mt-6"}>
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

              {/* What happens after payment */}
              <p className="font-glacial text-[13px] font-normal leading-[19px] text-[#766B65]">
                {v2 && selfServe
                  ? "Votre invitation est en ligne quelques minutes après le paiement, avec les informations saisies ici."
                  : "Vos photos, programme et musique seront transmis directement à votre designer sur WhatsApp après validation. Modifications illimitées pendant 30 jours."}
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
                  {v2 && selfServe
                    ? "Aperçu disponible avant le paiement"
                    : "Aperçu validé avant l'envoi final"}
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

      {v2 && selfServe ? (
        <PreviewOverlay
          open={previewOpen}
          onClose={() => setPreviewOpen(false)}
          templateId={product.slug}
          values={previewValues}
          source="order_form"
        />
      ) : null}
    </div>
  );
}

export default DigitalExtrasPage;
