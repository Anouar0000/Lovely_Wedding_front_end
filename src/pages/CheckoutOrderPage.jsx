import React, { useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useSiteLanguage } from "../components/navigation/LanguageSwitch";
import SiteHeader from "../components/navigation/SiteHeader";
import OrderSummary, {
  orderCardClass,
  orderHeadingClass,
  orderSubmitClass,
  orderTotal,
} from "../components/digital/OrderSummary";
import { PRIVACY_URL, TERMS_URL } from "../config/business";
import { isEssentielV2Enabled } from "../config/featureFlags";
import { DIGITAL_PACKS, getOrderFormExtras } from "../data/digital/orderAddons";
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
import { readOrderDraft, toInvitationData, validateForm } from "../utils/orderForm";
import { orderFormPath, resolveEntryPoint } from "../utils/orderPlan";
import { DIGITAL_PRODUCTS } from "./DigitalProductDetailPage";

const FORM_ID = "checkout-form";

// 16px text: iOS zooms into smaller inputs
const inputClass =
  "block min-h-[48px] w-full min-w-0 rounded-[5px] border bg-white px-4 py-3 font-glacial text-[16px] leading-[22px] text-[#4B4242] outline-none transition placeholder:text-[#78716C] focus:border-lw-primary focus:ring-1 focus:ring-lw-primary disabled:opacity-60";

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
    helperKey: "checkout.field.email.helper",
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

