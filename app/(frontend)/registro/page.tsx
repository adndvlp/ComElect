import RegistroClient from "@/src/components/auth/RegistroClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Registro | MrV Jerseys",
  description: "Crea tu cuenta en MrV Jerseys",
};

export default function RegistroPage() {
  return <RegistroClient />;
}
