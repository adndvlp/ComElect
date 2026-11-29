"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { gsap } from "gsap";
import { FaPaintBrush, FaFutbol } from "react-icons/fa";
import { cartLineIdentity, useCart, type CartItem } from "@/src/hooks/useCart";
import styles from "./CartClient.module.css";

const lineKey = (item: CartItem) => item.lineId ?? cartLineIdentity(item);

export default function CartClient() {
  const { isLoaded, items, updateQuantity, removeItem, itemCount, subtotal } =
    useCart();
  const containerRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const itemsRef = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);

  const [shipping, setShipping] = useState(150);
  const [total, setTotal] = useState(0);

  // Load settings and calculate totals
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const res = await fetch("/api/site-settings");
        if (res.ok) {
          const settings = await res.json();
          const shippingCost =
            subtotal > 0 &&
            (settings.shipping.freeShippingThreshold === 0 ||
              subtotal < settings.shipping.freeShippingThreshold)
              ? settings.shipping.cost
              : 0;

          setShipping(shippingCost);

          setTotal(subtotal + shippingCost);
          return;
        }
      } catch (error) {
        console.error("Error loading settings:", error);
      }
      // Fallback to defaults
      const shippingCost = subtotal > 0 ? 150 : 0;

      setShipping(shippingCost);

      setTotal(subtotal + shippingCost);
    };
    loadSettings();
  }, [subtotal]);

  // GSAP Animations
  useEffect(() => {
    const ctx = gsap.context(() => {
      // Header animation
      gsap.from(headerRef.current, {
        y: -50,
        opacity: 0,
        duration: 0.8,
        ease: "power4.out",
        clearProps: "all",
      });

      // Items stagger animation
      if (itemsRef.current) {
        const itemElements = itemsRef.current.querySelectorAll(
          `.${styles.cartItem}`,
        );
        gsap.fromTo(
          itemElements,
          {
            x: -100,
            opacity: 0,
            scale: 0.9,
          },
          {
            x: 0,
            opacity: 1,
            scale: 1,
            duration: 0.6,
            stagger: 0.1,
            ease: "power3.out",
            delay: 0.3,
            clearProps: "all",
          },
        );
      }

      // Summary animation
      gsap.from(summaryRef.current, {
        x: 100,
        opacity: 0,
        duration: 0.8,
        ease: "power4.out",
        delay: 0.5,
        clearProps: "all",
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  const handleUpdateQuantity = (id: string, newQuantity: number) => {
    if (newQuantity < 1) return;

    const itemElements = itemsRef.current?.querySelectorAll(
      `.${styles.cartItem}`,
    );
    const itemIndex = items.findIndex((item) => lineKey(item) === id);

    if (itemElements && itemElements[itemIndex]) {
      gsap.to(itemElements[itemIndex], {
        scale: 1.05,
        duration: 0.2,
        yoyo: true,
        repeat: 1,
        ease: "power2.inOut",
      });
    }

    updateQuantity(id, newQuantity);
  };

  const handleRemoveItem = (id: string) => {
    const itemElements = itemsRef.current?.querySelectorAll(
      `.${styles.cartItem}`,
    );
    const itemIndex = items.findIndex((item) => lineKey(item) === id);

    if (itemElements && itemElements[itemIndex]) {
      gsap.to(itemElements[itemIndex], {
        x: -200,
        opacity: 0,
        height: 0,
        marginBottom: 0,
        duration: 0.5,
        ease: "power3.in",
        onComplete: () => {
          removeItem(id);
        },
      });
    } else {
      removeItem(id);
    }
  };

  if (!isLoaded) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.loadingSpinner}></div>
        <p className={styles.loadingText}>Cargando carrito...</p>
      </div>
    );
  }

  return (
    <div className={styles.container} ref={containerRef}>
      {/* Animated background orbs */}
      <div className={styles.backgroundOrb1}></div>
      <div className={styles.backgroundOrb2}></div>
      <div className={styles.backgroundOrb3}></div>

      {/* Header */}
      <div className={styles.header} ref={headerRef}>
        <h1 className={styles.title}>Tu Carrito</h1>
        {items.length > 0 && (
          <p className={styles.itemCount}>
            {itemCount} {itemCount === 1 ? "producto" : "productos"}
          </p>
        )}
      </div>

      {items.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>
            <svg
              width="120"
              height="120"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            >
              <path d="M9 2L7 6M17 2l2 4M3 6h18M5 6l1 12a2 2 0 002 2h8a2 2 0 002-2l1-12" />
            </svg>
          </div>
          <h2 className={styles.emptyTitle}>Tu carrito está vacío</h2>
          <p className={styles.emptyText}>
            Explora nuestra colección y agrega jerseys increíbles
          </p>
          <Link href="/productos" className={styles.shopButton}>
            Ir a comprar
          </Link>
        </div>
      ) : (
        <div className={styles.content}>
          {/* Cart Items */}
          <div className={styles.itemsSection} ref={itemsRef}>
            {items.map((item) => (
              <div key={lineKey(item)} className={styles.cartItem}>
                <Link
                  href={`/productos/${item.slug}`}
                  className={styles.itemImageLink}
                >
                  <div className={styles.itemImage}>
                    <Image
                      src={item.image || "/api/media/file/front.jpeg"}
                      alt={item.title}
                      fill
                      className={styles.image}
                    />
                  </div>
                </Link>

                <Link
                  href={`/productos/${item.slug}`}
                  className={styles.itemDetailsLink}
                >
                  <div className={styles.itemDetails}>
                    <h3 className={styles.itemTitle}>{item.title}</h3>
                    {item.size && <p>Talla {item.size}</p>}
                    {item.personalization && (
                      <div className={styles.personalizationInfo}>
                        <span className={styles.personalizationBadge}>
                          {item.personalization.type === "standard" ? (
                            <>
                              <FaPaintBrush /> Estándar
                            </>
                          ) : (
                            <>
                              <FaFutbol /> Oficial
                            </>
                          )}
                        </span>
                        <p className={styles.personalizationDetails}>
                          {item.personalization.name} #
                          {item.personalization.number}
                        </p>
                      </div>
                    )}
                    <div className={styles.priceBreakdown}>
                      <p className={styles.itemPrice}>
                        ${item.price.toFixed(2)} MXN
                      </p>
                      {item.personalization &&
                        item.personalization.price > 0 && (
                          <p className={styles.personalizationPrice}>
                            + ${item.personalization.price.toFixed(2)}{" "}
                            personalización
                          </p>
                        )}
                    </div>
                  </div>
                </Link>

                <div className={styles.itemActions}>
                  <div className={styles.quantityControl}>
                    <button
                      className={styles.quantityButton}
                      onClick={() =>
                        handleUpdateQuantity(lineKey(item), item.quantity - 1)
                      }
                      aria-label="Disminuir cantidad"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <line x1="5" y1="12" x2="19" y2="12" />
                      </svg>
                    </button>
                    <span className={styles.quantity}>{item.quantity}</span>
                    <button
                      className={styles.quantityButton}
                      onClick={() =>
                        handleUpdateQuantity(lineKey(item), item.quantity + 1)
                      }
                      aria-label="Aumentar cantidad"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                      </svg>
                    </button>
                  </div>

                  <p className={styles.itemTotal}>
                    $
                    {(
                      (item.price + (item.personalization?.price || 0)) *
                      item.quantity
                    ).toFixed(2)}
                  </p>

                  <button
                    className={styles.removeButton}
                    onClick={() => handleRemoveItem(lineKey(item))}
                    aria-label="Eliminar producto"
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                      <line x1="10" y1="11" x2="10" y2="17" />
                      <line x1="14" y1="11" x2="14" y2="17" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Order Summary */}
          <div className={styles.summarySection} ref={summaryRef}>
            <div className={styles.summary}>
              <h2 className={styles.summaryTitle}>Resumen del Pedido</h2>

              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>Subtotal</span>
                <span className={styles.summaryValue}>
                  ${subtotal.toFixed(2)}
                </span>
              </div>

              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>Envío</span>
                <span className={styles.summaryValue}>
                  {shipping === 0 ? "Gratis" : `$${shipping.toFixed(2)}`}
                </span>
              </div>

              <div className={styles.divider}></div>

              <div className={styles.summaryRow}>
                <span className={styles.totalLabel}>Total</span>
                <span className={styles.totalValue}>
                  ${total.toFixed(2)} MXN
                </span>
              </div>

              <Link href="/checkout" className={styles.checkoutButton}>
                Proceder al Pago
              </Link>

              <Link href="/productos" className={styles.continueButton}>
                Continuar Comprando
              </Link>

              <div className={styles.features}>
                <div className={styles.feature}>
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                  <span>Compra Segura</span>
                </div>
                <div className={styles.feature}>
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <rect x="1" y="3" width="15" height="13" />
                    <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
                    <circle cx="5.5" cy="18.5" r="2.5" />
                    <circle cx="18.5" cy="18.5" r="2.5" />
                  </svg>
                  <span>Envío 24-48h</span>
                </div>
                <div className={styles.feature}>
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span>100% Auténtico</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
