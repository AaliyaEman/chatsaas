import Stripe from "stripe";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";

// CRITICAL: raw body needed for signature verification
export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.text();
  const sig = headers().get("stripe-signature")!;

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid webhook signature" },
      { status: 400 }
    );
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const stripeSub = await stripe.subscriptions.retrieve(
        session.subscription as string
      );
      // current_period_end is on the subscription item in Stripe v17+
      const periodEnd = (stripeSub.items.data[0] as Stripe.SubscriptionItem & { current_period_end?: number }).current_period_end
        ?? stripeSub.billing_cycle_anchor;
      await prisma.subscription.upsert({
        where: { userId: session.metadata!.userId },
        create: {
          userId: session.metadata!.userId,
          stripeCustomerId: session.customer as string,
          stripeSubscriptionId: stripeSub.id,
          stripePriceId: stripeSub.items.data[0].price.id,
          stripeCurrentPeriodEnd: new Date(periodEnd * 1000),
          plan: "pro",
          status: "active",
        },
        update: {
          stripeCustomerId: session.customer as string,
          stripeSubscriptionId: stripeSub.id,
          stripePriceId: stripeSub.items.data[0].price.id,
          stripeCurrentPeriodEnd: new Date(periodEnd * 1000),
          plan: "pro",
          status: "active",
        },
      });
      break;
    }

    case "invoice.payment_succeeded": {
      const invoice = event.data.object as Stripe.Invoice;
      // In Stripe v17+, subscription reference moved to invoice.parent.subscription_details
      const subscriptionId =
        (invoice as unknown as { subscription?: string | null }).subscription ||
        (invoice.parent as Stripe.Invoice.Parent & { subscription_details?: { subscription?: string } })?.subscription_details?.subscription;

      if (!subscriptionId) break;

      const stripeSub = await stripe.subscriptions.retrieve(subscriptionId as string);
      const periodEnd = (stripeSub.items.data[0] as Stripe.SubscriptionItem & { current_period_end?: number }).current_period_end
        ?? stripeSub.billing_cycle_anchor;
      await prisma.subscription.update({
        where: { stripeSubscriptionId: stripeSub.id },
        data: {
          stripeCurrentPeriodEnd: new Date(periodEnd * 1000),
          status: "active",
          plan: "pro",
        },
      });
      break;
    }

    case "customer.subscription.deleted": {
      const stripeSub = event.data.object as Stripe.Subscription;
      await prisma.subscription.update({
        where: { stripeSubscriptionId: stripeSub.id },
        data: { plan: "free", status: "canceled" },
      });
      break;
    }
  }

  return NextResponse.json({ received: true });
}
