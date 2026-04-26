"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import Image from "next/image";
import type { Product } from "@/payload-types";
import styles from "./ProductShowcase.module.css";

let pluginRegistered = false;

interface ProductShowcaseClientProps {
  products: Product[];
}

export default function ProductShowcaseClient({
  products,
}: ProductShowcaseClientProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const cardsRef = useRef<(HTMLAnchorElement | null)[]>([]);

  useEffect(() => {
    if (!pluginRegistered) {
      gsap.registerPlugin(ScrollTrigger);
      pluginRegistered = true;
    }
    const ctx = gsap.context(() => {
      // Animacion del titulo
      gsap.from(titleRef.current, {
        scrollTrigger: {
          trigger: titleRef.current,
          start: "top 80%",
          end: "top 50%",
          scrub: 1,
        },
        opacity: 0,
        y: 50,
        clearProps: "all",
      });

      // Animación de las tarjetas con stagger
      cardsRef.current.forEach((card, index) => {
        if (!card) return;

        gsap.from(card, {
          scrollTrigger: {
            trigger: card,
            start: "top 85%",
            end: "top 60%",
            toggleActions: "play none none reverse",
          },
          opacity: 0,
          y: 100,
          rotationX: 45,
          duration: 0.8,
          delay: index * 0.1,
          ease: "power3.out",
          clearProps: "all",
        });

        // Efecto hover con GSAP
        card.addEventListener("mouseenter", () => {
          gsap.to(card, {
            y: -10,
            scale: 1.02,
            duration: 0.3,
            ease: "power2.out",
          });
        });

        card.addEventListener("mouseleave", () => {
          gsap.to(card, {
            y: 0,
            scale: 1,
            duration: 0.3,
            ease: "power2.out",
          });
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  // Obtener imagen del producto
  const getProductImage = (product: Product) => {
    if (
      product.images &&
      Array.isArray(product.images) &&
      product.images.length > 0
    ) {
      const firstImage = product.images[0];
      if (typeof firstImage === "object" && "image" in firstImage) {
        const imageData = firstImage.image;
        if (
          typeof imageData === "object" &&
          imageData !== null &&
          "url" in imageData
        ) {
          return imageData.url as string;
        }
      }
    }
    return null;
  };

  // Obtener categoría del producto
  const getProductCategory = (product: Product) => {
    if (
      product.category &&
      typeof product.category === "object" &&
      "title" in product.category
    ) {
      return product.category.title as string;
    }
    return product.isRestored ? "Restaurado" : "Jersey";
  };

  if (products.length === 0) {
    return (
      <section className={styles.showcase}>
        <div className={styles.container}>
          <h2 className={styles.title}>
            Colección <span className={styles.highlight}>Destacada</span>
          </h2>
          <div className={styles.emptyState}>
            <p>No hay productos disponibles en este momento.</p>
            <p className={styles.emptySubtext}>
              Vuelve pronto para ver nuestras últimas restauraciones.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section ref={sectionRef} className={styles.showcase}>
      <div className={styles.container}>
        <h2 ref={titleRef} className={styles.title}>
          Colección <span className={styles.highlight}>Destacada</span>
        </h2>

        <div className={styles.grid}>
          {products.map((product, index) => {
            const imageUrl = getProductImage(product);
            const category = getProductCategory(product);

            return (
              <Link
                key={product.id}
                href={`/productos/${product.slug}`}
                ref={(el) => {
                  cardsRef.current[index] = el;
                }}
                className={styles.card}
              >
                <div className={styles.imageWrapper}>
                  {imageUrl ? (
                    <Image
                      src={imageUrl}
                      alt={product.title}
                      fill
                      className={styles.productImage}
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    />
                  ) : (
                    <div className={styles.imagePlaceholder}>
                      <span className={styles.productName}>
                        {product.title}
                      </span>
                    </div>
                  )}
                  {product.isRestored && (
                    <div className={styles.restoredBadge}>
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 16 16"
                        fill="none"
                      >
                        <path
                          d="M8 0L10 6L16 8L10 10L8 16L6 10L0 8L6 6L8 0Z"
                          fill="currentColor"
                        />
                      </svg>
                      Restaurado
                    </div>
                  )}
                </div>

                <div className={styles.cardContent}>
                  <h3 className={styles.productTitle}>{product.title}</h3>
                  {product.team && (
                    <p className={styles.productTeam}>{product.team}</p>
                  )}
                  <div className={styles.cardFooter}>
                    <span className={styles.price}>
                      ${product.price?.toLocaleString("es-MX")} MXN
                    </span>
                    <button className={styles.addButton}>
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 20 20"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d="M10 5v10M5 10h10" />
                      </svg>
                    </button>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        <div className={styles.viewAllWrapper}>
          <Link href="/productos" className={styles.viewAllButton}>
            Ver Todo el Catálogo
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path
                d="M7.5 15L12.5 10L7.5 5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
}
