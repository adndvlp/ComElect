"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { gsap } from "gsap";
import { useAuth } from "@/src/hooks/useAuth";
import styles from "./Sidebar.module.css";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const overlayRef = useRef<HTMLDivElement>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Ensure component is mounted (for portal)
  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  // Detect mobile
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };

    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Manejar scroll del body
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    // Cleanup: siempre restaurar scroll cuando el componente se desmonte
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  // Animaciones GSAP
  useEffect(() => {
    if (!overlayRef.current || !sidebarRef.current || !contentRef.current)
      return;

    if (isOpen) {
      const ctx = gsap.context(() => {
        const tl = gsap.timeline();

        // Overlay fade in - más rápido
        tl.to(overlayRef.current, {
          opacity: 1,
          duration: 0.2,
          ease: "power2.out",
        });

        // Sidebar slide in - más rápido
        tl.to(
          sidebarRef.current,
          {
            x: 0,
            duration: 0.3,
            ease: "power3.out",
          },
          "-=0.15",
        );

        // Content stagger - mucho más rápido y empieza antes
        const items = contentRef.current?.querySelectorAll(
          `.${styles.navLink}, .${styles.userInfo}, .${styles.guestInfo}, .${styles.logoutButton}`,
        );
        if (items && items.length > 0) {
          tl.from(
            items,
            {
              x: 15,
              opacity: 0,
              duration: 0.25,
              stagger: 0.03,
              ease: "power2.out",
              clearProps: "all",
            },
            "-=0.25",
          );
        }
      });

      return () => {
        ctx.revert();
      };
    } else {
      const ctx = gsap.context(() => {
        const tl = gsap.timeline();

        // Content fade out
        const items = contentRef.current?.querySelectorAll(
          `.${styles.navLink}, .${styles.userInfo}, .${styles.guestInfo}, .${styles.logoutButton}`,
        );
        if (items && items.length > 0) {
          tl.to(items, {
            x: 20,
            opacity: 0,
            duration: 0.2,
            stagger: 0.03,
            ease: "power2.in",
          });
        }

        // Sidebar slide out
        tl.to(
          sidebarRef.current,
          {
            x: "100%",
            duration: 0.4,
            ease: "power3.in",
          },
          items && items.length > 0 ? "-=0.1" : undefined,
        );

        // Overlay fade out
        tl.to(
          overlayRef.current,
          {
            opacity: 0,
            duration: 0.3,
            ease: "power2.in",
          },
          "-=0.3",
        );
      });

      return () => ctx.revert();
    }
  }, [isOpen]);

  const handleLinkClick = () => {
    onClose();
  };

  const handleLogout = async () => {
    await logout();
    onClose();
  };

  if (!isOpen) return null;

  const sidebarContent = (
    <>
      {/* Overlay */}
      <div
        ref={overlayRef}
        className={styles.overlay}
        onClick={onClose}
        style={{ opacity: 0 }}
      />

      {/* Sidebar */}
      <div
        ref={sidebarRef}
        className={styles.sidebar}
        style={{ transform: "translateX(100%)" }}
      >
        {/* Animated background orb */}
        <div className={styles.backgroundOrb}></div>

        <div ref={contentRef} className={styles.content}>
          {/* Close button */}
          <button onClick={onClose} className={styles.closeButton}>
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>

          {/* User Info */}
          <div className={styles.userSection}>
            {user ? (
              <div className={styles.userInfo}>
                <div className={styles.userAvatar}>
                  {user.firstName?.[0]?.toUpperCase() || "U"}
                </div>
                <div className={styles.userDetails}>
                  <p className={styles.userName}>
                    {user.firstName} {user.lastName}
                  </p>
                  <p className={styles.userEmail}>{user.email}</p>
                </div>
              </div>
            ) : (
              <div className={styles.guestInfo}>
                <div className={styles.guestAvatar}>
                  <svg
                    width="32"
                    height="32"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="12" cy="8" r="4" />
                    <path d="M6 21v-2a4 4 0 014-4h4a4 4 0 014 4v2" />
                  </svg>
                </div>
                <div className={styles.guestDetails}>
                  <p className={styles.guestText}>Invitado</p>
                  <Link href="/login" className={styles.loginLink}>
                    Iniciar Sesión
                  </Link>
                </div>
              </div>
            )}
          </div>

          <div className={styles.divider}></div>

          {/* Navigation */}
          <nav className={styles.nav}>
            {/* Mobile: mostrar todos los links */}
            {isMobile && (
              <>
                <Link
                  href="/productos"
                  className={`${styles.navLink} ${pathname?.startsWith("/productos") ? styles.active : ""}`}
                  onClick={handleLinkClick}
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <rect x="2" y="7" width="20" height="14" rx="2" />
                    <path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16" />
                  </svg>
                  <span>Productos</span>
                </Link>

                <Link
                  href="/restauracion"
                  className={`${styles.navLink} ${pathname?.startsWith("/restauracion") ? styles.active : ""}`}
                  onClick={handleLinkClick}
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z" />
                  </svg>
                  <span>Restauración</span>
                </Link>

                <Link
                  href="/nosotros"
                  className={`${styles.navLink} ${pathname?.startsWith("/nosotros") ? styles.active : ""}`}
                  onClick={handleLinkClick}
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 00-3-3.87" />
                    <path d="M16 3.13a4 4 0 010 7.75" />
                  </svg>
                  <span>Nosotros</span>
                </Link>
              </>
            )}

            {/* Desktop y Mobile: siempre mostrar Rastrear Pedido */}
            <Link
              href="/rastrear-pedido"
              className={`${styles.navLink} ${pathname?.startsWith("/rastrear-pedido") ? styles.active : ""}`}
              onClick={handleLinkClick}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              <span>Rastrear Pedido</span>
            </Link>
          </nav>

          <div className={styles.divider}></div>

          {/* Account Links */}
          <div className={styles.accountSection}>
            {user ? (
              <>
                <Link
                  href="/cuenta"
                  className={styles.navLink}
                  onClick={handleLinkClick}
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="12" cy="8" r="4" />
                    <path d="M6 21v-2a4 4 0 014-4h4a4 4 0 014 4v2" />
                  </svg>
                  <span>Mi Cuenta</span>
                </Link>
                <button onClick={handleLogout} className={styles.logoutButton}>
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  <span>Cerrar Sesión</span>
                </button>
              </>
            ) : (
              <Link
                href="/registro"
                className={styles.navLink}
                onClick={handleLinkClick}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
                  <circle cx="8.5" cy="7" r="4" />
                  <line x1="20" y1="8" x2="20" y2="14" />
                  <line x1="23" y1="11" x2="17" y2="11" />
                </svg>
                <span>Crear Cuenta</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </>
  );

  // Use portal to render outside of Header's fixed position container
  if (!mounted) return null;

  return createPortal(sidebarContent, document.body);
}
