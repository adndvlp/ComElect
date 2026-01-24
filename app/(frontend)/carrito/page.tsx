import CartClient from "@/src/components/cart/CartClient";

export const metadata = {
  title: "Carrito de Compras | MrV Jerseys",
  description: "Revisa tu carrito de compras y procede al pago",
};

export const dynamic = 'force-dynamic';

export default function CartPage() {
  return <CartClient />;
}
