import "server-only";
import { cityLine } from "@/lib/address";
import { getProduct } from "@/lib/catalog";
import { formatPrice, site } from "@/lib/site";
import { appUrl, config, isProduction } from "@/server/env";
import { countryName } from "@/server/locations";
import { escapeHtml as e, singleLine } from "@/server/security";
import type { Inquiry, Order, OrderItem } from "@/server/db/schema";

/**
 * Transactional email through Resend's HTTP API (https://resend.com).
 * Sending never throws: a failed email is logged, and the record it belongs to is already
 * safe in the database, so the customer's action still succeeds.
 */

type Mail = { to: string; subject: string; html: string; text: string; replyTo?: string };

export async function sendEmail(mail: Mail): Promise<boolean> {
  if (!config.emailEnabled()) {
    if (!isProduction) console.info(`[email skipped: RESEND_API_KEY/EMAIL_FROM not set] to=${mail.to} subject=${mail.subject}`);
    else console.error("[email] RESEND_API_KEY or EMAIL_FROM is not set; email not sent:", mail.subject);
    return false;
  }
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [mail.to],
        subject: singleLine(mail.subject),
        html: mail.html,
        text: mail.text,
        ...(mail.replyTo ? { reply_to: singleLine(mail.replyTo) } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      console.error("[email] Resend rejected the message:", response.status, await response.text());
      return false;
    }
    return true;
  } catch (error) {
    console.error("[email] send failed:", error);
    return false;
  }
}

// ---------- layout ----------

// Email clients ignore stylesheets, so everything is inline styles on tables.
const C = {
  brand: "#43B02A",
  brandDark: "#2f7d1d",
  brandSoft: "#eef8ea",
  ink: "#111418",
  muted: "#5a6169",
  line: "#e5e7eb",
  canvas: "#f3f4f6",
  amberSoft: "#fff6e0",
  amberInk: "#8a5a00",
  blueSoft: "#e8f1fd",
  blueInk: "#1d4f91",
};
const FONT = `-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif`;

type Tone = "green" | "amber" | "blue";
const toneColors: Record<Tone, [bg: string, ink: string]> = {
  green: [C.brandSoft, C.brandDark],
  amber: [C.amberSoft, C.amberInk],
  blue: [C.blueSoft, C.blueInk],
};

function badge(label: string, tone: Tone): string {
  const [bg, ink] = toneColors[tone];
  return `<span style="display:inline-block;padding:5px 12px;border-radius:999px;background:${bg};color:${ink};font-size:13px;font-weight:700">${e(label)}</span>`;
}

