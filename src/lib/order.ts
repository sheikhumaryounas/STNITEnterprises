/**
 * Order constants shared by the browser and the server. Orders themselves live in the
 * database (src/server/orders.ts); nothing personal is stored in the browser.
 */

export type PaymentMethodId = "card" | "bank";

export const paymentMethods: { id: PaymentMethodId; label: string; note: string }[] = [
  {
    id: "card",
    label: "Credit or debit card",
    note: "You'll pay on Stripe's secure checkout page (cards, Apple Pay, Google Pay). We never see or store your card details.",
  },
  {
    id: "bank",
    label: "Bank transfer",
    note: "We'll email our bank details with your order number. Your order ships once the payment arrives.",
  },
];

export type OrderStatus =
  | "pending_payment"
  | "awaiting_bank_transfer"
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export const orderStatusLabel: Record<OrderStatus, string> = {
  pending_payment: "Awaiting payment",
  awaiting_bank_transfer: "Awaiting bank transfer",
  paid: "Paid",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};
