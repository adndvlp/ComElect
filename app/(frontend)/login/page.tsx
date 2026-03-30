export const revalidate = false;

import LoginClient from "@/src/components/auth/LoginClient";

export const metadata = {
  title: "Iniciar Sesión | MrV Jerseys",
  description: "Accede a tu cuenta de MrV Jerseys",
};

export default function LoginPage() {
  return <LoginClient />;
}
