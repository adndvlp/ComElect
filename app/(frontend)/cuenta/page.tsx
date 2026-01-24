import CuentaClient from "@/src/components/account/CuentaClient";

export const metadata = {
  title: "Mi Cuenta | MrV Jerseys",
  description: "Gestiona tu cuenta y pedidos",
};

export const dynamic = 'force-dynamic';

export default function CuentaPage() {
  return <CuentaClient />;
}
