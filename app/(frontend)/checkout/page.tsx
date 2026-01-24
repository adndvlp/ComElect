import CheckoutClient from "@/src/components/checkout/CheckoutClient";

export const metadata = {
  title: "Checkout | MrV Jerseys",
  description: "Completa tu compra de forma segura",
};

export const dynamic = 'force-dynamic';

export default function CheckoutPage() {
  return <CheckoutClient />;
}
