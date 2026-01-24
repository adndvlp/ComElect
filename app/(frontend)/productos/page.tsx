import { getPayload } from "payload";
import config from "@payload-config";
import CatalogClient from "@/src/components/catalog/CatalogClient";
import type { Product, Category } from "@/payload-types";

export const dynamicParams = true;
export const revalidate = 60;

export const metadata = {
  title: "Catálogo de Jerseys | MrV Jerseys",
  description:
    "Explora nuestra colección completa de jerseys de fútbol auténticos y restaurados",
};

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; search?: string; sort?: string }>;
}) {
  const payload = await getPayload({ config });
  const params = await searchParams;

  // Fetch all categories for filters
  const categoriesData = await payload.find({
    collection: "categories",
    limit: 100,
    sort: "order",
  });

  // Build product query based on filters
  const where: any = {
    isActive: {
      equals: true,
    },
  };

  if (params.category) {
    where.category = {
      equals: params.category,
    };
  }

  if (params.search) {
    where.or = [
      {
        title: {
          contains: params.search,
        },
      },
      {
        team: {
          contains: params.search,
        },
      },
    ];
  }

  // Determine sort
  let sort = "-createdAt";
  if (params.sort === "price-asc") sort = "price";
  if (params.sort === "price-desc") sort = "-price";
  if (params.sort === "name") sort = "title";

  const productsData = await payload.find({
    collection: "products",
    where,
    limit: 50,
    sort,
  });

  return (
    <CatalogClient
      products={productsData.docs as Product[]}
      categories={categoriesData.docs as Category[]}
      initialFilters={{
        category: params.category,
        search: params.search,
        sort: params.sort,
      }}
    />
  );
}
