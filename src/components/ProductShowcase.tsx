"use client";

import { useState, useEffect } from "react";
import ProductShowcaseClient from "./ProductShowcaseClient";
import type { Product } from "@/payload-types";

export default function ProductShowcase() {
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    fetch(
      "/api/products?where[isActive][equals]=true&where[isFeatured][equals]=true&limit=6&sort=sortOrder&depth=1",
    )
      .then((r) => r.json())
      .then((data) => setProducts(data.docs || []))
      .catch(() => {});
  }, []);

  return <ProductShowcaseClient products={products} />;
}
