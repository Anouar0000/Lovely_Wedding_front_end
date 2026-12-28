import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import SiteHeader from "../components/navigation/SiteHeader";
import { prefersReducedMotion } from "../components/navigation/navHooks";
import OrderField from "../components/digital/OrderField";
import { isEssentielV2Enabled } from "../config/featureFlags";
import { DIGITAL_PACKS, getOrderFormExtras, toggleAddonId } from "../data/digital/orderAddons";
import { FIELD_GROUPS, getOrderFormSchema } from "../data/digital/orderFormSchema";
import { useT } from "../i18n/useT";
import { track } from "../lib/analytics";
import { defaultDigitalPricing, getDigitalPricing } from "../services/pricing";
import {
  readOrderDraft,
  saveOrderDraft,
  todayIso,
  toInvitationData,
  validateField,
  validateForm,
} from "../utils/orderForm";
import { PLAN_PARAM, resolveEntryPoint, resolvePlanId, withPlan } from "../utils/orderPlan";
import { DIGITAL_PRODUCTS } from "./DigitalProductDetailPage";

const FORM_ID = "order-form";
const PRICING_TIMEOUT_MS = 4000;
const WIDE_TYPES = ["textarea", "url", "address", "image"];

const cardClass = "min-w-0 rounded-[16px] bg-white p-5 lg:p-7";
const headingClass = "font-lora text-[22px] font-medium leading-8";
const submitClass =
  "h-[48px] items-center justify-center rounded-full bg-lw-primary px-6 text-[16px] font-bold text-white transition-colors hover:bg-lw-primaryHover disabled:opacity-60";

/** Catalogue prices; the built-in ones are used when they can't be loaded in time. */
function useDigitalPricing() {
  const [pricing, setPricing] = useState(null);
  useEffect(() => {
    let settled = false;
    const settle = (next) => {
      if (settled) return;
      settled = true;
      setPricing(next);
    };
    const timer = setTimeout(() => settle(defaultDigitalPricing()), PRICING_TIMEOUT_MS);
    getDigitalPricing().then(settle, () => settle(defaultDigitalPricing()));
    return () => {
      settled = true;
      clearTimeout(timer);
    };
  }, []);
  return pricing;
}

