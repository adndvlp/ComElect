export const revalidate = false;

import { Suspense } from "react";
import CatalogClient from "@/src/components/catalog/CatalogClient";

export const metadata = {
  title: "Catálogo de Jerseys | MrV Jerseys",
  description:
    "Explora nuestra colección completa de jerseys de fútbol auténticos y restaurados",
};

export default function CatalogPage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            minHeight: "60vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <p style={{ color: "#aaa", fontSize: "1.2rem" }}>
            Cargando productos...
          </p>
        </div>
      }
    >
      <CatalogClient />
    </Suspense>
  );
}
