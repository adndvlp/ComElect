"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { gsap } from "gsap";
import styles from "./CartClient.module.css";

interface CartItem {
  id: string;
  title: string;
  team: string;
  price: number;
  quantity: number;
  size: string;
  image: string;
}

// Mock data - will be replaced with real cart context later
const MOCK_CART_ITEMS: CartItem[] = [
  {
    id: "1",
    title: "Manchester City Away Jersey",
    team: "Manchester City",
    price: 89.99,
    quantity: 1,
    size: "L",
    image: "/api/media/file/front.jpeg",
  },
  {
    id: "2",
    title: "Real Madrid Home Jersey",
    team: "Real Madrid",
    price: 94.99,
    quantity: 2,
    size: "M",
    image: "/api/media/file/front.jpeg",
  },
];

export default function CartClient() {
  const [cartItems, setCartItems] = useState<CartItem[]>(MOCK_CART_ITEMS);
  const containerRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const itemsRef = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);

  // GSAP Animations
  useEffect(() => {
    const ctx = gsap.context(() => {
      // Header animation
      gsap.from(headerRef.current, {
        y: -50,
        opacity: 0,
        duration: 0.8,
        ease: "power4.out",
      });

      // Items stagger animation
      if (itemsRef.current) {
        const items = itemsRef.current.querySelectorAll(`.${styles.cartItem}`);
        gsap.fromTo(
          items,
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
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  const updateQuantity = (id: string, newQuantity: number) => {
    if (newQuantity < 1) return;

    const items = itemsRef.current?.querySelectorAll(`.${styles.cartItem}`);
    const itemIndex = cartItems.findIndex((item) => item.id === id);

    if (items && items[itemIndex]) {
      gsap.to(items[itemIndex], {
        scale: 1.05,
        duration: 0.2,
        yoyo: true,
        repeat: 1,
        ease: "power2.inOut",
      });
    }

    setCartItems(
      cartItems.map((item) =>
        item.id === id ? { ...item, quantity: newQuantity } : item,
      ),
    );
  };

  const removeItem = (id: string) => {
    const items = itemsRef.current?.querySelectorAll(`.${styles.cartItem}`);
    const itemIndex = cartItems.findIndex((item) => item.id === id);

    if (items && items[itemIndex]) {
      gsap.to(items[itemIndex], {
        x: -200,
        opacity: 0,
        height: 0,
        marginBottom: 0,
        duration: 0.5,
        ease: "power3.in",
        onComplete: () => {
          setCartItems(cartItems.filter((item) => item.id !== id));
        },
      });
    } else {
      setCartItems(cartItems.filter((item) => item.id !== id));
    }
  };

  const subtotal = cartItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const shipping = subtotal > 0 ? 9.99 : 0;
  const tax = subtotal * 0.16; // 16% IVA
  const total = subtotal + shipping + tax;

  return (
    <div className={styles.container} ref={containerRef}>
      {/* Animated background orbs */}
      <div className={styles.backgroundOrb1}></div>
      <div className={styles.backgroundOrb2}></div>
      <div className={styles.backgroundOrb3}></div>

      {/* Header */}
      <div className={styles.header} ref={headerRef}>
        <h1 className={styles.title}>Tu Carrito</h1>
        {cartItems.length > 0 && (
          <p className={styles.itemCount}>
            {cartItems.length}{" "}
            {cartItems.length === 1 ? "producto" : "productos"}
          </p>
        )}
      </div>

      {cartItems.length === 0 ? (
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
            {cartItems.map((item) => (
              <div key={item.id} className={styles.cartItem}>
                <div className={styles.itemImage}>
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    className={styles.image}
                  />
                </div>

                <div className={styles.itemDetails}>
                  <p className={styles.itemTeam}>{item.team}</p>
                  <h3 className={styles.itemTitle}>{item.title}</h3>
                  <p className={styles.itemSize}>Talla: {item.size}</p>
                </div>

                <div className={styles.itemActions}>
                  <div className={styles.quantityControl}>
                    <button
                      className={styles.quantityButton}
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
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
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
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

                  <p className={styles.itemPrice}>
                    ${(item.price * item.quantity).toFixed(2)}
                  </p>

                  <button
                    className={styles.removeButton}
                    onClick={() => removeItem(item.id)}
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

              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>IVA (16%)</span>
                <span className={styles.summaryValue}>${tax.toFixed(2)}</span>
              </div>

              <div className={styles.divider}></div>

              <div className={styles.summaryRow}>
                <span className={styles.totalLabel}>Total</span>
                <span className={styles.totalValue}>${total.toFixed(2)}</span>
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
