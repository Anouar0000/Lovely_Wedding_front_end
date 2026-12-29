/** Flouci REST client + webhook signature check (https://docs.flouci.com). */
const { createHmac, timingSafeEqual } = require("crypto");

const API = "https://developers.flouci.com/api/v2";

/** @param {() => { publicKey: string, privateKey: string }} getKeys */
function createFlouciClient(getKeys) {
  const headers = () => {
    const { publicKey, privateKey } = getKeys();
    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${publicKey}:${privateKey}`,
    };
  };

  return {
    async generatePayment({ amountMillimes, orderId, successLink, failLink, webhookUrl }) {
      const response = await fetch(`${API}/generate_payment`, {
        method: "POST",
        headers: headers(),
        body: JSON.stringify({
          amount: String(amountMillimes),
          accept_card: true,
          session_timeout_secs: 1200,
          success_link: successLink,
          fail_link: failLink,
          webhook: webhookUrl,
          webhook_version: 2,
          developer_tracking_id: orderId,
        }),
      });
      const { result } = await response.json();
      if (!response.ok || !result?.success || !result.link || !result.payment_id) {
        throw new Error(`Flouci generate_payment failed: ${result?.message || response.status}`);
      }
      return { paymentId: result.payment_id, link: result.link };
    },

    /** null when Flouci doesn't know this payment. */
    async verifyPayment(paymentId) {
      const response = await fetch(`${API}/verify_payment/${encodeURIComponent(paymentId)}`, {
        headers: headers(),
      });
      if (response.status === 404) return null;
      const { success, result } = await response.json();
      if (result?.status === 404) return null;
      if (!response.ok || !success || !result) {
        throw new Error(`Flouci verify_payment failed: ${response.status}`);
      }
      return {
        status: result.status,
        amountMillimes: Number(result.amount),
        orderId: result.developer_tracking_id || null,
      };
    },
  };
}

/**
 * X-Flouci-Signature: "t=<unix>,v1=<hex hmac-sha256>" over "<t>.<raw body>".
 * Old timestamps are accepted on purpose: Flouci retries a webhook for about
 * half an hour, and replaying one is harmless (the payment is checked again
 * with Flouci and settling is idempotent).
 */
function isValidSignature(rawBody, header, privateKey) {
  const parts = Object.fromEntries(
    String(header || "")
      .split(",")
      .map((part) => part.trim().split("="))
  );
  if (!parts.t || !/^[0-9a-f]{64}$/i.test(parts.v1 || "") || !privateKey) return false;
  const expected = createHmac("sha256", privateKey)
    .update(`${parts.t}.`)
    .update(rawBody)
    .digest();
  return timingSafeEqual(expected, Buffer.from(parts.v1, "hex"));
}

module.exports = { createFlouciClient, isValidSignature };