function layout(title: string, body: string, opts: { preheader?: string; badge?: [string, Tone] } = {}): string {
  const base = appUrl();
  const contact = site.contact;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${e(title)}</title></head>
<body style="margin:0;padding:0;background:${C.canvas};font-family:${FONT};color:${C.ink};-webkit-font-smoothing:antialiased">
${opts.preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${e(opts.preheader)}</div>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.canvas}"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid ${C.line};border-radius:16px;overflow:hidden">
<tr><td style="height:5px;background:${C.brand};font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:26px 32px 6px"><a href="${e(base)}" style="text-decoration:none"><img src="${e(base)}/brand/stn-logo-email.png" width="150" height="66" alt="${e(site.name)}" style="display:block;border:0;outline:none;width:150px;height:auto"></a></td></tr>
<tr><td style="padding:18px 32px 32px">
${opts.badge ? `<div style="margin:0 0 12px">${badge(...opts.badge)}</div>` : ""}
<h1 style="margin:0 0 18px;font-size:24px;line-height:1.3;font-weight:700;color:${C.ink}">${e(title)}</h1>
${body}
</td></tr>
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px"><tr><td align="center" style="padding:22px 24px 8px;font-size:12px;line-height:1.7;color:${C.muted}">
<strong style="color:${C.ink}">${e(site.legalName)}</strong><br>
${contact.addressLines.map((line) => e(line)).join(", ")}<br>
<a href="${e(contact.phoneHref)}" style="color:${C.muted};text-decoration:none">${e(contact.phone)}</a> · <a href="mailto:${e(contact.salesEmail)}" style="color:${C.muted};text-decoration:none">${e(contact.salesEmail)}</a><br>
<a href="${e(base)}" style="color:${C.brandDark};text-decoration:none;font-weight:600">Shop</a> · <a href="${e(base)}/contact-us" style="color:${C.brandDark};text-decoration:none;font-weight:600">Contact</a> · <a href="${e(base)}/support/privacy-policy" style="color:${C.brandDark};text-decoration:none;font-weight:600">Privacy</a>
</td></tr></table>
</td></tr></table></body></html>`;
}

const p = (html: string) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:${C.ink}">${html}</p>`;

const heading = (text: string) =>
  `<p style="margin:28px 0 10px;font-size:16px;font-weight:700;color:${C.ink}">${e(text)}</p>`;

function button(href: string, label: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 4px"><tr><td style="border-radius:999px;background:${C.ink}">
<a href="${e(href)}" style="display:inline-block;padding:13px 26px;border-radius:999px;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none">${e(label)}</a></td></tr></table>`;
}

function helpBox(): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:28px 0 0;border-top:1px solid ${C.line}"><tr><td style="padding:18px 0 0;font-size:14px;line-height:1.6;color:${C.muted}">
<strong style="color:${C.ink}">Need help with this order?</strong><br>Reply to this email or call <a href="${e(site.contact.phoneHref)}" style="color:${C.brandDark};font-weight:600;text-decoration:none">${e(site.contact.phone)}</a>. We're happy to help.</td></tr></table>`;
}

const money = (cents: number) => formatPrice(cents / 100);

/** Big "amount paid / due" panel at the top of an order email. */
function amountPanel(label: string, order: Order, sub: string, tone: Tone): string {
  const [bg, ink] = toneColors[tone];
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 8px;background:${bg};border-radius:12px"><tr><td style="padding:18px 20px">
<div style="font-size:13px;font-weight:600;color:${ink}">${e(label)}</div>
<div style="margin-top:4px;font-size:30px;line-height:1.2;font-weight:800;color:${C.ink}">${e(money(order.totalCents))} <span style="font-size:14px;font-weight:600;color:${C.muted}">${e(order.currency.toUpperCase())}</span></div>
<div style="margin-top:6px;font-size:13px;color:${C.muted}">${e(sub)}</div></td></tr></table>`;
}

function paymentDate(order: Order): string {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
    timeZoneName: "short",
  }).format(order.paidAt ?? order.createdAt);
}

/** Receipt facts: order number, date, method and the Stripe transaction ID. */
function paymentRows(order: Order): [string, string][] {
  const card = order.paymentMethod === "card";
  return [
    ["Order number", order.number],
    [card ? "Payment date" : "Order date", paymentDate(order)],
    ["Payment method", card ? "Card (Stripe)" : "Bank transfer"],
    ...(order.stripePaymentIntentId ? [["Transaction ID", order.stripePaymentIntentId] as [string, string]] : []),
    ["Amount", `${money(order.totalCents)} ${order.currency.toUpperCase()}`],
  ];
}

function paymentDetails(order: Order): string {
  const rows = paymentRows(order)
    .map(([label, value], index) => {
      const border = index === 0 ? "" : `border-top:1px solid ${C.line};`;
      const mono = label === "Transaction ID" ? "font-family:Consolas,Menlo,monospace;font-size:13px;" : "";
      return `<tr><td style="${border}padding:10px 0;font-size:14px;color:${C.muted};white-space:nowrap;vertical-align:top">${e(label)}</td>
<td align="right" style="${border}padding:10px 0 10px 16px;font-size:14px;font-weight:600;color:${C.ink};word-break:break-all;${mono}">${e(value)}</td></tr>`;
    })
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${C.line};border-radius:12px"><tr><td style="padding:4px 18px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table></td></tr></table>`;
}

/** Product photo for the items list. WebP is skipped because Outlook can't show it. */
function thumbnail(item: OrderItem): string {
  const src = getProduct(item.productSlug)?.image.src;
  const box = `width:56px;height:56px;border-radius:10px;border:1px solid ${C.line}`;
  if (src && /\.(jpe?g|png)$/i.test(src)) {
    return `<img src="${e(appUrl() + src)}" width="56" height="56" alt="" style="display:block;${box};object-fit:contain;background:#ffffff">`;
  }
  return `<div style="${box};background:${C.brandSoft};color:${C.brandDark};font-size:13px;font-weight:800;line-height:56px;text-align:center">STN</div>`;
}

function itemsTable(items: OrderItem[], order: Order): string {
  const base = appUrl();
  const rows = items
    .map(
      (item) => `<tr>
<td width="68" style="padding:14px 12px 14px 0;border-bottom:1px solid ${C.line};vertical-align:top">${thumbnail(item)}</td>
<td style="padding:14px 0;border-bottom:1px solid ${C.line};vertical-align:top">
<a href="${e(`${base}/product/${item.productSlug}`)}" style="font-size:15px;font-weight:600;line-height:1.4;color:${C.ink};text-decoration:none">${e(item.productName)}</a>
<div style="margin-top:4px;font-size:13px;color:${C.muted}">Part # ${e(item.mpn)}</div>
<div style="margin-top:2px;font-size:13px;color:${C.muted}">Qty ${item.quantity} × ${e(money(item.unitPriceCents))}</div></td>
<td align="right" style="padding:14px 0 14px 12px;border-bottom:1px solid ${C.line};vertical-align:top;white-space:nowrap;font-size:15px;font-weight:600">${e(money(item.lineTotalCents))}</td></tr>`,
    )
    .join("");
  const total = (label: string, value: string, strong = false) =>
    `<tr><td colspan="2" style="padding:${strong ? "12px" : "6px"} 0 0;font-size:${strong ? "17px" : "14px"};${strong ? "font-weight:800" : `color:${C.muted}`}">${e(label)}</td>
<td align="right" style="padding:${strong ? "12px" : "6px"} 0 0;font-size:${strong ? "17px" : "14px"};${strong ? "font-weight:800" : `color:${C.muted}`};white-space:nowrap">${e(value)}</td></tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}
<tr><td colspan="3" style="height:8px;font-size:0;line-height:0">&nbsp;</td></tr>
${total("Subtotal", money(order.subtotalCents))}
${total("Shipping", order.shippingCents === 0 ? "Free" : money(order.shippingCents))}
${total("Total", money(order.totalCents), true)}</table>`;
}

function addressCard(title: string, html: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.canvas};border-radius:12px"><tr><td style="padding:16px 18px;font-size:14px;line-height:1.6;color:${C.ink}">
<div style="margin-bottom:4px;font-size:13px;font-weight:700;color:${C.muted}">${e(title)}</div>${html}</td></tr></table>`;
}

function addressBlock(order: Order): string {
  return [
    `${order.firstName} ${order.lastName}`,
    order.company,
    order.address1,
    order.address2,
    cityLine(order),
    countryName(order.country),
  ]
    .filter(Boolean)
    .map((line) => e(line))
    .join("<br>");
}

function itemsText(items: OrderItem[], order: Order): string {
  return [
    ...items.map((item) => `- ${item.productName} (${item.mpn}) x ${item.quantity} @ ${money(item.unitPriceCents)}: ${money(item.lineTotalCents)}`),
    `Subtotal: ${money(order.subtotalCents)}`,
    `Shipping: ${order.shippingCents === 0 ? "Free" : money(order.shippingCents)}`,
    `Total: ${money(order.totalCents)}`,
  ].join("\n");
}

function paymentText(order: Order): string {
  return paymentRows(order)
    .map(([label, value]) => `${label}: ${value}`)
    .join("\n");
}

// ---------- order emails ----------

export async function sendOrderEmails(order: Order, items: OrderItem[], accessUrl: string | null) {
  const bank = order.status === "awaiting_bank_transfer";
  const bankInstructions = config.bankTransferInstructions();

  const customerIntro = bank
    ? `Thanks for your order. Please pay by bank transfer using the details below and include your order number <strong>${e(order.number)}</strong> as the payment reference. We'll ship as soon as the payment arrives.`
    : `Thanks for shopping with us. Your payment went through and we're getting your items ready to ship.`;

  const customerHtml = layout(
    bank ? `Thanks for your order, ${order.firstName}` : `Thank you, ${order.firstName}!`,
    p(customerIntro) +
      (bank
        ? amountPanel("Amount due", order, `Order ${order.number} · Pay by bank transfer`, "amber") +
          (bankInstructions
            ? heading("Bank transfer details") +
              `<div style="white-space:pre-wrap;background:${C.canvas};border-radius:12px;padding:16px 18px;font-size:14px;line-height:1.6">${e(bankInstructions)}</div>`
            : "")
        : amountPanel("Amount paid", order, `${paymentDate(order)} · Card (Stripe)`, "green")) +
      heading("Order summary") +
      itemsTable(items, order) +
      heading("Payment details") +
      paymentDetails(order) +
      heading("Delivery") +
      addressCard("Shipping to", addressBlock(order)) +
      p(`<span style="display:block;margin-top:10px;font-size:13px;color:${C.muted}">${e(site.shipping.estimate)}. We'll email you the tracking number when it ships.</span>`) +
      button(accessUrl ?? appUrl(), accessUrl ? "View your order" : "Continue shopping") +
      helpBox(),
    {
      preheader: bank
        ? `Order ${order.number}: please pay ${money(order.totalCents)} by bank transfer.`
        : `We received your payment of ${money(order.totalCents)} for order ${order.number}.`,
      badge: bank ? ["Awaiting payment", "amber"] : ["Payment Successful", "green"],
    },
  );

  await sendEmail({
    to: order.email,
    replyTo: site.contact.salesEmail,
    subject: bank ? `Your ${site.name} order ${order.number}` : `Receipt for your ${site.name} order ${order.number}`,
    html: customerHtml,
    text: `Hi ${order.firstName},\n\n${bank ? `Please pay by bank transfer using reference ${order.number}.\n\n${bankInstructions ?? ""}` : `Your payment was received.\n\n${paymentText(order)}`}\n\n${itemsText(items, order)}\n\n${accessUrl ?? ""}`,
  });

  const adminUrl = `${appUrl()}/admin/orders/${order.id}`;
  await sendEmail({
    to: config.notifyEmail(),
    replyTo: order.email,
    subject: `New order ${order.number} · ${formatPrice(order.totalCents / 100)} · ${bank ? "awaiting bank transfer" : "PAID"}`,
    html: layout(
      `New order ${order.number}`,
      amountPanel(bank ? "Awaiting bank transfer" : "Paid by card", order, paymentDate(order), bank ? "amber" : "green") +
        heading("Customer") +
        addressCard(
          "Contact",
          `${e(order.firstName)} ${e(order.lastName)}<br><a href="mailto:${e(order.email)}" style="color:${C.brandDark};text-decoration:none">${e(order.email)}</a><br>${e(order.phone)}`,
        ) +
        `<div style="height:10px"></div>` +
        addressCard("Ship to", addressBlock(order)) +
        (order.notes ? heading("Customer notes") + p(e(order.notes)) : "") +
        heading("Items") +
        itemsTable(items, order) +
        heading("Payment details") +
        paymentDetails(order) +
        button(adminUrl, "Open in admin"),
      { preheader: `${order.firstName} ${order.lastName} · ${money(order.totalCents)}`, badge: bank ? ["Awaiting payment", "amber"] : ["Paid", "green"] },
    ),
    text: `New order ${order.number}\n${order.firstName} ${order.lastName} <${order.email}> ${order.phone}\n\n${paymentText(order)}\n\n${itemsText(items, order)}\n\n${adminUrl}`,
  });
}

