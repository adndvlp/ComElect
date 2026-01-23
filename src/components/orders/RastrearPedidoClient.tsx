"use client";

import { useState, useEffect, useRef } from "react";
import { gsap } from "gsap";
import styles from "./RastrearPedidoClient.module.css";

interface Order {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  total: number;
  createdAt: string;
  items: Array<{
    product: {
      title: string;
    };
    quantity: number;
    price: number;
  }>;
  shippingAddress: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  trackingNumber?: string;
}

export default function RastrearPedidoClient() {
  const [orderNumber, setOrderNumber] = useState("");
  const [email, setEmail] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const containerRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  // Animations disabled to prevent content from disappearing
  // useEffect(() => {
  //   if (containerRef.current) {
  //     gsap.from(containerRef.current.children, {
  //       y: 50,
  //       opacity: 0,
  //       duration: 0.8,
  //       stagger: 0.2,
  //       ease: "power3.out",
  //     });
  //   }
  // }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setOrder(null);

    try {
      const response = await fetch("/api/track-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber, email }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "No se pudo encontrar el pedido");
        return;
      }

      setOrder(data.order);

      // Animation disabled to prevent content from disappearing
      // setTimeout(() => {
      //   if (resultRef.current) {
      //     gsap.from(resultRef.current, {
      //       scale: 0.9,
      //       opacity: 0,
      //       duration: 0.8,
      //       ease: "power4.out",
      //     });
      //   }
      // }, 100);
    } catch (err) {
      setError("Error al consultar el pedido. Intenta de nuevo.");
    } finally {
      setLoading(false);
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

  return (
    <div className={styles.container} ref={containerRef}>
      <div className={styles.backgroundOrb1}></div>
      <div className={styles.backgroundOrb2}></div>
      <div className={styles.backgroundOrb3}></div>

      <div className={styles.header}>
        <h1 className={styles.title}>Rastrear Pedido</h1>
        <p className={styles.subtitle}>
          Ingresa tu número de pedido y email para consultar el estado
        </p>
      </div>

      <div className={styles.content}>
        <form onSubmit={handleSubmit} className={styles.form} ref={formRef}>
          <div className={styles.inputGroup}>
            <label htmlFor="orderNumber" className={styles.label}>
              Número de Pedido
            </label>
            <input
              id="orderNumber"
              type="text"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
              className={styles.input}
              placeholder="ORD-1234567890-ABC123"
              required
            />
          </div>

          <div className={styles.inputGroup}>
            <label htmlFor="email" className={styles.label}>
              Email de Compra
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={styles.input}
              placeholder="tu@email.com"
              required
            />
          </div>

          {error && <div className={styles.error}>{error}</div>}

          <button
            type="submit"
            className={styles.submitButton}
            disabled={loading}
          >
            {loading ? <div className={styles.spinner}></div> : "Buscar Pedido"}
          </button>
        </form>

        {order && (
          <div className={styles.result} ref={resultRef}>
            <div className={styles.orderHeader}>
              <div className={styles.orderInfo}>
                <h2 className={styles.orderNumber}>{order.orderNumber}</h2>
                <p className={styles.orderDate}>
                  {new Date(order.createdAt).toLocaleDateString("es-MX", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
              </div>
              <div
                className={styles.statusBadge}
                style={{ backgroundColor: getStatusColor(order.status) }}
              >
                {getStatusLabel(order.status)}
              </div>
            </div>

            <div className={styles.timeline}>
              <div
                className={`${styles.timelineItem} ${["pending", "paid", "processing", "shipped", "delivered"].includes(order.status) ? styles.completed : ""}`}
              >
                <div className={styles.timelineCircle}></div>
                <div className={styles.timelineContent}>
                  <h4>Pedido Recibido</h4>
                  <p>Tu pedido ha sido recibido y está siendo procesado</p>
                </div>
              </div>

              <div
                className={`${styles.timelineItem} ${["paid", "processing", "shipped", "delivered"].includes(order.status) ? styles.completed : ""}`}
              >
                <div className={styles.timelineCircle}></div>
                <div className={styles.timelineContent}>
                  <h4>Pago Confirmado</h4>
                  <p>El pago ha sido verificado exitosamente</p>
                </div>
              </div>

              <div
                className={`${styles.timelineItem} ${["processing", "shipped", "delivered"].includes(order.status) ? styles.completed : ""}`}
              >
                <div className={styles.timelineCircle}></div>
                <div className={styles.timelineContent}>
                  <h4>En Proceso</h4>
                  <p>Estamos preparando tu pedido para el envío</p>
                </div>
              </div>

              <div
                className={`${styles.timelineItem} ${["shipped", "delivered"].includes(order.status) ? styles.completed : ""}`}
              >
                <div className={styles.timelineCircle}></div>
                <div className={styles.timelineContent}>
                  <h4>Enviado</h4>
                  <p>Tu pedido está en camino</p>
                  {order.trackingNumber && (
                    <p className={styles.trackingNumber}>
                      Tracking: {order.trackingNumber}
                    </p>
                  )}
                </div>
              </div>

              <div
                className={`${styles.timelineItem} ${order.status === "delivered" ? styles.completed : ""}`}
              >
                <div className={styles.timelineCircle}></div>
                <div className={styles.timelineContent}>
                  <h4>Entregado</h4>
                  <p>Tu pedido ha sido entregado</p>
                </div>
              </div>
            </div>

            <div className={styles.orderDetails}>
              <h3 className={styles.detailsTitle}>Detalles del Pedido</h3>

              <div className={styles.items}>
                {order.items.map((item, index) => (
                  <div key={index} className={styles.item}>
                    <div className={styles.itemInfo}>
                      <span className={styles.itemName}>
                        {item.product.title}
                      </span>
                      <span className={styles.itemQuantity}>
                        x{item.quantity}
                      </span>
                    </div>
                    <span className={styles.itemPrice}>
                      ${item.price.toFixed(2)} MXN
                    </span>
                  </div>
                ))}
              </div>

              <div className={styles.total}>
                <span className={styles.totalLabel}>Total:</span>
                <span className={styles.totalAmount}>
                  ${order.total.toFixed(2)} MXN
                </span>
              </div>

              <div className={styles.shippingAddress}>
                <h4 className={styles.addressTitle}>Dirección de Envío</h4>
                <p>
                  {order.shippingAddress.street}
                  <br />
                  {order.shippingAddress.city}, {order.shippingAddress.state}
                  <br />
                  {order.shippingAddress.zipCode},{" "}
                  {order.shippingAddress.country}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