function Checkout({ saved, product, invitationData }) {
  const t = useT();
  const lang = useSiteLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { planId, extraIds } = saved;

  const [pricingVersion, setPricingVersion] = useState(0);
  const pricing = useDigitalPricing(pricingVersion);
  const total = orderTotal(pricing, planId, extraIds);

  const [contact, setContact] = useState(saved.contact || EMPTY_CONTACT);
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
    navigate(".", { replace: true, state: { invitationData } });
  }, [failed, planId, navigate, invitationData]);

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

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F2EC] font-glacial text-[#4B4242]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[428px] flex-1 px-4 pb-32 pt-8 md:max-w-3xl lg:max-w-6xl lg:px-8 lg:pb-16">
        <h1 className="font-lora text-[28px] font-medium leading-9 lg:text-[36px] lg:leading-[44px]">
          {t("checkout.title")}
        </h1>

        <div ref={messageRef} role="alert">
          {messageKey ? (
            <p className="mt-5 rounded-[12px] border border-lw-primary bg-white px-5 py-4 text-[16px] leading-6 text-lw-primary">
              {t(messageKey)}
            </p>
          ) : null}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-8">
          <form
            id={FORM_ID}
            ref={formRef}
            noValidate
            onSubmit={handleSubmit}
            className={orderCardClass}
          >
            <h2 className={orderHeadingClass}>{t("checkout.section.contact")}</h2>
            <div className="mt-5 space-y-4">
              {FIELDS.map(({ name, labelKey, placeholderKey, helperKey, input }) => {
                const id = `checkout-${name}`;
                const error = errors[name];
                const noteKey = error || helperKey;
                return (
                  <div key={name}>
                    <label htmlFor={id} className="mb-2 block text-[14px] font-bold">
                      {t(labelKey)}
                      <span aria-hidden className="text-lw-primary">
                        {" *"}
                      </span>
                    </label>
                    <input
                      {...input}
                      id={id}
                      value={contact[name]}
                      required
                      disabled={paying}
                      placeholder={placeholderKey ? t(placeholderKey) : undefined}
                      aria-invalid={Boolean(error)}
                      aria-describedby={noteKey ? `${id}-note` : undefined}
                      onChange={(e) => changeContact(name, e.target.value)}
                      onBlur={() =>
                        setErrors((prev) => ({
                          ...prev,
                          [name]: validateContactField(name, contact[name]),
                        }))
                      }
                      className={`${inputClass} ${error ? "border-lw-primary" : "border-[#A19A9A]"}`}
                    />
                    {noteKey ? (
                      <p
                        id={`${id}-note`}
                        className={`mt-1 text-[14px] leading-5 ${
                          error ? "text-lw-primary" : "text-[#78716C]"
                        }`}
                      >
                        {t(noteKey)}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>

            <label className="mt-6 flex min-h-[44px] cursor-pointer items-start gap-3 text-[16px] leading-6">
              <input
                id="checkout-consent"
                type="checkbox"
                checked={consent}
                disabled={paying}
                aria-invalid={Boolean(errors.consent)}
                aria-describedby={errors.consent ? "checkout-consent-note" : undefined}
                onChange={(e) => changeConsent(e.target.checked)}
                className="mt-0.5 size-5 shrink-0 accent-lw-primary"
              />
              <span>
                {consentParts.map((part, index) =>
                  consentLinks[index] ? (
                    <a
                      key={part}
                      href={consentLinks[index]}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-4"
                    >
                      {part}
                    </a>
                  ) : (
                    part
                  )
                )}
              </span>
            </label>
            {errors.consent ? (
              <p id="checkout-consent-note" className="mt-1 text-[14px] leading-5 text-lw-primary">
                {t(errors.consent)}
              </p>
            ) : null}
          </form>

          <OrderSummary
            productName={product.name}
            planId={planId}
            extraIds={extraIds}
            pricing={pricing}
            className="lg:sticky lg:top-24"
            action={
              paying ? null : (
                <Link
                  to={orderFormPath(product.slug, planId)}
                  className="inline-flex min-h-[44px] items-center text-[14px] underline underline-offset-4"
                >
                  {t("checkout.edit_order")}
                </Link>
              )
            }
          >
            <button
              type="submit"
              form={FORM_ID}
              disabled={payDisabled}
              className={`${orderSubmitClass} mt-6 hidden w-full lg:inline-flex`}
            >
              {payLabel}
            </button>
          </OrderSummary>
        </div>
      </main>

      <div
        data-order-bar
        className="fixed inset-x-0 bottom-0 z-[60] border-t border-[#C4BBB3] bg-white px-4 pb-[max(12px,env(safe-area-inset-bottom,0px))] pt-3 lg:hidden"
      >
        <button
          type="submit"
          form={FORM_ID}
          disabled={payDisabled}
          className={`${orderSubmitClass} mx-auto flex w-full max-w-[396px]`}
        >
          {payLabel}
        </button>
      </div>
    </div>
  );
}

/**
 * Last step of a self-serve order: /commande/paiement
 * The order is read from this device (order form draft + checkout state), so it
 * is still there after the trip to the payment page.
 */
function CheckoutOrderPage() {
  const location = useLocation();
  const [order] = useState(() => {
    const saved = readCheckout();
    const product = Object.values(DIGITAL_PRODUCTS).find((p) => p.slug === saved?.slug);
    const plan = DIGITAL_PACKS[saved?.planId];
    if (!product || plan?.flowType !== "self_serve") return null;

    const schema = getOrderFormSchema(product.slug);
    const knownIds = getOrderFormExtras(plan).map((extra) => extra.id);
    const invitationData =
      location.state?.invitationData ||
      toInvitationData(schema, readOrderDraft(product.slug, schema, knownIds)?.values || {});
    return {
      saved: { ...saved, extraIds: knownIds.filter((id) => saved.extraIds.includes(id)) },
      product,
      invitationData,
      complete: Object.keys(validateForm(schema, invitationData)).length === 0,
    };
  });

  if (!isEssentielV2Enabled() || !order) return <Navigate to="/invitations-digital" replace />;
  if (!order.complete) {
    return <Navigate to={orderFormPath(order.product.slug, order.saved.planId)} replace />;
  }
  return (
    <Checkout saved={order.saved} product={order.product} invitationData={order.invitationData} />
  );
}

export default CheckoutOrderPage;
