export const revalidate = false;

import RastrearPedidoClient from "@/src/components/orders/RastrearPedidoClient";

export const metadata = {
  title: "Rastrear Pedido | MrV Jerseys",
  description: "Consulta el estado de tu pedido",
};

export default function RastrearPedidoPage() {
  return <RastrearPedidoClient />;
}
