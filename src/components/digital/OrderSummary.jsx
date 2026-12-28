import React from "react";
import { DIGITAL_PACKS } from "../../data/digital/orderAddons";
import { useT } from "../../i18n/useT";

export const orderCardClass = "min-w-0 rounded-[16px] bg-white p-5 lg:p-7";
export const orderHeadingClass = "font-lora text-[22px] font-medium leading-8";
export const orderSubmitClass =
  "h-[48px] items-center justify-center rounded-full bg-lw-primary px-6 text-[16px] font-bold text-white transition-colors hover:bg-lw-primaryHover disabled:opacity-60";

export function Skeleton({ className }) {
  return (
    <span
      aria-hidden
      className={`block animate-pulse rounded bg-[#E8E0D8] motion-reduce:animate-none ${className}`}
    />
  );
}

/** Pack price + selected extras; null while prices are loading. */
export function orderTotal(pricing, planId, extraIds) {
  if (!pricing) return null;
  return extraIds.reduce((sum, id) => sum + pricing.extras[id].price, pricing.packs[planId].price);
}

/** "Your order" card, shared by the order form and the checkout. */
function OrderSummary({ productName, planId, extraIds, pricing, action, children, className = "" }) {
  const t = useT();
  const money = (amount) => t("order.price", { amount });
  return (
    <aside className={`${orderCardClass} ${className}`}>
      <div className="flex items-baseline justify-between gap-4">
        <h2 className={orderHeadingClass}>{t("order.summary.title")}</h2>
        {action}
      </div>
      <dl className="mt-4 space-y-3 text-[16px] leading-6">
        <div className="flex justify-between gap-4">
          <dt className="text-[#78716C]">{t("order.summary.template")}</dt>
          <dd className="text-right font-bold">{productName}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-[#78716C]">{t("order.summary.plan")}</dt>
          <dd className="text-right font-bold">
            {DIGITAL_PACKS[planId].label}
            {pricing ? ` · ${money(pricing.packs[planId].price)}` : null}
          </dd>
        </div>
        {pricing && extraIds.length ? (
          <div>
            <dt className="text-[#78716C]">{t("order.summary.extras")}</dt>
            {extraIds.map((id) => (
              <dd key={id} className="mt-1 flex justify-between gap-4">
                <span>{t(`extra.${id}.name`)}</span>
                <span className="shrink-0">{money(pricing.extras[id].price)}</span>
              </dd>
            ))}
          </div>
        ) : null}
        <div className="flex items-center justify-between gap-4 border-t border-[#E8E0D8] pt-3">
          <dt className="font-bold">{t("order.summary.total")}</dt>
          <dd className="text-[20px] font-bold">
            {pricing ? (
              money(orderTotal(pricing, planId, extraIds))
            ) : (
              <Skeleton className="h-6 w-16" />
            )}
          </dd>
        </div>
      </dl>
      {children}
    </aside>
  );
}

export default OrderSummary;
