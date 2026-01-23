"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { gsap } from "gsap";
import { useAuth } from "@/src/hooks/useAuth";
import styles from "./CuentaClient.module.css";

interface Order {
  id: string;
  orderNumber: string;
  status: string;
  total: number;
  createdAt: string;
  items: any[];
}

export default function CuentaClient() {
  const { user, loading, logout } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const router = useRouter();

  const containerRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (user) {
      fetchOrders();
    }
  }, [user]);

  useEffect(() => {
    if (containerRef.current && !loading && user) {
      const ctx = gsap.context(() => {
        gsap.from(headerRef.current, {
          y: -50,
          opacity: 0,
          duration: 0.8,
          ease: "power4.out",
          clearProps: "all",
        });

        gsap.from(`.${styles.section}`, {
          y: 50,
          opacity: 0,
          duration: 0.8,
          stagger: 0.2,
          ease: "power3.out",
          delay: 0.3,
          clearProps: "all",
        });
      }, containerRef);

      return () => ctx.revert();
    }
  }, [loading, user]);

  const fetchOrders = async () => {
    try {
      const response = await fetch("/api/users/orders");
      const data = await response.json();
      setOrders(data.orders || []);
    } catch (error) {
      console.error("Error fetching orders:", error);
    } finally {
      setLoadingOrders(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: "#FFA500",
      paid: "#00FF00",
      processing: "#00BFFF",
      shipped: "#1E90FF",
      delivered: "#32CD32",
      cancelled: "#FF0000",
      refunded: "#DC143C",
    };
    return colors[status] || "#808080";
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      pending: "Pendiente",
      paid: "Pagado",
      processing: "En Proceso",
      shipped: "Enviado",
      delivered: "Entregado",
      cancelled: "Cancelado",
      refunded: "Reembolsado",
    };
    return labels[status] || status;
  };

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.loadingSpinner}></div>
        <p className={styles.loadingText}>Cargando...</p>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className={styles.container} ref={containerRef}>
      <div className={styles.backgroundOrb1}></div>
      <div className={styles.backgroundOrb2}></div>

      <div className={styles.header} ref={headerRef}>
        <div className={styles.headerContent}>
          <h1 className={styles.title}>
            Hola, {user.firstName} {user.lastName}
          </h1>
          <p className={styles.subtitle}>{user.email}</p>
        </div>
        <button onClick={logout} className={styles.logoutButton}>
          Cerrar Sesión
        </button>
      </div>

      <div className={styles.content}>
        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>Mis Pedidos</h2>

          {loadingOrders ? (
            <div className={styles.loadingOrders}>
              <div className={styles.spinner}></div>
            </div>
          ) : orders.length === 0 ? (
            <div className={styles.emptyState}>
              <svg
                width="80"
                height="80"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
                className={styles.emptyIcon}
              >
                <path d="M9 2L7 6M17 2l2 4M3 6h18M5 6l1 12a2 2 0 002 2h8a2 2 0 002-2l1-12" />
              </svg>
              <p className={styles.emptyText}>No tienes pedidos aún</p>
              <Link href="/productos" className={styles.shopButton}>
                Ir a comprar
              </Link>
            </div>
          ) : (
            <div className={styles.orders}>
              {orders.map((order) => (
                <div key={order.id} className={styles.orderCard}>
                  <div className={styles.orderHeader}>
                    <div className={styles.orderInfo}>
                      <span className={styles.orderNumber}>
                        {order.orderNumber}
                      </span>
                      <span className={styles.orderDate}>
                        {new Date(order.createdAt).toLocaleDateString("es-MX", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </span>
                    </div>
                    <div
                      className={styles.statusBadge}
                      style={{ backgroundColor: getStatusColor(order.status) }}
                    >
                      {getStatusLabel(order.status)}
                    </div>
                  </div>

                  <div className={styles.orderItems}>
                    {order.items.slice(0, 2).map((item, index) => (
                      <span key={index} className={styles.orderItem}>
                        {item.product.title} x{item.quantity}
                      </span>
                    ))}
                    {order.items.length > 2 && (
                      <span className={styles.moreItems}>
                        +{order.items.length - 2} más
                      </span>
                    )}
                  </div>

                  <div className={styles.orderFooter}>
                    <span className={styles.orderTotal}>
                      ${order.total.toFixed(2)} MXN
                    </span>
                    <Link
                      href={`/rastrear-pedido?order=${order.orderNumber}`}
                      className={styles.viewButton}
                    >
                      Ver Detalles
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>Enlaces Rápidos</h2>
          <div className={styles.quickLinks}>
            <Link href="/productos" className={styles.quickLink}>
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
              <span>Ir a Productos</span>
            </Link>
            <Link href="/rastrear-pedido" className={styles.quickLink}>
              <svg
                width="24"
                height="24"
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
              <span>Rastrear Pedido</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
