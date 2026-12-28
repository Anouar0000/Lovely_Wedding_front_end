import React, { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useAuth } from "../components/auth/AuthProvider";
import {
  orderCardClass,
  orderHeadingClass,
  orderSubmitClass,
} from "../components/digital/OrderSummary";
import SiteHeader from "../components/navigation/SiteHeader";
import { CONTACT_DELAY_HOURS, SIGNATURE_DELIVERY_DAYS } from "../config/business";
import { useT } from "../i18n/useT";
import { track } from "../lib/analytics";
import { watchOrder } from "../services/essentielCheckout";
import { CHECKOUT_PATH, clearCheckout, oncePerOrder } from "../utils/checkout";
import { clearOrderDraft } from "../utils/orderForm";

const SLOW_AFTER_MS = 45000;
const titleClass = "font-lora text-[28px] font-medium leading-9 lg:text-[36px] lg:leading-[44px]";
const bodyClass = "mt-3 text-[16px] leading-6";
const outlineClass =
  "inline-flex min-h-[48px] items-center justify-center rounded-full border border-lw-primary bg-white px-5 text-[16px] font-bold text-lw-primary";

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
      <h1 className={titleClass}>{t("confirm.essentiel.title")}</h1>
      <p className={bodyClass}>{t("confirm.essentiel.body", { email: order.customer.email })}</p>

      <section className={`${orderCardClass} mt-6`}>
        <p className="select-all break-all text-[16px] font-bold leading-6">{url}</p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className={`${orderSubmitClass} inline-flex`}
          >
            {t("confirm.essentiel.cta.view")}
          </a>
          <button type="button" onClick={copy} className={outlineClass}>
            <span aria-live="polite">
              {t(copied ? "confirm.essentiel.copied" : "confirm.essentiel.cta.copy")}
            </span>
          </button>
        </div>
        <h2 className="mt-7 font-lora text-[18px] leading-6">{t("confirm.essentiel.share")}</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          {channels.map(({ id, label, href }) => (
            <a
              key={id}
              href={href}
              target={id === "whatsapp" ? "_blank" : undefined}
              rel="noopener noreferrer"
              onClick={() => track("confirmation_shared", { channel: id })}
              className={outlineClass}
            >
              {label}
            </a>
          ))}
        </div>
      </section>

      <section className={`${orderCardClass} mt-5`}>
        <h2 className={orderHeadingClass}>{t("confirm.next.title")}</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-[16px] leading-6">
          {[1, 2, 3].map((step) => (
            <li key={step}>{t(`confirm.essentiel.next.${step}`)}</li>
          ))}
        </ol>
      </section>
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
    <div role="status" className="py-16 text-center">
      <span
        aria-hidden
        className="mx-auto block size-10 animate-spin rounded-full border-4 border-[#E8E0D8] border-t-lw-primary motion-reduce:animate-none"
      />
      <p className="mt-6 font-lora text-[22px] leading-8">{t("confirm.finalising")}</p>
      {slow ? <p className={bodyClass}>{t("confirm.finalising_slow")}</p> : null}
    </div>
  );
}

function MessageWithLink({ textKey, to, linkKey }) {
  const t = useT();
  return (
    <div className="py-10">
      <p className="text-[18px] leading-7">{t(textKey)}</p>
      <Link to={to} className={`${orderSubmitClass} mt-6 inline-flex`}>
        {t(linkKey)}
      </Link>
    </div>
  );
}

/** Signature and Sur Mesure: what happens next. Their own flow doesn't change. */
function DesignerNext({ planId }) {
  const t = useT();
  const isSignature = planId === "signature";
  const name = isSignature ? "confirm.signature" : "confirm.surmesure";
  const delaysKnown = CONTACT_DELAY_HOURS && (!isSignature || SIGNATURE_DELIVERY_DAYS);
  return (
    <>
      <h1 className={titleClass}>{t(`${name}.title`)}</h1>
      <section className={`${orderCardClass} mt-6`}>
        <h2 className={orderHeadingClass}>{t("confirm.next.title")}</h2>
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

/** /commande/confirmation/:orderId follows the order live: it updates by itself. */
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
    content =
      order.status === "failed" ? (
        <MessageWithLink
          textKey="error.payment_failed"
          to={CHECKOUT_PATH}
          linkKey="confirm.retry_payment"
        />
      ) : (
        <Finalising />
      );
  } else if (planId === "signature" || planId === "sur-mesure") {
    content = <DesignerNext planId={planId} />;
  } else {
    // Orders from before this flow, and printed invitations, keep their page
    return <Navigate to={`/order-confirmation/${orderId}`} replace />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F2EC] font-glacial text-[#4B4242]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[428px] flex-1 px-4 pb-16 pt-8 md:max-w-2xl lg:pt-14">
        {content}
      </main>
    </div>
  );
}

export default OrderSuccessPage;
