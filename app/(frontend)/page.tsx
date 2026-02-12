import Hero from "@/src/components/Hero";
import ProductShowcase from "@/src/components/ProductShowcase";


export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <>
      <Hero />
      <ProductShowcase />
    </>
  );
}