export async function sendShippedEmail(order: Order) {
  const tracking = order.trackingNumber ? `${order.carrier ? `${order.carrier}: ` : ""}${order.trackingNumber}` : null;
  await sendEmail({
    to: order.email,
    replyTo: site.contact.salesEmail,
    subject: `Your order ${order.number} has shipped`,
    html: layout(
      `Your order is on its way`,
      p(`Hi ${e(order.firstName)}, good news: order <strong>${e(order.number)}</strong> has shipped.`) +
        (tracking ? addressCard("Tracking number", `<span style="font-size:16px;font-weight:700">${e(tracking)}</span>`) : "") +
        `<div style="height:10px"></div>` +
        addressCard("Shipping to", addressBlock(order)) +
        helpBox(),
      { preheader: tracking ? `Tracking: ${tracking}` : `Order ${order.number} has shipped.`, badge: ["Shipped", "blue"] },
    ),
    text: `Hi ${order.firstName},\n\nYour order ${order.number} has shipped.${tracking ? `\nTracking: ${tracking}` : ""}`,
  });
}

// ---------- inquiries ----------

const inquiryLabel: Record<Inquiry["kind"], string> = {
  contact: "Contact message",
  quote: "Quote request",
  part: "Part request",
};

export async function sendInquiryNotification(inquiry: Inquiry) {
  const label = inquiryLabel[inquiry.kind];
  const rows: [string, string | null][] = [
    ["Name", inquiry.name],
    [inquiry.email.includes("@") ? "Email" : "Phone", inquiry.email],
    ["Part number", inquiry.partNumber],
    ["Quantity", inquiry.quantity?.toString() ?? null],
    ["Target price (each)", inquiry.targetPriceCents != null ? formatPrice(inquiry.targetPriceCents / 100) : null],
  ];
  const present = rows.filter((row): row is [string, string] => Boolean(row[1]));

  await sendEmail({
    to: config.notifyEmail(),
    ...(inquiry.email.includes("@") ? { replyTo: inquiry.email } : {}),
    subject: `${label} from ${inquiry.name}${inquiry.partNumber ? ` · ${inquiry.partNumber}` : ""}`,
    html: layout(
      label,
      present.map(([k, v]) => p(`<strong>${e(k)}:</strong> ${e(v)}`)).join("") +
        (inquiry.message ? `<div style="white-space:pre-wrap;background:#f4f5f7;border-radius:8px;padding:14px;font-size:15px">${e(inquiry.message)}</div>` : "") +
        p(inquiry.email.includes("@") ? `<br>Reply to this email to answer ${e(inquiry.name)} directly.` : `<br>Call or text ${e(inquiry.name)} on the number above.`),
    ),
    text: `${label}\n\n${present.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${inquiry.message ?? ""}`,
  });
}

