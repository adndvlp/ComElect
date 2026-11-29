import { Suspense } from "react";
import { getPayload } from "payload";
import config from "@payload-config";
import CatalogClient from "@/src/components/catalog/CatalogClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Catalogo de Jerseys | MrV Jerseys",
  description:
    "Explora nuestra coleccion completa de jerseys de futbol autenticos y restaurados",
};

async function CatalogContent() {
  const payload = await getPayload({ config });

  const [productsData, categoriesData] = await Promise.all([
    payload.find({
      collection: "products",
      overrideAccess: false,
      where: { isActive: { equals: true } },
      limit: 50,
      sort: "-createdAt",
      depth: 1,
    }),
    payload.find({
      collection: "categories",
      overrideAccess: false,
      limit: 100,
      sort: "name",
    }),
  ]);

  return (
    <CatalogClient
      initialProducts={productsData.docs}
      initialCategories={categoriesData.docs}
    />
  );
}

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
      <CatalogContent />
    </Suspense>
  );
}
