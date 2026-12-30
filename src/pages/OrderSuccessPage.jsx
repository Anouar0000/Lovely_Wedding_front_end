import React, { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { FiCheck } from "react-icons/fi";
import { useAuth } from "../components/auth/AuthProvider";
import DigitalHomeFooter from "../components/home/DigitalHomeFooter";
import SiteHeader from "../components/navigation/SiteHeader";
import {
  Divider,
  OrderLayout,
  RecapLine,
  RecapTotal,
  cardClass,
  ctaClass,
  ghostButtonClass,
  sectionTitleClass,
} from "../components/digital/orderDesign";
import { CONTACT_DELAY_HOURS, SIGNATURE_DELIVERY_DAYS } from "../config/business";
import { DIGITAL_EXTRAS, DIGITAL_PACKS } from "../data/digital/orderAddons";
import { useT } from "../i18n/useT";
import { track } from "../lib/analytics";
import { watchOrder } from "../services/essentielCheckout";
import { CHECKOUT_PATH, clearCheckout, oncePerOrder } from "../utils/checkout";
import { clearOrderDraft } from "../utils/orderForm";
import { DIGITAL_PRODUCTS } from "./DigitalProductDetailPage";

const SLOW_AFTER_MS = 45000;
const bodyClass = "mt-3 font-glacial text-[15px] leading-[22px] text-[#6E625C]";
const stepHeadingClass = "font-lora text-[22px] font-normal leading-[29px] text-[#3A2E2A]";

function PaidBadge() {
  const t = useT();
  return (
    <p className="inline-flex items-center gap-2 font-glacial text-[10.5px] font-bold uppercase leading-[13px] tracking-[0.04em] text-lw-primary">
      <span className="flex size-6 items-center justify-center rounded-full bg-[#A1092B] text-white">
        <FiCheck className="size-3.5" strokeWidth={2.5} aria-hidden />
      </span>
      {t("confirm.paid_badge")}
    </p>
  );
}

function NextSteps({ steps }) {
  const t = useT();
  return (
    <section className={`${cardClass} mt-6`}>
      <h2 className={stepHeadingClass}>{t("confirm.next.title")}</h2>
      <ol className="mt-5 space-y-4">
        {steps.map((text, index) => (
          <li key={text} className="flex gap-3.5">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#F7F2EC] font-lora text-[14px] font-bold text-[#8E0B29]">
              {index + 1}
            </span>
            <span className="pt-1 font-glacial text-[15px] leading-[21px] text-[#3A2E2A]">{text}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function EssentielPublished({ order }) {
  const t = useT();
  const [copied, setCopied] = useState(false);

  const url = `${window.location.origin}${order.invite_path || `/e/${order.invite_slug}`}`;
  const message = encodeURIComponent(t("confirm.essentiel.share_message", { url }));
  const subject = encodeURIComponent(t("confirm.essentiel.share_subject"));
  const channels = [
    { id: "whatsapp", label: "WhatsApp", href: `https://wa.me/?text=${message}` },
    { id: "sms", label: "SMS", href: `sms:?&body=${message}` },
    {
      id: "email",
      label: t("checkout.field.email"),
      href: `mailto:?subject=${subject}&body=${message}`,
    },
  ];

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      return; // the link is on screen and selects in one tap
    }
    setCopied(true);
    track("confirmation_link_copied", { plan: order.plan_id });
  };

  return (
    <>
      <PaidBadge />
      <h1 className={`${sectionTitleClass} mt-4`}>{t("confirm.essentiel.title")}</h1>
      <p className={bodyClass}>{t("confirm.essentiel.body", { email: order.customer.email })}</p>

      <section className={`${cardClass} mt-6`}>
        <p className="font-glacial text-[10.5px] font-bold uppercase leading-[13px] tracking-[0.04em] text-[#9E8B84]">
          {t("confirm.essentiel.link_label")}
        </p>
        <p className="mt-2 select-all break-all border-b border-[#DFD4C9] pb-2 font-lora text-[18px] leading-[26px] text-[#3A2E2A]">
          {url}
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className={`${ctaClass} sm:w-auto sm:px-8`}
          >
            {t("confirm.essentiel.cta.view")}
          </a>
          <button type="button" onClick={copy} className={`${ghostButtonClass} h-[56px] px-6`}>
            <span aria-live="polite">
              {t(copied ? "confirm.essentiel.copied" : "confirm.essentiel.cta.copy")}
            </span>
          </button>
        </div>
        <h2 className="mt-8 font-glacial text-[14.5px] font-bold leading-[18px] text-[#3A2E2A]">
          {t("confirm.essentiel.share")}
        </h2>
        <div className="mt-3 flex flex-wrap gap-3">
          {channels.map(({ id, label, href }) => (
            <a
              key={id}
              href={href}
              target={id === "whatsapp" ? "_blank" : undefined}
              rel="noopener noreferrer"
              onClick={() => track("confirmation_shared", { channel: id })}
              className={ghostButtonClass}
            >
              {label}
            </a>
          ))}
        </div>
      </section>

      <NextSteps steps={[1, 2, 3].map((step) => t(`confirm.essentiel.next.${step}`))} />
    </>
  );
}

function Finalising() {
  const t = useT();
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div role="status" className={`${cardClass} mt-2 text-center`}>
      <span
        aria-hidden
        className="mx-auto block size-10 animate-spin rounded-full border-4 border-[#EDE3DC] border-t-[#A1092B] motion-reduce:animate-none"
      />
      <p className="mt-6 font-lora text-[22px] leading-8 text-[#3A2E2A]">{t("confirm.finalising")}</p>
      {slow ? <p className={bodyClass}>{t("confirm.finalising_slow")}</p> : null}
    </div>
  );
}

function MessageWithLink({ textKey, to, linkKey }) {
  const t = useT();
  return (
    <div className={`${cardClass} mt-2`}>
      <p className="font-lora text-[20px] leading-[28px] text-[#3A2E2A]">{t(textKey)}</p>
      <Link to={to} className={`${ctaClass} mt-6 sm:w-auto sm:px-8`}>
        {t(linkKey)}
      </Link>
    </div>
  );
}

/** Signature and Sur Mesure: what happens next. Once paid here, a designer takes over. */
function DesignerNext({ planId, order }) {
  const t = useT();
  const isSignature = planId === "signature";
  const name = isSignature ? "confirm.signature" : "confirm.surmesure";
  const delaysKnown = CONTACT_DELAY_HOURS && (!isSignature || SIGNATURE_DELIVERY_DAYS);
  const paid = Boolean(order?.flow && order.paid_at);
  return (
    <>
      {paid ? <PaidBadge /> : null}
      <h1 className={`${sectionTitleClass} ${paid ? "mt-4" : ""}`}>{t(`${name}.title`)}</h1>
      {paid ? (
        <p className={bodyClass}>{t("confirm.designer.paid", { email: order.customer.email })}</p>
      ) : null}
      <section className={`${cardClass} mt-6`}>
        <h2 className={stepHeadingClass}>{t("confirm.next.title")}</h2>
        <p className={bodyClass}>
          {t(`${name}.${delaysKnown ? "body" : "body_no_delay"}`, {
            hours: CONTACT_DELAY_HOURS,
            days: SIGNATURE_DELIVERY_DAYS,
          })}
        </p>
      </section>
    </>
  );
}

/** What was paid, in the same summary column as the order steps. */
function PaidSummary({ order }) {
  const t = useT();
  const money = (amount) => t("order.price", { amount });
  const product = Object.values(DIGITAL_PRODUCTS).find((p) => p.slug === order.template_id);
  const plan = DIGITAL_PACKS[order.plan_id];
  const extras = (order.extras || []).map((item) => {
    const id = typeof item === "string" ? item : item.extra_id;
    const extra = DIGITAL_EXTRAS.find((e) => e.id === id);
    return { id, label: extra?.label || id, price: item.price_snapshot ?? extra?.price };
  });
  return (
    <>
      <h2 className="font-lora text-[26px] font-normal leading-[33px] text-[#3A2E2A]">
        {t("checkout.summary.title")}
      </h2>
      <p className="mt-2 font-glacial text-[13px] leading-[16px] text-[#766B65]">
        {t("confirm.order_number", { id: order.id.slice(0, 8).toUpperCase() })}
      </p>
      <Divider />
      <div className="space-y-5">
        <RecapLine
          label={`${t("checkout.summary.model", { name: product?.name || order.template_id })}${
            plan ? ` — ${plan.label}` : ""
          }`}
          amount={order.plan_price_snapshot ? money(order.plan_price_snapshot) : ""}
          notes={[t("checkout.summary.one_time")]}
        />
        {extras.map((extra) => (
          <RecapLine
            key={extra.id}
            label={extra.label}
            amount={extra.price === undefined ? "" : money(extra.price)}
            notes={[t("checkout.summary.extra")]}
          />
        ))}
      </div>
      <Divider className="my-6" />
      <RecapTotal label={t("confirm.total_paid")} amount={money(order.totals.subtotal)} />
    </>
  );
}

/** Analytics and draft clean-up: once per order, even if the page is reloaded. */
function useOrderMilestones(order) {
  useEffect(() => {
    if (order?.paid_at) {
      oncePerOrder(order.id, "paid", () => {
        clearOrderDraft(order.template_id);
        clearCheckout();
        track("payment_succeeded", {
          plan: order.plan_id,
          total: order.totals.subtotal,
          extras_count: order.extras.length,
          entry_point: order.entry_point,
        });
      });
    }
    if (order?.published_at) {
      const seconds = (order.published_at.toMillis() - order.paid_at.toMillis()) / 1000;
      oncePerOrder(order.id, "published", () =>
        track("invitation_published", {
          template_id: order.template_id,
          seconds_since_payment: Math.round(seconds),
        })
      );
    }
  }, [order]);
}

/** Step 4, /commande/confirmation/:orderId, follows the order live: it updates by itself. */
function OrderSuccessPage() {
  const { orderId } = useParams();
  const { loading: authLoading } = useAuth();
  const [order, setOrder] = useState(undefined); // undefined: loading, null: not found

  useEffect(() => {
    if (authLoading) return undefined; // an account's order is only readable once signed in
    return watchOrder(orderId, setOrder, () => setOrder(null));
  }, [orderId, authLoading]);

  useOrderMilestones(order);

  const planId = order?.plan_id || order?.items?.find((item) => item.meta?.pack)?.meta.pack;
  const designer = planId === "signature" || planId === "sur-mesure";
  let content;
  if (order === undefined) {
    content = <div className="py-40" aria-busy />;
  } else if (order === null) {
    content = (
      <MessageWithLink
        textKey="confirm.not_found"
        to="/invitations-digital"
        linkKey="confirm.back_to_gallery"
      />
    );
  } else if (order.published_at) {
    content = <EssentielPublished order={order} />;
  } else if (order.flow) {
    if (order.status === "failed") {
      content = (
        <MessageWithLink
          textKey="error.payment_failed"
          to={CHECKOUT_PATH}
          linkKey="confirm.retry_payment"
        />
      );
    } else if (order.paid_at && order.publish_mode === "designer") {
      content = <DesignerNext planId={planId} order={order} />;
    } else {
      content = <Finalising />;
    }
  } else if (designer) {
    content = <DesignerNext planId={planId} />;
  } else {
    // Orders from before this flow, and printed invitations, keep their page
    return <Navigate to={`/order-confirmation/${orderId}`} replace />;
  }

  const showSummary = Boolean(order?.flow && order.paid_at && order.totals);
  return (
    <OrderLayout
      header={<SiteHeader />}
      footer={<DigitalHomeFooter />}
      main={<div className="lg:pt-2">{content}</div>}
      aside={showSummary ? <PaidSummary order={order} /> : null}
    />
  );
}

export default OrderSuccessPage;
