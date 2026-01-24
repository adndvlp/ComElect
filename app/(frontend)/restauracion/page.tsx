import RestauracionClient from "@/src/components/restauracion/RestauracionClient";

export const dynamic = 'force-dynamic';

export const metadata = {
  title: "Servicio de Restauración | MrV Jerseys",
  description:
    "Restauramos tu jersey favorito con calidad profesional. Solicita tu presupuesto ahora.",
};

async function getRestauracionData() {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/api/globals/restauracion-page`,
      {
        next: { revalidate: 60 },
      },
    );

    if (!res.ok) {
      console.error("Failed to fetch restauracion data");
      return null;
    }

    return await res.json();
  } catch (error) {
    console.error("Error fetching restauracion data:", error);
    return null;
  }
}

export default async function RestauracionPage() {
  const data = await getRestauracionData();

  return <RestauracionClient restauracionData={data} />;
}
