import React, { useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { FiArrowLeft, FiLock } from "react-icons/fi";
import { useSiteLanguage } from "../components/navigation/LanguageSwitch";
import SiteHeader from "../components/navigation/SiteHeader";
import DigitalHomeFooter from "../components/home/DigitalHomeFooter";
import { PreviewThumbnail } from "../components/digital/InvitePreview";
import {
  Divider,
  EditorialStrip,
  FieldError,
  OrderLayout,
  RecapLine,
  RecapTotal,
  Skeleton,
  borderClass,
  cardClass,
  ctaClass,
  labelClass,
  sectionTitleClass,
  underlineInputClass,
} from "../components/digital/orderDesign";
import { PRIVACY_URL, TERMS_URL } from "../config/business";
import { isEssentielV2Enabled } from "../config/featureFlags";
import { DIGITAL_EXTRAS, DIGITAL_PACKS, getOrderFormExtras } from "../data/digital/orderAddons";
import { getOrderFormSchema } from "../data/digital/orderFormSchema";
import { useDigitalPricing } from "../hooks/useDigitalPricing";
import { useT } from "../i18n/useT";
import { track } from "../lib/analytics";
import { startEssentielCheckout } from "../services/essentielCheckout";
import {
  confirmationPath,
  normalizePhone,
  orderIdFor,
  readCheckout,
  saveCheckout,
  validateContactField,
} from "../utils/checkout";
import { readExtrasDraft, rulesFor, toOrder } from "../utils/extrasForm";
import { validateForm } from "../utils/orderForm";
import { resolveEntryPoint } from "../utils/orderPlan";
import { DIGITAL_PRODUCTS } from "./DigitalProductDetailPage";

const FORM_ID = "checkout-form";

const FIELDS = [
  {
    name: "fullName",
    labelKey: "checkout.field.full_name",
    input: { type: "text", autoComplete: "name", maxLength: 120 },
  },
  {
    name: "email",
    labelKey: "checkout.field.email",
    placeholderKey: "checkout.field.email.placeholder",
    input: { type: "email", autoComplete: "email", maxLength: 200 },
  },
  {
    name: "phone",
    labelKey: "checkout.field.phone",
    placeholderKey: "checkout.field.phone.placeholder",
    input: { type: "tel", autoComplete: "tel", maxLength: 30 },
  },
];

const EMPTY_CONTACT = { fullName: "", email: "", phone: "" };

export const orderTotal = (pricing, planId, extraIds) =>
  pricing
    ? extraIds.reduce((sum, id) => sum + pricing.extras[id].price, pricing.packs[planId].price)
    : null;

const extrasPath = (slug) => `/invitations-digital/${slug}/extras`;

function formatDate(iso, lang) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) return "";
  return new Date(`${iso}T12:00:00`).toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function Checkout({ saved, product, invitationData, details }) {
  const t = useT();
  const lang = useSiteLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { planId, extraIds } = saved;
  const plan = DIGITAL_PACKS[planId];
  const selfServe = plan.flowType === "self_serve";

  const [pricingVersion, setPricingVersion] = useState(0);
  const pricing = useDigitalPricing(pricingVersion);
  const total = orderTotal(pricing, planId, extraIds);
  const money = (amount) => t("order.price", { amount });

  const [contact, setContact] = useState({ ...EMPTY_CONTACT, ...saved.contact });
  const [consent, setConsent] = useState(Boolean(saved.consent));
  const [errors, setErrors] = useState({});
  const [messageKey, setMessageKey] = useState(null);
  const [paying, setPaying] = useState(false);
  const payingRef = useRef(false); // blocks a second tap before React re-renders
  const formRef = useRef(null);
  const messageRef = useRef(null);

  const stopPaying = (nextMessageKey) => {
    payingRef.current = false;
    setPaying(false);
    setMessageKey(nextMessageKey);
  };

  // Back from the payment page without paying
  const failed = searchParams.get("payment") === "failed";
  const failureTracked = useRef(false);
  useEffect(() => {
    if (!failed || failureTracked.current) return;
    failureTracked.current = true;
    setMessageKey("error.payment_failed");
    track("payment_failed", { plan: planId, reason_code: "declined_or_cancelled" });
    // Clean URL: not reported again if the page is reloaded
    navigate(".", { replace: true, state: { invitationData, details } });
  }, [failed, planId, navigate, invitationData, details]);

  useEffect(() => {
    if (messageKey) messageRef.current?.scrollIntoView({ block: "center" });
  }, [messageKey]);

  const viewTracked = useRef(false);
  useEffect(() => {
    if (viewTracked.current || total === null) return;
    viewTracked.current = true;
    track("checkout_viewed", { plan: planId, total });
  }, [planId, total]);

  // "Back" from the payment page can show this page exactly as it was left
  useEffect(() => {
    const onShow = (event) => {
      if (event.persisted) stopPaying(null);
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  const changeContact = (name, value) => {
    const next = { ...contact, [name]: value };
    setContact(next);
    saveCheckout({ contact: next });
    if (errors[name]) setErrors({ ...errors, [name]: validateContactField(name, value) });
  };

  const changeConsent = (checked) => {
    setConsent(checked);
    saveCheckout({ consent: checked });
    if (checked) setErrors({ ...errors, consent: null });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (payingRef.current || total === null) return;

    const nextErrors = {};
    FIELDS.forEach(({ name }) => {
      const error = validateContactField(name, contact[name]);
      if (error) nextErrors[name] = error;
    });
    if (!consent) nextErrors.consent = "error.consent_required";
    setErrors(nextErrors);
    const [firstInvalid] = Object.keys(nextErrors);
    if (firstInvalid) {
      formRef.current.querySelector(`#checkout-${firstInvalid}`).focus();
      return;
    }

    payingRef.current = true;
    setPaying(true);
    setMessageKey(null);
    track("payment_submitted", { plan: planId, total });

    const order = {
      templateId: product.slug,
      planId,
      extraIds,
      expectedTotal: total,
      invitationData,
      details,
      customer: {
        fullName: contact.fullName.trim(),
        email: contact.email.trim(),
        phone: normalizePhone(contact.phone),
      },
      locale: lang === "en" ? "en" : "fr",
    };
    const orderId = orderIdFor(order);
    try {
      const result = await startEssentielCheckout({
        ...order,
        orderId,
        consent: true,
        entryPoint: resolveEntryPoint(true),
      });
      if (result.paid) navigate(confirmationPath(orderId));
      else window.location.assign(result.link); // stays on "processing" until the page changes
    } catch (error) {
      const reason = error.details?.reason;
      const priceChanged = reason === "price_changed";
      track("payment_failed", { plan: planId, reason_code: reason || "technical_error" });
      if (priceChanged) setPricingVersion((version) => version + 1);
      stopPaying(priceChanged ? "error.price_changed" : "error.generic");
    }
  };

  const payDisabled = paying || total === null;
  const payLabel = paying
    ? t("checkout.processing")
    : t("checkout.cta.pay", { amount: total === null ? "…" : total });

  // "I accept the [terms] and the [privacy policy]."
  const consentParts = t("checkout.consent").split(/\[(.+?)\]/);
  const consentLinks = { 1: TERMS_URL, 3: PRIVACY_URL };

  const editLink = paying ? null : (
    <Link
      to={extrasPath(product.slug)}
      state={{ pack: planId, extraIds }}
      className="mt-0.5 inline-block font-glacial text-[12px] font-normal leading-[14px] text-[#766B65] underline underline-offset-2 transition-colors hover:text-lw-primary"
    >
      {t("checkout.edit_order")}
    </Link>
  );

  const couple = [invitationData.partner1, invitationData.partner2].filter(Boolean).join(" & ");
  const coupleLine = [couple, formatDate(invitationData.eventDate, lang)].filter(Boolean).join(" · ");
  const extras = extraIds.map((id) => DIGITAL_EXTRAS.find((e) => e.id === id)).filter(Boolean);
  const articles = 1 + extras.length;
  const price = (amount) => (pricing ? money(amount(pricing)) : <Skeleton className="h-4 w-12" />);

  const main = (
    <>
      <Link
        to={extrasPath(product.slug)}
        state={{ pack: planId, extraIds }}
        className="inline-flex items-center gap-1.5 font-glacial text-[15px] font-normal leading-[18px] text-[#766B65] transition-colors hover:text-lw-primary"
      >
        <FiArrowLeft className="size-4" aria-hidden />
        <span>{t("checkout.back")}</span>
      </Link>

      <EditorialStrip
        product={product}
        pack={plan}
        price={price((p) => p.packs[planId].price)}
        action={editLink}
      />

      <section className="mt-9">
        <h1 className={sectionTitleClass}>{t("checkout.title")}</h1>
        <p className="mt-2 font-glacial text-[14px] leading-[20px] text-[#766B65]">
          {t(selfServe ? "checkout.subtitle.self_serve" : "checkout.subtitle.designer")}
        </p>

        <div ref={messageRef} role="alert">
          {messageKey ? (
            <p className="mt-5 rounded-[12px] border border-[#8E0B29] bg-[#FCF6F7] px-4 py-3 font-glacial text-[14px] leading-[20px] text-[#8E0B29]">
              {t(messageKey)}
            </p>
          ) : null}
        </div>

        <form
          id={FORM_ID}
          ref={formRef}
          noValidate
          onSubmit={handleSubmit}
          className={`mt-6 ${cardClass}`}
        >
          <h2 className="font-lora text-[22px] font-normal leading-[29px] text-[#3A2E2A]">
            {t("checkout.section.contact")}
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-7 sm:grid-cols-2">
            {FIELDS.map(({ name, labelKey, placeholderKey, input }) => {
              const id = `checkout-${name}`;
              const error = errors[name];
              const helper =
                name === "email"
                  ? t(selfServe ? "checkout.field.email.helper" : "checkout.field.email.helper_designer")
                  : null;
              return (
                <div key={name} className={`min-w-0 ${name === "fullName" ? "sm:col-span-2" : ""}`}>
                  <label htmlFor={id} className={labelClass}>
                    {t(labelKey)}
                  </label>
                  <input
                    {...input}
                    id={id}
                    value={contact[name]}
                    required
                    disabled={paying}
                    placeholder={placeholderKey ? t(placeholderKey) : undefined}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error || helper ? `${id}-note` : undefined}
                    onChange={(e) => changeContact(name, e.target.value)}
                    onBlur={() =>
                      setErrors((prev) => ({
                        ...prev,
                        [name]: validateContactField(name, contact[name]),
                      }))
                    }
                    className={`${underlineInputClass} ${borderClass(error)} disabled:opacity-60`}
                  />
                  {error ? (
                    <FieldError id={`${id}-note`}>{t(error)}</FieldError>
                  ) : helper ? (
                    <p id={`${id}-note`} className="mt-1.5 font-glacial text-[12.5px] leading-[16px] text-[#9E8B84]">
                      {helper}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>

          <label className="mt-8 flex min-h-[44px] cursor-pointer items-start gap-3 font-glacial text-[14px] leading-[20px] text-[#3A2E2A]">
            <input
              id="checkout-consent"
              type="checkbox"
              checked={consent}
              disabled={paying}
              aria-invalid={Boolean(errors.consent)}
              aria-describedby={errors.consent ? "checkout-consent-note" : undefined}
              onChange={(e) => changeConsent(e.target.checked)}
              className="mt-0.5 size-5 shrink-0 accent-[#A1092B]"
            />
            <span>
              {consentParts.map((part, index) =>
                consentLinks[index] ? (
                  <a
                    key={part}
                    href={consentLinks[index]}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[#8E0B29] underline underline-offset-2"
                  >
                    {part}
                  </a>
                ) : (
                  part
                )
              )}
            </span>
          </label>
          <FieldError id="checkout-consent-note">{errors.consent ? t(errors.consent) : null}</FieldError>
        </form>
      </section>
    </>
  );

  const aside = (
    <>
      <h2 className="font-lora text-[26px] font-normal leading-[33px] text-[#3A2E2A]">
        {t("checkout.summary.title")}
      </h2>
      <p className="mt-2 font-glacial text-[13px] font-normal leading-[16px] text-[#766B65]">
        {t(articles > 1 ? "checkout.summary.articles" : "checkout.summary.article", { count: articles })}
      </p>
      <Divider />
      <div className="space-y-5">
        <RecapLine
          label={`${t("checkout.summary.model", { name: product.name })} — ${plan.label}`}
          amount={price((p) => p.packs[planId].price)}
          notes={[coupleLine, t("checkout.summary.one_time")]}
        />
        {extras.map((extra) => (
          <RecapLine
            key={extra.id}
            label={extra.label}
            amount={price((p) => p.extras[extra.id].price)}
            notes={[t("checkout.summary.extra")]}
          />
        ))}
      </div>
      {selfServe ? (
        <div className="mt-6">
          <PreviewThumbnail templateId={product.slug} values={invitationData} />
        </div>
      ) : null}
      <Divider />
      <p className="font-glacial text-[13px] font-normal leading-[19px] text-[#766B65]">
        {t(selfServe ? "checkout.next.self_serve" : "checkout.next.designer")}
      </p>
      <Divider className="my-6" />
      <RecapTotal label={t("checkout.summary.total")} amount={total === null ? "…" : money(total)} />
      <p className="mt-1.5 flex items-center justify-end gap-1 font-glacial text-[11.5px] font-normal leading-[14px] text-[#8A7E78]">
        <FiLock className="size-3" aria-hidden />
        {t("checkout.secure")}
      </p>
      <button type="submit" form={FORM_ID} disabled={payDisabled} className={`mt-7 ${ctaClass}`}>
        {payLabel}
      </button>
    </>
  );

  return (
    <OrderLayout header={<SiteHeader />} footer={<DigitalHomeFooter />} main={main} aside={aside} />
  );
}

/**
 * Step 3 of an order: /commande/paiement
 * The order is read from this device (extras page draft + checkout state), so it
 * is still there after the trip to the payment page.
 */
function CheckoutOrderPage() {
  const location = useLocation();
  const [order] = useState(() => {
    const saved = readCheckout();
    const product = Object.values(DIGITAL_PRODUCTS).find((p) => p.slug === saved?.slug);
    const plan = DIGITAL_PACKS[saved?.planId];
    if (!product || !plan?.isActive) return null;

    const selfServe = plan.flowType === "self_serve";
    const schema = getOrderFormSchema(product.slug);
    const knownIds = getOrderFormExtras(plan).map((extra) => extra.id);
    let { invitationData, details } = location.state || {};
    if (!invitationData) {
      const draft = readExtrasDraft(product.slug);
      ({ invitationData, details } = draft ? toOrder(schema, draft.form, selfServe) : {});
    }
    invitationData = invitationData || {};
    return {
      saved: { ...saved, extraIds: knownIds.filter((id) => saved.extraIds.includes(id)) },
      product,
      invitationData,
      details: details || {},
      complete: Object.keys(validateForm(rulesFor(schema, selfServe), invitationData)).length === 0,
    };
  });

  if (!isEssentielV2Enabled() || !order) return <Navigate to="/invitations-digital" replace />;
  if (!order.complete) {
    return (
      <Navigate
        to={extrasPath(order.product.slug)}
        state={{ pack: order.saved.planId, extraIds: order.saved.extraIds }}
        replace
      />
    );
  }
  return (
    <Checkout
      saved={order.saved}
      product={order.product}
      invitationData={order.invitationData}
      details={order.details}
    />
  );
}

export default CheckoutOrderPage;
