"use client";

import { useState, useEffect, useRef } from "react";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { gsap } from "gsap";
import styles from "./CheckoutClient.module.css";
import { useCart } from "@/src/hooks/useCart";

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!,
);

interface CheckoutFormProps {
  clientSecret: string;
  user?: any;
  items: any[];
  clearCart: () => Promise<void>;
}

function CheckoutForm({
  clientSecret,
  user,
  items,
  clearCart,
}: CheckoutFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);
  const [message, setMessage] = useState("");
  const [step, setStep] = useState(1);

  // Form data
  const [formData, setFormData] = useState({
    email: user?.email || "",
    firstName: user?.firstName || "",
    lastName: user?.lastName || "",
    phone: "",
    street: "",
    city: "",
    state: "",
    zipCode: "",
    country: "México",
  });

  const formRef = useRef<HTMLFormElement>(null);

  // Auto-fill user data if logged in
  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        email: user.email || prev.email,
        firstName: user.firstName || prev.firstName,
        lastName: user.lastName || prev.lastName,
      }));
    }
  }, [user]);

  // Animation disabled to prevent content from disappearing
  // useEffect(() => {
  //   if (formRef.current) {
  //     gsap.from(formRef.current, {
  //       opacity: 0,
  //       y: 30,
  //       duration: 0.8,
  //       ease: "power3.out",
  //     });
  //   }
  // }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const validateStep1 = () => {
    return (
      formData.email &&
      formData.firstName &&
      formData.lastName &&
      formData.phone
    );
  };

  const validateStep2 = () => {
    return (
      formData.street &&
      formData.city &&
      formData.state &&
      formData.zipCode &&
      formData.country
    );
  };

  const handleNextStep = () => {
    if (step === 1 && validateStep1()) {
      setStep(2);
      // Animation disabled to prevent content from disappearing
      // gsap.from(`.${styles.step}`, {
      //   x: 100,
      //   opacity: 0,
      //   duration: 0.5,
      //   ease: "power3.out",
      // });
    } else if (step === 2 && validateStep2()) {
      setStep(3);
      // Animation disabled to prevent content from disappearing
      // gsap.from(`.${styles.step}`, {
      //   x: 100,
      //   opacity: 0,
      //   duration: 0.5,
      //   ease: "power3.out",
      // });
    }
  };

  const handlePrevStep = () => {
    if (step > 1) {
      setStep(step - 1);
      // Animation disabled to prevent content from disappearing
      // gsap.from(`.${styles.step}`, {
      //   x: -100,
      //   opacity: 0,
      //   duration: 0.5,
      //   ease: "power3.out",
      // });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    if (items.length === 0) {
      setMessage("El carrito está vacío");
      return;
    }

    setIsProcessing(true);
    setMessage("");

    try {
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/checkout/success`,
          payment_method_data: {
            billing_details: {
              name: `${formData.firstName} ${formData.lastName}`,
              email: formData.email,
              phone: formData.phone,
              address: {
                line1: formData.street,
                city: formData.city,
                state: formData.state,
                postal_code: formData.zipCode,
                country: "MX",
              },
            },
          },
        },
        redirect: "if_required",
      });

      if (error) {
        setMessage(error.message || "Ocurrió un error al procesar el pago");
      } else if (paymentIntent && paymentIntent.status === "succeeded") {
        // Create order in database
        const orderRes = await fetch("/api/orders/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            paymentIntentId: paymentIntent.id,
            cartItems: items,
            ...formData,
          }),
        });

        const orderData = await orderRes.json();

        if (!orderRes.ok) {
          setMessage(orderData.error || "Error al crear la orden");
          return;
        }

        // Clear cart after successful order creation
        await clearCart();

        // Redirect to success page
        window.location.href = `/checkout/success?payment_intent=${paymentIntent.id}&order=${orderData.orderNumber}`;
      }
    } catch (err) {
      setMessage("Error inesperado. Por favor intenta de nuevo.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className={styles.form} ref={formRef}>
      <div className={styles.progressBar}>
        <div
          className={`${styles.progressStep} ${step >= 1 ? styles.active : ""}`}
        >
          <div className={styles.stepCircle}>1</div>
          <span className={styles.stepLabel}>Información</span>
        </div>
        <div className={styles.progressLine}></div>
        <div
          className={`${styles.progressStep} ${step >= 2 ? styles.active : ""}`}
        >
          <div className={styles.stepCircle}>2</div>
          <span className={styles.stepLabel}>Dirección</span>
        </div>
        <div className={styles.progressLine}></div>
        <div
          className={`${styles.progressStep} ${step >= 3 ? styles.active : ""}`}
        >
          <div className={styles.stepCircle}>3</div>
          <span className={styles.stepLabel}>Pago</span>
        </div>
      </div>

      {/* Step 1: Contact Information */}
      {step === 1 && (
        <div className={styles.step}>
          <h2 className={styles.stepTitle}>Información de Contacto</h2>

          <div className={styles.inputGroup}>
            <label htmlFor="email" className={styles.label}>
              Email *
            </label>
            <input
              id="email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              className={styles.input}
              required
              placeholder="tu@email.com"
            />
          </div>

          <div className={styles.row}>
            <div className={styles.inputGroup}>
              <label htmlFor="firstName" className={styles.label}>
                Nombre *
              </label>
              <input
                id="firstName"
                name="firstName"
                type="text"
                value={formData.firstName}
                onChange={handleChange}
                className={styles.input}
                required
                placeholder="Juan"
              />
            </div>

            <div className={styles.inputGroup}>
              <label htmlFor="lastName" className={styles.label}>
                Apellido *
              </label>
              <input
                id="lastName"
                name="lastName"
                type="text"
                value={formData.lastName}
                onChange={handleChange}
                className={styles.input}
                required
                placeholder="Pérez"
              />
            </div>
          </div>

          <div className={styles.inputGroup}>
            <label htmlFor="phone" className={styles.label}>
              Teléfono *
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              value={formData.phone}
              onChange={handleChange}
              className={styles.input}
              required
              placeholder="+52 123 456 7890"
            />
          </div>

          <button
            type="button"
            onClick={handleNextStep}
            className={styles.nextButton}
            disabled={!validateStep1()}
          >
            Continuar a Dirección
          </button>
        </div>
      )}

      {/* Step 2: Shipping Address */}
      {step === 2 && (
        <div className={styles.step}>
          <h2 className={styles.stepTitle}>Dirección de Envío</h2>

          <div className={styles.inputGroup}>
            <label htmlFor="street" className={styles.label}>
              Calle y Número *
            </label>
            <input
              id="street"
              name="street"
              type="text"
              value={formData.street}
              onChange={handleChange}
              className={styles.input}
              required
              placeholder="Av. Insurgentes 123"
            />
          </div>

          <div className={styles.row}>
            <div className={styles.inputGroup}>
              <label htmlFor="city" className={styles.label}>
                Ciudad *
              </label>
              <input
                id="city"
                name="city"
                type="text"
                value={formData.city}
                onChange={handleChange}
                className={styles.input}
                required
                placeholder="CDMX"
              />
            </div>

            <div className={styles.inputGroup}>
              <label htmlFor="state" className={styles.label}>
                Estado *
              </label>
              <input
                id="state"
                name="state"
                type="text"
                value={formData.state}
                onChange={handleChange}
                className={styles.input}
                required
                placeholder="Ciudad de México"
              />
            </div>
          </div>

          <div className={styles.row}>
            <div className={styles.inputGroup}>
              <label htmlFor="zipCode" className={styles.label}>
                Código Postal *
              </label>
              <input
                id="zipCode"
                name="zipCode"
                type="text"
                value={formData.zipCode}
                onChange={handleChange}
                className={styles.input}
                required
                placeholder="01000"
              />
            </div>

            <div className={styles.inputGroup}>
              <label htmlFor="country" className={styles.label}>
                País *
              </label>
              <input
                id="country"
                name="country"
                type="text"
                value={formData.country}
                onChange={handleChange}
                className={styles.input}
                required
                readOnly
              />
            </div>
          </div>

          <div className={styles.buttonRow}>
            <button
              type="button"
              onClick={handlePrevStep}
              className={styles.backButton}
            >
              Atrás
            </button>
            <button
              type="button"
              onClick={handleNextStep}
              className={styles.nextButton}
              disabled={!validateStep2()}
            >
              Continuar a Pago
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Payment */}
      {step === 3 && (
        <div className={styles.step}>
          <h2 className={styles.stepTitle}>Información de Pago</h2>

          <div className={styles.paymentElement}>
            <PaymentElement />
          </div>

          {message && <div className={styles.errorMessage}>{message}</div>}

          <div className={styles.buttonRow}>
            <button
              type="button"
              onClick={handlePrevStep}
              className={styles.backButton}
              disabled={isProcessing}
            >
              Atrás
            </button>
            <button
              type="submit"
              className={styles.submitButton}
              disabled={
                isProcessing || !stripe || !elements || items.length === 0
              }
            >
              {isProcessing ? (
                <div className={styles.spinner}></div>
              ) : (
                "Pagar Ahora"
              )}
            </button>
          </div>
        </div>
      )}
    </form>
  );
}

export default function CheckoutClient() {
  const [clientSecret, setClientSecret] = useState("");
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { items, isLoaded, clearCart } = useCart();
  const [settings, setSettings] = useState<any>(null);

  // Load site settings
  useEffect(() => {
    fetch("/api/site-settings")
      .then((res) => res.json())
      .then((data) => setSettings(data))
      .catch(() => {
        setSettings({
          shipping: { cost: 150, freeShippingThreshold: 0 },
          tax: { rate: 0.16, included: false },
        });
      });
  }, []);

  useEffect(() => {
    // Check if user is logged in
    fetch("/api/users/me")
      .then((res) => res.json())
      .then((data) => setUser(data.user))
      .catch(() => setUser(null));
  }, []);

  useEffect(() => {
    // Wait for cart to load before creating payment intent
    if (!isLoaded) {
      return;
    }

    // Resetear error cuando items cambie
    setError(null);

    if (items.length === 0) {
      setError("No hay productos en el carrito");
      setLoading(false);
      return;
    }

    fetch("/api/create-payment-intent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: items,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.error) {
          setError(data.error);
          setLoading(false);
          return;
        }
        setClientSecret(data.clientSecret);
        setLoading(false);
      })
      .catch((err) => {
        setError("Error al crear el pago");
        setLoading(false);
      });
  }, [items, isLoaded]);

  // Commented out animation that was causing content to disappear
  // useEffect(() => {
  //   if (containerRef.current && !loading) {
  //     gsap.from(containerRef.current, {
  //       opacity: 0,
  //       scale: 0.95,
  //       duration: 0.8,
  //       ease: "power4.out",
  //     });
  //   }
  // }, [loading]);

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.loadingSpinner}></div>
        <p className={styles.loadingText}>Preparando checkout...</p>
      </div>
    );
  }

  if (error || !clientSecret) {
    return (
      <div className={styles.errorContainer}>
        <h2>Error al inicializar el pago</h2>
        <p>{error || "Por favor, intenta de nuevo más tarde."}</p>
        <button
          onClick={() => (window.location.href = "/carrito")}
          className={styles.errorButton}
        >
          Volver al Carrito
        </button>
      </div>
    );
  }

  const options = {
    clientSecret,
    locale: "es" as const,
    appearance: {
      theme: "night" as const,
      variables: {
        colorPrimary: "#FF0000",
        colorBackground: "#1A1A1A",
        colorText: "#FFFFFF",
        colorDanger: "#C41E3A",
        fontFamily: "system-ui, sans-serif",
        borderRadius: "8px",
      },
    },
  };

  return (
    <div className={styles.container} ref={containerRef}>
      <div className={styles.backgroundOrb1}></div>
      <div className={styles.backgroundOrb2}></div>

      <div className={styles.header}>
        <h1 className={styles.title}>Finalizar Compra</h1>
        <p className={styles.subtitle}>Completa tu pedido de forma segura</p>
      </div>

      <div
        className={styles.content}
        style={{ position: "relative", zIndex: 10 }}
      >
        {clientSecret ? (
          <Elements stripe={stripePromise} options={options} key={clientSecret}>
            <CheckoutForm
              clientSecret={clientSecret}
              user={user}
              items={items}
              clearCart={clearCart}
            />
          </Elements>
        ) : (
          <div style={{ color: "white", textAlign: "center", padding: "2rem" }}>
            <p>Esperando configuración de pago...</p>
          </div>
        )}
      </div>
    </div>
  );
}
