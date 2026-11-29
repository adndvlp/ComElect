export const revalidate = false;

import { Suspense } from "react";
import CheckoutSuccessClient from "@/src/components/checkout/CheckoutSuccessClient";

export const metadata = {
  title: "Estado del pedido | MrV Jerseys",
  description: "Consulta el estado del pago de tu pedido",
};

function SuccessContent() {
  return <CheckoutSuccessClient />;
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          Cargando...
        </div>
      }
    >
      <SuccessContent />
    </Suspense>
  );
}
