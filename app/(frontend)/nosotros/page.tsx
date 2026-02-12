import { Metadata } from "next";
import AboutClient from "@/src/components/about/AboutClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Nosotros - MR.V",
  description:
    "Conoce nuestra historia, misión y el equipo detrás de MR.V. Más que jerseys, creamos experiencias que conectan pasiones.",
};

async function getAboutData() {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/api/globals/about-page`,
      {
        next: { revalidate: 60 },
      },
    );

    if (!res.ok) {
      throw new Error("Failed to fetch about data");
    }

    return await res.json();
  } catch (error) {
    console.error("Error fetching about data:", error);
    // Return default data if fetch fails
    return {
      hero: {
        title: "Nuestra Historia",
        subtitle: "Más que jerseys, creamos experiencias que conectan pasiones",
      },
      story: {
        title: "¿Quiénes Somos?",
        content: {
          root: {
            children: [
              {
                children: [
                  {
                    text: "MR.V nace de la pasión por el fútbol y el deseo de crear algo único. Somos más que una tienda de jerseys, somos una comunidad de aficionados que entiende el valor de cada camiseta.",
                  },
                ],
                type: "paragraph",
              },
            ],
          },
        },
      },
      mission: {
        title: "Nuestra Misión",
        description:
          "Proporcionar jerseys de la más alta calidad a precios justos, manteniendo la autenticidad y pasión por el deporte.",
        icon: "heart",
      },
      vision: {
        title: "Nuestra Visión",
        description:
          "Ser la primera opción en México para los amantes del fútbol que buscan autenticidad, calidad y servicio excepcional.",
        icon: "eye",
      },
      values: [
        {
          title: "Autenticidad",
          description:
            "Cada jersey es 100% auténtico. Garantizamos la calidad en cada producto.",
          icon: "shield",
        },
        {
          title: "Pasión",
          description:
            "Amamos el fútbol tanto como tú. Nuestra pasión se refleja en cada detalle.",
          icon: "fire",
        },
        {
          title: "Compromiso",
          description:
            "Tu satisfacción es nuestra prioridad. Trabajamos para superarla siempre.",
          icon: "check",
        },
      ],
      stats: [
        { number: "5000+", label: "Clientes Satisfechos" },
        { number: "15000+", label: "Jerseys Vendidos" },
        { number: "100%", label: "Autenticidad Garantizada" },
        { number: "24/48h", label: "Tiempo de Envío" },
      ],
      cta: {
        title: "¿Listo para unirte?",
        description: "Explora nuestra colección de jerseys premium",
        buttonText: "Ver Productos",
        buttonLink: "/productos",
      },
    };
  }
}

export default async function AboutPage() {
  const data = await getAboutData();

  return <AboutClient data={data} />;
}
