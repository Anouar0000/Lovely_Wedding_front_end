/** Confirmation e-mail: invitation link + receipt, in the language of the order. */
const COPY = {
  fr: {
    subject: "Votre invitation est en ligne 💌",
    hello: (name) => `Bonjour ${name},`,
    intro: "C'est officiel ! Votre invitation est en ligne. Voici son lien, à partager avec vos invités :",
    cta: "Voir mon invitation",
    receipt: "Votre reçu",
    order: "Commande",
    total: "Total payé",
    help: "Une erreur ? Répondez à cet e-mail, nous vous aiderons.",
    receivedSubject: "Votre commande est confirmée 💌",
    receivedIntro:
      "Merci ! Votre paiement est bien reçu. Votre designer vous contacte très vite sur WhatsApp pour créer votre invitation ensemble.",
  },
  en: {
    subject: "Your invitation is online 💌",
    hello: (name) => `Hello ${name},`,
    intro: "It's official! Your invitation is online. Here is the link to share with your guests:",
    cta: "View my invitation",
    receipt: "Your receipt",
    order: "Order",
    total: "Total paid",
    help: "Spotted a mistake? Reply to this email and we'll help.",
    receivedSubject: "Your order is confirmed 💌",
    receivedIntro:
      "Thank you! Your payment has been received. Your designer will contact you on WhatsApp very soon to create your invitation together.",
  },
};

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ESCAPES[c]);

function confirmationEmail({ orderId, order, inviteUrl }) {
  const copy = COPY[order.locale] || COPY.fr;
  const money = (amount) => `${amount} ${order.totals.currency}`;
  const rows = order.items.map((item) => [item.title, money(item.unitPrice)]);
  const total = money(order.totals.subtotal);
  const hello = copy.hello(order.customer.fullName);

  // Without a link: Signature / Sur Mesure, paid and waiting for the designer
  const intro = inviteUrl ? copy.intro : copy.receivedIntro;
  const textBody = [
    hello,
    "",
    intro,
    ...(inviteUrl ? [inviteUrl] : []),
    "",
    `${copy.receipt} — ${copy.order} ${orderId}`,
    ...rows.map(([title, price]) => `${title} : ${price}`),
    `${copy.total} : ${total}`,
    "",
    copy.help,
    "",
    "Lovely Invitations",
  ].join("\n");

  const cell = "padding:8px 0;border-top:1px solid #E8E0D8";
  const row = ([title, price], bold) =>
    `<tr style="${bold ? "font-weight:bold" : ""}"><td style="${cell}">${escapeHtml(title)}</td>` +
    `<td align="right" style="${cell}">${escapeHtml(price)}</td></tr>`;

  const html = `<div style="background:#F7F2EC;padding:24px 12px;font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:#4B4242">
<div style="max-width:520px;margin:0 auto;background:#fff;border-radius:16px;padding:28px 24px">
<p style="margin:0 0 16px">${escapeHtml(hello)}</p>
<p style="margin:0 0 20px">${escapeHtml(intro)}</p>
${inviteUrl ? `<p style="margin:0 0 12px"><a href="${escapeHtml(inviteUrl)}" style="display:inline-block;background:#A1092B;color:#fff;text-decoration:none;font-weight:bold;border-radius:999px;padding:12px 24px">${escapeHtml(copy.cta)}</a></p>
<p style="margin:0 0 28px;font-size:14px;word-break:break-all">${escapeHtml(inviteUrl)}</p>` : ""}
<h2 style="margin:0 0 4px;font-size:18px">${escapeHtml(copy.receipt)}</h2>
<p style="margin:0 0 12px;font-size:14px;color:#78716C">${escapeHtml(copy.order)} ${escapeHtml(orderId)}</p>
<table width="100%" cellspacing="0" cellpadding="0" style="font-size:14px">${rows.map((r) => row(r)).join("")}${row([copy.total, total], true)}</table>
<p style="margin:24px 0 0">${escapeHtml(copy.help)}</p>
</div></div>`;

  const subject = inviteUrl ? copy.subject : copy.receivedSubject;
  return { to: [order.customer.email], message: { subject, text: textBody, html } };
}

module.exports = { confirmationEmail };
