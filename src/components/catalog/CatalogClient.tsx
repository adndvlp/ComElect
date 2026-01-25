"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { Product, Category } from "@/payload-types";
import styles from "./CatalogClient.module.css";

gsap.registerPlugin(ScrollTrigger);

interface CatalogClientProps {
  products: Product[];
  categories: Category[];
  initialFilters?: {
    category?: string;
    search?: string;
    sort?: string;
  };
}

export default function CatalogClient({
  products,
  categories,
  initialFilters = {},
}: CatalogClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [selectedCategory, setSelectedCategory] = useState(
    initialFilters.category || "all",
  );
  const [searchQuery, setSearchQuery] = useState(initialFilters.search || "");
  const [sortBy, setSortBy] = useState(initialFilters.sort || "newest");
  const [filteredProducts, setFilteredProducts] = useState(products);

  const containerRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);

  // Group categories by type
  const categoryGroups = categories.reduce(
    (acc, cat) => {
      const type = cat.type || "general";
      if (!acc[type]) acc[type] = [];
      acc[type].push(cat);
      return acc;
    },
    {} as Record<string, Category[]>,
  );

  const categoryTypeLabels: Record<string, string> = {
    selecciones: "Selecciones",
    "clubes-europa": "Clubes de Europa",
    "clubes-america": "Clubes de América",
    jugadores: "Jugadores",
    epoca: "Por Época",
    liga: "Por Liga",
    general: "General",
  };

  // GSAP Animations
  useEffect(() => {
    const ctx = gsap.context(() => {
      // Header animation
      if (headerRef.current) {
        gsap.from(headerRef.current, {
          y: -100,
          opacity: 0,
          duration: 1,
          ease: "power4.out",
          clearProps: "all",
        });
      }

      // Grid items stagger animation
      if (gridRef.current) {
        const cards = gridRef.current.querySelectorAll(
          `.${styles.productCard}`,
        );
        if (cards.length > 0) {
          gsap.fromTo(
            cards,
            {
              y: 100,
              opacity: 0,
              scale: 0.8,
            },
            {
              y: 0,
              opacity: 1,
              scale: 1,
              duration: 0.8,
              stagger: 0.1,
              ease: "power3.out",
              scrollTrigger: {
                trigger: gridRef.current,
                start: "top 80%",
              },
              clearProps: "all",
            },
          );
        }
      }
    }, containerRef);

    return () => ctx.revert();
  }, [filteredProducts]);

  // Update URL when filters change
  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedCategory && selectedCategory !== "all")
      params.set("category", selectedCategory);
    if (searchQuery) params.set("search", searchQuery);
    if (sortBy && sortBy !== "newest") params.set("sort", sortBy);

    const queryString = params.toString();
    router.push(`/productos${queryString ? `?${queryString}` : ""}`, {
      scroll: false,
    });
  }, [selectedCategory, searchQuery, sortBy, router]);

  // Filter products client-side for instant feedback
  useEffect(() => {
    let filtered = [...products];

    if (selectedCategory && selectedCategory !== "all") {
      filtered = filtered.filter(
        (p) => p.category && (p.category as any).id === selectedCategory,
      );
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.title.toLowerCase().includes(query) ||
          (p.team && p.team.toLowerCase().includes(query)),
      );
    }

    // Sort
    if (sortBy === "price-asc") {
      filtered.sort((a, b) => a.price - b.price);
    } else if (sortBy === "price-desc") {
      filtered.sort((a, b) => b.price - a.price);
    } else if (sortBy === "name") {
      filtered.sort((a, b) => a.title.localeCompare(b.title));
    }

    setFilteredProducts(filtered);
  }, [selectedCategory, searchQuery, sortBy, products]);

  const getImageUrl = (product: Product) => {
    if (
      product.images &&
      product.images.length > 0 &&
      product.images[0].image &&
      typeof product.images[0].image === "object"
    ) {
      return product.images[0].image.url || "";
    }
    return "";
  };

  return (
    <div className={styles.container} ref={containerRef}>
      {/* Animated background orbs */}
      <div className={styles.backgroundOrb1}></div>
      <div className={styles.backgroundOrb2}></div>
      <div className={styles.backgroundOrb3}></div>

      {/* Filters Bar */}
      <div className={styles.filtersBar}>
        {/* Search */}
        <div className={styles.searchWrapper}>
          <input
            type="text"
            placeholder="Buscar jerseys..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={styles.searchInput}
          />
          <svg
            className={styles.searchIcon}
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
        </div>

        {/* Category Groups */}
        <div className={styles.categoryGroups}>
          <button
            className={`${styles.categoryButton} ${
              selectedCategory === "all" ? styles.active : ""
            }`}
            onClick={() => setSelectedCategory("all")}
          >
            Todos
          </button>

          {Object.entries(categoryGroups).map(([type, cats]) => (
            <div key={type} className={styles.categoryGroup}>
              <span className={styles.categoryGroupLabel}>
                {categoryTypeLabels[type]}
              </span>
              {cats.map((cat) => (
                <button
                  key={cat.id}
                  className={`${styles.categoryButton} ${
                    selectedCategory === String(cat.id) ? styles.active : ""
                  }`}
                  onClick={() => setSelectedCategory(String(cat.id))}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          ))}
        </div>

        {/* Sort */}
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className={styles.sortSelect}
        >
          <option value="newest">Más recientes</option>
          <option value="price-asc">Precio: Menor a Mayor</option>
          <option value="price-desc">Precio: Mayor a Menor</option>
          <option value="name">Nombre A-Z</option>
        </select>
      </div>

      {/* Results count */}
      <div className={styles.resultsCount}>
        {filteredProducts.length}{" "}
        {filteredProducts.length === 1 ? "producto" : "productos"} encontrados
      </div>

      {/* Products Grid */}
      {filteredProducts.length > 0 ? (
        <div className={styles.productsGrid} ref={gridRef}>
          {filteredProducts.map((product) => {
            const imageUrl = getImageUrl(product);
            return (
              <Link
                key={product.id}
                href={`/productos/${product.slug}`}
                className={styles.productCard}
              >
                <div className={styles.imageWrapper}>
                  {imageUrl ? (
                    <Image
                      src={imageUrl}
                      alt={product.title}
                      fill
                      className={styles.productImage}
                    />
                  ) : (
                    <div className={styles.imagePlaceholder}>
                      <svg
                        width="64"
                        height="64"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                      >
                        <rect
                          x="3"
                          y="3"
                          width="18"
                          height="18"
                          rx="2"
                          ry="2"
                        />
                        <circle cx="8.5" cy="8.5" r="1.5" />
                        <polyline points="21 15 16 10 5 21" />
                      </svg>
                    </div>
                  )}
                  {product.isRestored && (
                    <span className={styles.restoredBadge}>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 16 16"
                        fill="none"
                        style={{
                          display: "inline-block",
                          verticalAlign: "middle",
                          marginRight: "4px",
                        }}
                      >
                        <path
                          d="M8 0L10 6L16 8L10 10L8 16L6 10L0 8L6 6L8 0Z"
                          fill="currentColor"
                        />
                      </svg>
                      Restaurado
                    </span>
                  )}
                  {product.isBestseller && (
                    <span className={styles.bestsellerBadge}>
                      🔥 Más Vendido
                    </span>
                  )}
                </div>
                <div className={styles.productInfo}>
                  {product.team && (
                    <p className={styles.team}>{product.team}</p>
                  )}
                  <h3 className={styles.productName}>{product.title}</h3>
                  <div className={styles.priceWrapper}>
                    {product.compareAtPrice &&
                      product.compareAtPrice > product.price && (
                        <span className={styles.comparePrice}>
                          ${product.compareAtPrice.toFixed(2)}
                        </span>
                      )}
                    <span className={styles.price}>
                      ${product.price.toFixed(2)}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className={styles.emptyState}>
          <svg
            width="120"
            height="120"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <p className={styles.emptyText}>No se encontraron productos</p>
          <p className={styles.emptySubtext}>
            Intenta ajustar los filtros o la búsqueda
          </p>
        </div>
      )}
    </div>
  );
}
