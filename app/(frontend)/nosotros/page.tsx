import { Metadata } from "next";
import { getPayload } from "payload";
import config from "@payload-config";
import AboutClient from "@/src/components/about/AboutClient";

export const metadata: Metadata = {
  title: "Nosotros - MR.V",
  description:
    "Conoce nuestra historia, mision y el equipo detras de MR.V. Mas que jerseys, creamos experiencias que conectan pasiones.",
};

export default async function AboutPage() {
  const payload = await getPayload({ config });
  const data = await payload.findGlobal({
    slug: "about-page",
  });

  return (
    <AboutClient
      data={
        data as unknown as React.ComponentProps<typeof AboutClient>["data"]
      }
    />
  );
}
