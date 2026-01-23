import { NextRequest, NextResponse } from "next/server";
import { stripe, formatAmountForStripe } from "@/src/lib/stripe";
import { getPayload } from "payload";
import config from "@/payload.config";

export async function POST(req: NextRequest) {
  try {
    const payload = await getPayload({ config });
    const body = await req.json();
    const { items } = body;

    if (!items || items.length === 0) {
      return NextResponse.json({ error: "No items in cart" }, { status: 400 });
    }

    // Calculate total from cart items
    const amount = items.reduce(
      (total: number, item: any) => total + item.price * item.quantity,
      0,
    );

    if (amount <= 0) {
      return NextResponse.json({ error: "Invalid amount" }, { status: 400 });
    }

    // Check if user is logged in
    const token = req.cookies.get("payload-token")?.value;
    let currentUser = null;
    let stripeCustomerId = null;

    if (token) {
      const authResult = await payload.auth({ headers: req.headers });
      currentUser = authResult.user;

      // Get or create Stripe customer for authenticated users
      if (currentUser) {
        // Check if user already has a Stripe customer ID
        if (currentUser.stripeCustomerId) {
          stripeCustomerId = currentUser.stripeCustomerId;
        } else {
          // Create new Stripe customer
          const customer = await stripe.customers.create({
            email: currentUser.email,
            name: `${currentUser.firstName || ""} ${currentUser.lastName || ""}`.trim(),
            metadata: {
              payloadUserId: currentUser.id,
            },
          });
          stripeCustomerId = customer.id;

          // Save Stripe customer ID to user
          await payload.update({
            collection: "users",
            id: currentUser.id,
            data: {
              stripeCustomerId: customer.id,
            },
          });
        }
      }
    }

    // Create payment intent with conditional payment methods
    const paymentIntentData: any = {
      amount: formatAmountForStripe(amount),
      currency: "mxn",
      metadata: {
        items: JSON.stringify(
          items.map((item: any) => ({
            id: item.id,
            quantity: item.quantity,
          })),
        ),
      },
    };

    // Authenticated users can use both card and bank transfer (SPEI)
    if (stripeCustomerId) {
      paymentIntentData.customer = stripeCustomerId;
      paymentIntentData.payment_method_types = ["card", "customer_balance"];
      paymentIntentData.payment_method_options = {
        customer_balance: {
          funding_type: "bank_transfer",
          bank_transfer: {
            type: "mx_bank_transfer",
          },
        },
      };
    } else {
      // Guest users can only use card
      paymentIntentData.payment_method_types = ["card"];
    }

    const paymentIntent = await stripe.paymentIntents.create(paymentIntentData);

    return NextResponse.json({
      clientSecret: paymentIntent.client_secret,
      amount: amount,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 },
    );
  }
}
