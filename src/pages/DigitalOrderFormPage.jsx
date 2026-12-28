import React from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import SiteHeader from "../components/navigation/SiteHeader";
import { isEssentielV2Enabled } from "../config/featureFlags";
import { DIGITAL_PACKS } from "../data/digital/orderAddons";
import { useT } from "../i18n/useT";
import { PLAN_PARAM, resolvePlanId, withPlan } from "../utils/orderPlan";
import { DIGITAL_PRODUCTS } from "./DigitalProductDetailPage";

/**
 * Essentiel order form: /invitations-digital/:slug/commander?plan=essentiel
 * KAN-6 creates the route; the form and the extras are built in KAN-7.
 */
function DigitalOrderFormPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const t = useT();

  const product = Object.values(DIGITAL_PRODUCTS).find((p) => p.slug === slug);
  const planId = resolvePlanId(searchParams.get(PLAN_PARAM));
  const plan = DIGITAL_PACKS[planId];

  if (!product) return <Navigate to="/invitations-digital" replace />;

  const previewPath = `/invitations-digital/${product.slug}`;
  if (!isEssentielV2Enabled()) return <Navigate to={previewPath} replace />;
  // Signature and Sur Mesure keep their own ordering flow
  if (plan.flowType !== "self_serve") {
    return <Navigate to={withPlan(previewPath, planId)} replace />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-white font-glacial text-lw-text">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[428px] flex-1 px-4 py-10 md:max-w-3xl lg:max-w-6xl lg:px-8">
        <h1 className="font-lora text-[26px] font-medium leading-9 text-[#4B4242]">
          {t("order.title")}
        </h1>
        <p className="mt-3 text-[16px] leading-6 text-[#78716C]">
          {t("order.summary.template")} : <strong>{product.name}</strong>
        </p>
        <p className="mt-1 text-[16px] leading-6 text-[#78716C]">
          {t("preview.plan_reminder", { price: plan.price })}
        </p>
        <Link
          to={withPlan(previewPath, planId)}
          className="mt-6 inline-block text-[14px] text-[#4B4242] underline underline-offset-4"
        >
          {t("order.back_to_preview")}
        </Link>
      </main>
    </div>
  );
}

export default DigitalOrderFormPage;
