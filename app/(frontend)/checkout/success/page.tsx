import { Suspense } from "react";
import CheckoutSuccessClient from "@/src/components/checkout/CheckoutSuccessClient";

export const dynamic = 'force-dynamic';

export const metadata = {
  title: "Compra Exitosa | MrV Jerseys",
  description: "Tu pedido ha sido procesado exitosamente",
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
