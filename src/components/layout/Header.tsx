"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Sidebar from "./Sidebar";
import styles from "./Header.module.css";

export default function Header() {
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    // Update cart count from API or localStorage
    const updateCartCount = async () => {
      try {
        // Try to get cart from API (for authenticated users)
        const res = await fetch("/api/cart");
        if (res.ok) {
          const data = await res.json();
          const count =
            data.items?.reduce(
              (total: number, item: any) => total + item.quantity,
              0,
            ) || 0;
          setCartCount(count);
          return;
        }
      } catch (error) {
        // Fallback to localStorage for guests
      }

      // Fallback: get from localStorage
      const cart = localStorage.getItem("mrv-cart");
      if (cart) {
        try {
          const items = JSON.parse(cart);
          const count = items.reduce(
            (total: number, item: any) => total + item.quantity,
            0,
          );
          setCartCount(count);
        } catch (error) {
          setCartCount(0);
        }
      } else {
        setCartCount(0);
      }
    };

    updateCartCount();

    // Listen for cart updates
    window.addEventListener("cart-updated", updateCartCount);
    return () => window.removeEventListener("cart-updated", updateCartCount);
  }, []);

  return (
    <header className={`${styles.header} ${isScrolled ? styles.scrolled : ""}`}>
      <div className={styles.container}>
        <Link href="/" className={styles.logo}>
          <img src="/logo.png" alt="MR.V Logo" className={styles.logoImage} />
          {/* <span className={styles.logoText}>MR.V</span> */}
        </Link>

        <nav className={styles.nav}>
          <Link
            href="/productos"
            className={`${styles.navLink} ${pathname?.startsWith("/productos") ? styles.active : ""}`}
          >
            Productos
          </Link>
          <Link
            href="/restauracion"
            className={`${styles.navLink} ${pathname?.startsWith("/restauracion") ? styles.active : ""}`}
          >
            Restauración
          </Link>
          <Link
            href="/nosotros"
            className={`${styles.navLink} ${pathname?.startsWith("/nosotros") ? styles.active : ""}`}
          >
            Nosotros
          </Link>
        </nav>

        <div className={styles.actions}>
          <Link
            href="/carrito"
            className={`${styles.iconButton} ${pathname === "/carrito" ? styles.active : ""}`}
            aria-label="Carrito"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M9 2L7 6M17 2l2 4M3 6h18M5 6l1 12a2 2 0 002 2h8a2 2 0 002-2l1-12" />
            </svg>
            {cartCount > 0 && <span className={styles.badge}>{cartCount}</span>}
          </Link>

          <Link
            href="/cuenta"
            className={`${styles.iconButton} ${styles.accountButton} ${pathname === "/cuenta" ? styles.active : ""}`}
            aria-label="Cuenta"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="12" cy="8" r="4" />
              <path d="M6 21v-2a4 4 0 014-4h4a4 4 0 014 4v2" />
            </svg>
          </Link>

          <button
            onClick={() => setIsSidebarOpen(true)}
            className={styles.menuButton}
            aria-label="Menú"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
        </div>
      </div>

      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
    </header>
  );
}