/** Saves the draft shortly after a change, and right away when leaving the page. */
function useOrderDraft(slug, schema, values, extraIds) {
  const latest = useRef({ values, extraIds });
  const changed = useRef(false);

  const flush = useCallback(() => {
    if (!changed.current) return;
    changed.current = false;
    saveOrderDraft(slug, schema, latest.current.values, latest.current.extraIds);
  }, [slug, schema]);

  useEffect(() => {
    latest.current = { values, extraIds };
    const timer = setTimeout(flush, 300);
    return () => clearTimeout(timer);
  }, [values, extraIds, flush]);

  useEffect(() => {
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [flush]);

  return useCallback(() => {
    changed.current = true;
  }, []);
}

function Skeleton({ className }) {
  return (
    <span
      aria-hidden
      className={`block animate-pulse rounded bg-[#E8E0D8] motion-reduce:animate-none ${className}`}
    />
  );
}

function OrderForm({ product, planId }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const t = useT();
  const pricing = useDigitalPricing();
  const formRef = useRef(null);

  const plan = DIGITAL_PACKS[planId];
  const schema = getOrderFormSchema(product.slug);
  const extras = getOrderFormExtras(plan);

  const [draft] = useState(() =>
    readOrderDraft(
      product.slug,
      schema,
      extras.map((e) => e.id)
    )
  );
  const [values, setValues] = useState(draft?.values || {});
  const [extraIds, setExtraIds] = useState(draft?.extraIds || []);
  const [errors, setErrors] = useState({});
  const [submitFailed, setSubmitFailed] = useState(false);
  const markChanged = useOrderDraft(product.slug, schema, values, extraIds);

  const packPrice = pricing?.packs[planId].price;
  const extraPrice = (id) => pricing.extras[id].price;
  const totalFor = (ids) => ids.reduce((sum, id) => sum + extraPrice(id), packPrice);
  const total = pricing ? totalFor(extraIds) : null;
  const money = (amount) => t("order.price", { amount });

  const hasPlanParam = searchParams.has(PLAN_PARAM);
  const viewTracked = useRef(false);
  useEffect(() => {
    if (viewTracked.current) return;
    viewTracked.current = true;
    track("order_form_viewed", {
      template_id: product.slug,
      plan: planId,
      entry_point: resolveEntryPoint(hasPlanParam),
    });
    if (draft) track("order_draft_restored", { template_id: product.slug });
  }, [product.slug, planId, hasPlanParam, draft]);

  const recheck = (keys, nextValues) =>
    setErrors((prev) => {
      const next = { ...prev };
      schema
        .filter((f) => keys.includes(f.key))
        .forEach((f) => {
          const error = validateField(f, nextValues);
          if (error) next[f.key] = error;
          else delete next[f.key];
        });
      return next;
    });

  const handleChange = (field, value) => {
    markChanged();
    // Updater form: a photo finishes loading after other fields may have changed
    setValues((prev) => ({ ...prev, [field.key]: value }));
    // Errors already shown go away as soon as they are fixed
    const shown = (key) => errors[key];
    const keys = field.key === "eventDate" ? ["eventDate", "rsvpDeadline"] : [field.key];
    if (keys.some(shown)) recheck(keys.filter(shown), { ...values, [field.key]: value });
  };

  const handleBlur = (field) => {
    // A new wedding date can make the RSVP deadline invalid
    const keys =
      field.key === "eventDate" && values.rsvpDeadline
        ? ["eventDate", "rsvpDeadline"]
        : [field.key];
    recheck(keys, values);
  };

  const toggleExtra = (id) => {
    const next = toggleAddonId(extraIds, id);
    markChanged();
    setExtraIds(next);
    track("extra_toggled", {
      extra_id: id,
      action: next.includes(id) ? "add" : "remove",
      total: totalFor(next),
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!pricing) return;

    const nextErrors = validateForm(schema, values);
    const invalidKeys = Object.keys(nextErrors);
    setErrors(nextErrors);
    setSubmitFailed(invalidKeys.length > 0);

    if (invalidKeys.length) {
      track("order_form_error", { field_keys: invalidKeys });
      // First in page order (fields are grouped, so not always the schema order)
      const first = [...formRef.current.querySelectorAll("input, textarea")].find((el) =>
        invalidKeys.some((key) => el.id === `order-${key}`)
      );
      first?.focus({ preventScroll: true });
      first?.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "center",
      });
      return;
    }

    track("order_form_submitted", {
      template_id: product.slug,
      plan: planId,
      extras_count: extraIds.length,
      total,
    });
    navigate(`/invitations-digital/${product.slug}/checkout`, {
      state: {
        fromOrderForm: true,
        pack: planId,
        extraIds,
        total,
        invitationData: toInvitationData(schema, values),
      },
    });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F2EC] font-glacial text-[#4B4242]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[428px] flex-1 px-4 pb-32 pt-8 md:max-w-3xl lg:max-w-6xl lg:px-8 lg:pb-16">
        <Link
          to={withPlan(`/invitations-digital/${product.slug}`, planId)}
          className="text-[14px] underline underline-offset-4"
        >
          {t("order.back_to_preview")}
        </Link>
        <h1 className="mt-4 font-lora text-[28px] font-medium leading-9 lg:text-[36px] lg:leading-[44px]">
          {t("order.title")}
        </h1>
        <p className="mt-2 text-[16px] leading-6 text-[#78716C]">{t("order.subtitle")}</p>

        {draft ? (
          <p role="status" className="mt-5 rounded-[12px] bg-white px-5 py-4 text-[16px] leading-6">
            {t("order.draft.restored")}
          </p>
        ) : null}

        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-8">
          <form
            id={FORM_ID}
            ref={formRef}
            noValidate
            onSubmit={handleSubmit}
            className="min-w-0 space-y-5"
          >
            <section className={cardClass}>
              <h2 className={headingClass}>{t("order.section.details")}</h2>
              {submitFailed && Object.keys(errors).length ? (
                <p
                  role="alert"
                  className="mt-4 rounded-[5px] border border-lw-primary px-4 py-3 text-[14px] text-lw-primary"
                >
                  {t("error.form_invalid")}
                </p>
              ) : null}
              {FIELD_GROUPS.map((group) => {
                const fields = schema.filter((f) => f.group === group);
                if (!fields.length) return null;
                return (
                  <fieldset key={group} className="mt-6 min-w-0">
                    <legend className="mb-3 font-lora text-[18px] leading-6">
                      {t(`group.${group}`)}
                    </legend>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      {fields.map((field) => (
                        <div
                          key={field.key}
                          className={`min-w-0 ${
                            WIDE_TYPES.includes(field.type) ? "md:col-span-2" : ""
                          }`}
                        >
                          <OrderField
                            field={field}
                            value={values[field.key] || ""}
                            error={errors[field.key]}
                            min={field.key === "eventDate" ? todayIso() : undefined}
                            onChange={(value) => handleChange(field, value)}
                            onBlur={() => handleBlur(field)}
                          />
                        </div>
                      ))}
                    </div>
                  </fieldset>
                );
              })}
            </section>

            <section className={cardClass} aria-busy={!pricing}>
              <h2 className={headingClass}>{t("order.section.extras")}</h2>
              {extras.length === 0 ? (
                <p className="mt-3 text-[16px] leading-6 text-[#78716C]">
                  {t("order.extras.empty")}
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-[#E8E0D8]">
                  {extras.map(({ id }) => {
                    if (!pricing) {
                      return (
                        <li key={id} className="py-4">
                          <Skeleton className="h-5 w-40" />
                          <Skeleton className="mt-2 h-4 w-56 max-w-full" />
                        </li>
                      );
                    }
                    const added = extraIds.includes(id);
                    const name = t(`extra.${id}.name`);
                    const action = t(added ? "order.extras.added" : "order.extras.add");
                    return (
                      <li key={id} className="flex items-center justify-between gap-4 py-4">
                        <div className="min-w-0">
                          <p className="text-[16px] font-bold leading-6">{name}</p>
                          <p className="text-[14px] leading-5 text-[#78716C]">
                            {t(`extra.${id}.description`)}
                          </p>
                          <p className="mt-1 text-[14px] font-bold">{money(extraPrice(id))}</p>
                        </div>
                        <button
                          type="button"
                          aria-pressed={added}
                          aria-label={`${action} : ${name}`}
                          onClick={() => toggleExtra(id)}
                          className={`min-h-[44px] shrink-0 rounded-full border border-lw-primary px-5 text-[14px] font-bold transition-colors ${
                            added ? "bg-lw-primary text-white" : "bg-white text-lw-primary"
                          }`}
                        >
                          {action}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </form>

          <aside className={`${cardClass} lg:sticky lg:top-24`}>
            <h2 className={headingClass}>{t("order.summary.title")}</h2>
            <dl className="mt-4 space-y-3 text-[16px] leading-6">
              <div className="flex justify-between gap-4">
                <dt className="text-[#78716C]">{t("order.summary.template")}</dt>
                <dd className="text-right font-bold">{product.name}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#78716C]">{t("order.summary.plan")}</dt>
                <dd className="text-right font-bold">
                  {plan.label}
                  {pricing ? ` · ${money(packPrice)}` : null}
                </dd>
              </div>
              {pricing && extraIds.length ? (
                <div>
                  <dt className="text-[#78716C]">{t("order.summary.extras")}</dt>
                  {extraIds.map((id) => (
                    <dd key={id} className="mt-1 flex justify-between gap-4">
                      <span>{t(`extra.${id}.name`)}</span>
                      <span className="shrink-0">{money(extraPrice(id))}</span>
                    </dd>
                  ))}
                </div>
              ) : null}
              <div className="flex items-center justify-between gap-4 border-t border-[#E8E0D8] pt-3">
                <dt className="font-bold">{t("order.summary.total")}</dt>
                <dd className="text-[20px] font-bold">
                  {pricing ? money(total) : <Skeleton className="h-6 w-16" />}
                </dd>
              </div>
            </dl>
            <button
              type="submit"
              form={FORM_ID}
              disabled={!pricing}
              className={`${submitClass} mt-6 hidden w-full lg:inline-flex`}
            >
              {t("order.cta.continue")}
            </button>
          </aside>
        </div>
      </main>

      <div
        data-order-bar
        className="fixed inset-x-0 bottom-0 z-[60] border-t border-[#C4BBB3] bg-white px-4 pb-[max(12px,env(safe-area-inset-bottom,0px))] pt-3 lg:hidden"
      >
        <div className="mx-auto flex max-w-[428px] items-center justify-between gap-3 md:max-w-3xl">
          <div className="shrink-0 leading-5">
            <p className="text-[14px] text-[#78716C]">{t("order.summary.total")}</p>
            <div className="text-[18px] font-bold" aria-live="polite">
              {pricing ? money(total) : <Skeleton className="h-5 w-14" />}
            </div>
          </div>
          <button
            type="submit"
            form={FORM_ID}
            disabled={!pricing}
            className={`${submitClass} inline-flex`}
          >
            {t("order.cta.continue")}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Essentiel order form: /invitations-digital/:slug/commander?plan=essentiel
 * Fields come from the template's schema (orderFormSchema.js).
 */
function DigitalOrderFormPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();

  const product = Object.values(DIGITAL_PRODUCTS).find((p) => p.slug === slug);
  const planId = resolvePlanId(searchParams.get(PLAN_PARAM));

  if (!product) return <Navigate to="/invitations-digital" replace />;

  const previewPath = `/invitations-digital/${product.slug}`;
  if (!isEssentielV2Enabled()) return <Navigate to={previewPath} replace />;
  // Signature and Sur Mesure keep their own ordering flow
  if (DIGITAL_PACKS[planId].flowType !== "self_serve") {
    return <Navigate to={withPlan(previewPath, planId)} replace />;
  }

  return <OrderForm key={product.slug} product={product} planId={planId} />;
}

export default DigitalOrderFormPage;
