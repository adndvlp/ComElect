"use client";

import { useParams } from "next/navigation";
import { useState, useEffect } from "react";
import ProductDetail from "@/src/components/products/ProductDetail";
import type { Product } from "@/payload-types";

export default function ProductPageClient() {
  const { slug } = useParams<{ slug: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    fetch(
      `/api/products?where[slug][equals]=${encodeURIComponent(slug)}&limit=1&depth=2`,
    )
      .then((r) => r.json())
      .then((data) => {
        if (data.docs?.length > 0) {
          setProduct(data.docs[0]);
        } else {
          setNotFound(true);
        }
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div
        style={{
          minHeight: "60vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <p style={{ color: "#aaa", fontSize: "1.2rem" }}>
          Cargando producto...
        </p>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div
        style={{
          minHeight: "60vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <p style={{ color: "#aaa", fontSize: "1.2rem" }}>
          Producto no encontrado.
        </p>
      </div>
    );
  }

  return <ProductDetail product={product} />;
}
