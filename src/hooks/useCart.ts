"use client";

import { useState, useEffect } from "react";
import { useAuth } from "./useAuth";

export interface CartItem {
  id: string;
  title: string;
  price: number;
  quantity: number;
  image: string;
  slug: string;
  stock?: number;
  personalization?: {
    type: "standard" | "official";
    name: string;
    number: string;
    price: number;
  };
}

const CART_STORAGE_KEY = "mrv-cart";

export function useCart() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const { user } = useAuth();

  // Load cart - from DB if authenticated, localStorage if guest
  useEffect(() => {
    const loadCart = async () => {
      setIsLoaded(false);

      try {
        if (user) {
          // Usuario autenticado: cargar desde DB
          const res = await fetch("/api/cart");

          if (res.ok) {
            const data = await res.json();

            const dbItems =
              data.items?.map((item: any) => ({
                id: String(item.product.id),
                title: item.product.title || item.product.name,
                price: item.product.price,
                quantity: item.quantity,
                image: item.product.images?.[0]?.image?.url,
                slug: item.product.slug,
                personalization: item.personalization?.type
                  ? {
                      type: item.personalization.type,
                      name: item.personalization.name || "",
                      number: item.personalization.number || "",
                      price: item.personalization.price || 0,
                    }
                  : undefined,
              })) || [];

            setItems(dbItems);

            // Migrar items de localStorage a DB si existen
            const localCart = localStorage.getItem(CART_STORAGE_KEY);
            if (localCart) {
              const localItems = JSON.parse(localCart);
              if (localItems.length > 0) {
                // Combinar items locales con DB
                const combined = [...dbItems];
                localItems.forEach((localItem: CartItem) => {
                  const existingIndex = combined.findIndex(
                    (item) => item.id === localItem.id,
                  );
                  if (existingIndex >= 0) {
                    combined[existingIndex].quantity += localItem.quantity;
                  } else {
                    combined.push(localItem);
                  }
                });
                setItems(combined);
                await syncCart(combined);
                localStorage.removeItem(CART_STORAGE_KEY);
              }
            }

            setIsLoaded(true);
            window.dispatchEvent(new Event("cart-updated"));
          } else {
            // Si falla la autenticación, usar localStorage
            const savedCart = localStorage.getItem(CART_STORAGE_KEY);
            if (savedCart) {
              try {
                setItems(JSON.parse(savedCart));
              } catch (error) {
                console.error("Error loading cart from localStorage:", error);
              }
            }
            setIsLoaded(true);
            window.dispatchEvent(new Event("cart-updated"));
          }
        } else {
          // Invitado: usar localStorage
          const savedCart = localStorage.getItem(CART_STORAGE_KEY);
          if (savedCart) {
            try {
              setItems(JSON.parse(savedCart));
            } catch (error) {
              console.error("Error loading cart:", error);
            }
          }
          setIsLoaded(true);
          window.dispatchEvent(new Event("cart-updated"));
        }
      } catch (error) {
        console.error("Error cargando carrito:", error);
        const savedCart = localStorage.getItem(CART_STORAGE_KEY);
        if (savedCart) {
          setItems(JSON.parse(savedCart));
        }
        setIsLoaded(true);
        window.dispatchEvent(new Event("cart-updated"));
      }
    };

    loadCart();
  }, [user]);

  // Sync cart to DB or localStorage
  const syncCart = async (newItems: CartItem[]) => {
    if (user) {
      try {
        const response = await fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: newItems.map((item) => ({
              product: Number(item.id),
              quantity: item.quantity,
              personalization: item.personalization || undefined,
            })),
          }),
        });

        if (!response.ok) {
          throw new Error("Error al sincronizar carrito");
        }

        // Emitir evento después de sincronizar exitosamente
        window.dispatchEvent(new Event("cart-updated"));
      } catch (error) {
        console.error("Error sincronizando carrito:", error);
        // Fallback a localStorage
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(newItems));
        window.dispatchEvent(new Event("cart-updated"));
      }
    } else {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(newItems));
      window.dispatchEvent(new Event("cart-updated"));
    }
  };

  const addItem = async (
    item: Omit<CartItem, "quantity">,
    quantity: number = 1,
  ) => {
    const newItems = [...items];

    // Buscar item existente considerando la personalización
    const existingItem = newItems.find((i) => {
      if (i.id !== item.id) return false;

      // Si ninguno tiene personalización, son el mismo item
      if (!i.personalization && !item.personalization) return true;

      // Si solo uno tiene personalización, son diferentes
      if (!i.personalization || !item.personalization) return false;

      // Ambos tienen personalización, comparar los detalles
      return (
        i.personalization.type === item.personalization.type &&
        i.personalization.name === item.personalization.name &&
        i.personalization.number === item.personalization.number
      );
    });

    if (existingItem) {
      existingItem.quantity += quantity;
    } else {
      newItems.push({ ...item, quantity });
    }

    setItems(newItems);
    await syncCart(newItems);
  };

  const updateQuantity = async (id: string, quantity: number) => {
    if (quantity <= 0) {
      await removeItem(id);
      return;
    }

    const newItems = items.map((item) =>
      item.id === id ? { ...item, quantity } : item,
    );
    setItems(newItems);
    await syncCart(newItems);
  };

  const removeItem = async (id: string) => {
    const newItems = items.filter((item) => item.id !== id);
    setItems(newItems);
    await syncCart(newItems);
  };

  const clearCart = async () => {
    setItems([]);
    if (user) {
      try {
        await fetch("/api/cart", { method: "DELETE" });
      } catch (error) {
        console.error("Error limpiando carrito:", error);
      }
    } else {
      localStorage.removeItem(CART_STORAGE_KEY);
    }
    window.dispatchEvent(new Event("cart-updated"));
  };

  const getItemCount = () => {
    return items.reduce((total, item) => total + item.quantity, 0);
  };

  const getSubtotal = () => {
    return items.reduce((total, item) => {
      const itemPrice = item.price;
      const personalizationPrice = item.personalization?.price || 0;
      return total + (itemPrice + personalizationPrice) * item.quantity;
    }, 0);
  };

  const getTotal = async () => {
    const subtotal = getSubtotal();

    // Get dynamic settings from API
    try {
      const res = await fetch("/api/site-settings");
      if (res.ok) {
        const settings = await res.json();
        const shipping =
          subtotal > 0 &&
          (settings.shipping.freeShippingThreshold === 0 ||
            subtotal < settings.shipping.freeShippingThreshold)
            ? settings.shipping.cost
            : 0;
        return subtotal + shipping;
      }
    } catch (error) {
      // Fallback to defaults
    }

    const shipping = subtotal > 0 ? 150 : 0;
    const tax = subtotal * 0.16;
    return subtotal + shipping + tax;
  };

  return {
    items,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    itemCount: getItemCount(),
    subtotal: getSubtotal(),
    total: getTotal(),
    isLoaded,
  };
}