// ---------- accounts ----------

export async function sendPasswordResetEmail(to: string, name: string, resetUrl: string) {
  await sendEmail({
    to,
    subject: `Reset your ${site.name} password`,
    html: layout(
      "Reset your password",
      p(`Hi ${e(name)},`) +
        p("We received a request to reset your password. This link works once and expires in 1 hour.") +
        p(`<a href="${e(resetUrl)}" style="display:inline-block;background:#121417;color:#fff;padding:12px 20px;border-radius:999px;text-decoration:none">Choose a new password</a>`) +
        p("If you didn't ask for this, you can ignore this email. Your password won't change."),
    ),
    text: `Hi ${name},\n\nReset your password (link expires in 1 hour):\n${resetUrl}\n\nIf you didn't ask for this, ignore this email.`,
  });
}

// ---------- store admin team ----------

export async function sendStaffInviteEmail(invite: { to: string; inviterName: string; roleLabel: string; acceptUrl: string; expiresHours: number }): Promise<boolean> {
  const { to, inviterName, roleLabel, acceptUrl, expiresHours } = invite;
  return sendEmail({
    to,
    subject: `${inviterName} invited you to the ${site.name} store admin`,
    html: layout(
      "You're invited to the store admin",
      p(`${e(inviterName)} invited you to join the ${e(site.name)} team as <strong>${e(roleLabel)}</strong>.`) +
        p(`<a href="${e(acceptUrl)}" style="display:inline-block;background:#121417;color:#fff;padding:12px 20px;border-radius:999px;text-decoration:none">Accept invitation</a>`) +
        p(`This link works once and expires in ${expiresHours} hours. If you weren't expecting this, you can ignore this email.`),
    ),
    text: `${inviterName} invited you to join the ${site.name} team as ${roleLabel}.\n\nAccept the invitation (link expires in ${expiresHours} hours):\n${acceptUrl}\n\nIf you weren't expecting this, ignore this email.`,
  });
}
