export const revalidate = false;

import Hero from "@/src/components/Hero";
import ProductShowcase from "@/src/components/ProductShowcase";

export default function Home() {
  return (
    <>
      <Hero />
      <ProductShowcase />
    </>
  );
}
