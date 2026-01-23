"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { gsap } from "gsap";
import styles from "./CheckoutSuccessClient.module.css";

export default function CheckoutSuccessClient() {
  const searchParams = useSearchParams();
  const containerRef = useRef<HTMLDivElement>(null);
  const checkmarkRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Container fade in
      gsap.from(containerRef.current, {
        opacity: 0,
        scale: 0.9,
        duration: 0.8,
        ease: "power4.out",
        clearProps: "all",
      });

      // Checkmark animation
      if (checkmarkRef.current) {
        const checkmark = checkmarkRef.current.querySelector("path");
        if (checkmark) {
          gsap.from(checkmark, {
            strokeDasharray: 1000,
            strokeDashoffset: 1000,
            duration: 1.5,
            ease: "power2.out",
            delay: 0.3,
            clearProps: "all",
          });
        }

        gsap.from(checkmarkRef.current, {
          scale: 0,
          rotation: -180,
          duration: 1,
          ease: "elastic.out(1, 0.5)",
          delay: 0.2,
          clearProps: "all",
        });
      }

      // Content animation
      gsap.from(`.${styles.title}, .${styles.message}, .${styles.buttons}`, {
        y: 30,
        opacity: 0,
        duration: 0.8,
        stagger: 0.15,
        ease: "power3.out",
        delay: 0.8,
        clearProps: "all",
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  const orderNumber = searchParams.get("order_number") || "N/A";

  return (
    <div className={styles.container} ref={containerRef}>
      <div className={styles.backgroundOrb1}></div>
      <div className={styles.backgroundOrb2}></div>

      <div className={styles.content}>
        <div className={styles.checkmarkContainer}>
          <svg
            ref={checkmarkRef}
            className={styles.checkmark}
            viewBox="0 0 52 52"
            fill="none"
          >
            <circle
              cx="26"
              cy="26"
              r="25"
              fill="none"
              stroke="#FF0000"
              strokeWidth="2"
            />
            <path
              fill="none"
              stroke="#FF0000"
              strokeWidth="3"
              strokeLinecap="round"
              d="M14 27l8 8 16-16"
            />
          </svg>
        </div>

        <h1 className={styles.title}>¡Compra Exitosa!</h1>

        <p className={styles.message}>
          Tu pedido ha sido procesado correctamente. Recibirás un email de
          confirmación pronto.
        </p>

        {orderNumber !== "N/A" && (
          <div className={styles.orderInfo}>
            <span className={styles.orderLabel}>Número de Pedido:</span>
            <span className={styles.orderNumber}>{orderNumber}</span>
          </div>
        )}

        <div className={styles.infoBox}>
          <h3 className={styles.infoTitle}>¿Qué sigue?</h3>
          <ul className={styles.infoList}>
            <li>
              Recibirás un email de confirmación con los detalles de tu pedido
            </li>
            <li>Procesaremos tu pedido en las próximas 24-48 horas</li>
            <li>Te notificaremos cuando tu pedido sea enviado</li>
            <li>Puedes rastrear tu pedido con el número proporcionado</li>
          </ul>
        </div>

        <div className={styles.buttons}>
          <Link href="/rastrear-pedido" className={styles.primaryButton}>
            Rastrear Pedido
          </Link>
          <Link href="/productos" className={styles.secondaryButton}>
            Seguir Comprando
          </Link>
        </div>
      </div>
    </div>
  );
}
