import RegistroClient from "@/src/components/auth/RegistroClient";

export const metadata = {
  title: "Registro | MrV Jerseys",
  description: "Crea tu cuenta en MrV Jerseys",
};

export const dynamic = 'force-dynamic';

export default function RegistroPage() {
  return <RegistroClient />;
}
