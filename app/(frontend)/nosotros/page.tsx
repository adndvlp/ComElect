export const revalidate = false;

import { Metadata } from "next";
import AboutClient from "@/src/components/about/AboutClient";

export const metadata: Metadata = {
  title: "Nosotros - MR.V",
  description:
    "Conoce nuestra historia, misión y el equipo detrás de MR.V. Más que jerseys, creamos experiencias que conectan pasiones.",
};

export default function AboutPage() {
  return <AboutClient />;
}
