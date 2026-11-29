"use client";

import { useState, useEffect, useCallback } from "react";
import type { Cart } from "@/payload-types";
import { minorToMajor, type Currency } from "@/src/commerce/money";
import { useAuth } from "./useAuth";

export interface CartItem {
  id: string;
  title: string;
  price: number;
  quantity: number;
  image: string;
  slug: string;
  stock?: number;
  size?: string;
  lineId?: string;
  variantId?: number;
  currency?: Currency;
  optionsLabel?: string;
  personalization?: {
    type: "standard" | "official";
    name: string;
    number: string;
    price: number;
  };
}

const CART_STORAGE_KEY = "mrv-cart";

function storedCart() {
  try {
    const saved = localStorage.getItem(CART_STORAGE_KEY);
    if (!saved) return [];
    const items: CartItem[] = JSON.parse(saved);
    if (!Array.isArray(items)) return [];
    const normalized = items.map((item) => item.lineId ? item : { ...item, lineId: crypto.randomUUID() });
    if (items.some((item) => !item.lineId)) localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(normalized));
    return normalized;
  } catch {
    return [];
  }
}

export function cartLineIdentity(item: CartItem) {
  const p = item.personalization;
  return JSON.stringify([item.id, item.variantId ?? null, item.size ?? "", p?.type ?? "", p?.name ?? "", p?.number ?? ""]);
}

export function remainingCart<T extends CartItem>(current: T[], purchased: CartItem[]) {
  return current.filter((item) => !purchased.some((line) =>
    line.lineId === item.lineId && cartLineIdentity(line) === cartLineIdentity(item) && line.quantity === item.quantity));
}

export function useCart() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const { user, loading: authLoading } = useAuth();

  useEffect(() => {
    if (authLoading) return;
    const loadCart = async () => {
      setIsLoaded(false);

      try {
        if (user) {
          const res = await fetch("/api/cart");

          if (res.ok) {
            const data: Pick<Cart, "items"> = await res.json();
            const dbItems = (data.items ?? []).flatMap(({ product, variant, id, quantity, size, personalization }): CartItem[] => {
              if (typeof product !== "object" || !product?.isActive) return [];
              const image = product.images?.[0]?.image;
              const selected = typeof variant === "object" ? variant : undefined;
              const currency = selected?.currency === "USD" || selected?.currency === "JPY" ? selected.currency : "MXN";
              return [{
                lineId: id ?? undefined, id: String(product.id), title: product.title,
                variantId: typeof variant === "number" ? variant : selected?.id, currency,
                price: selected ? minorToMajor(selected.priceMinor, currency) : product.price,
                optionsLabel: selected?.options?.map(({ name, value }) => `${name}: ${value}`).join(" · "),
                quantity, size: size ?? undefined, image: (typeof image === "object" && image?.url) || "",
                slug: product.slug, stock: (selected && !selected.isBase ? selected.stock : product.stock) ?? undefined,
                personalization: personalization?.type ? {
                  type: personalization.type, name: personalization.name ?? "", number: personalization.number ?? "",
                  price: personalization.price ?? 0,
                } : undefined,
              }];
            });
            const localItems = storedCart();
            const combined = [...dbItems];
            for (const local of localItems) {
              const existing = combined.findIndex((line) => cartLineIdentity(line) === cartLineIdentity(local));
              if (existing < 0) combined.push(local);
              else if (combined[existing].lineId !== local.lineId) {
                combined[existing] = { ...local, quantity: combined[existing].quantity + local.quantity };
              }
            }
            setItems(combined);
            if (localItems.length && await syncCart(combined)) localStorage.removeItem(CART_STORAGE_KEY);
          } else {
            setItems(storedCart());
          }
        } else {
          setItems(storedCart());
        }
      } catch {
        setItems(storedCart());
      } finally {
        setIsLoaded(true);
        window.dispatchEvent(new Event("cart-updated"));
      }
    };

    loadCart();
  }, [user, authLoading]);

  const syncCart = async (newItems: CartItem[]) => {
    if (user) {
      try {
        const response = await fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: newItems.map((item) => ({
              id: item.lineId,
              product: Number(item.id),
              variant: item.variantId,
              quantity: item.quantity,
              size: item.size,
              personalization: item.personalization || undefined,
            })),
          }),
        });

        if (!response.ok) {
          throw new Error("Error al sincronizar carrito");
        }

        window.dispatchEvent(new Event("cart-updated"));
        return true;
      } catch {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(newItems));
        window.dispatchEvent(new Event("cart-updated"));
        return false;
      }
    } else {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(newItems));
      window.dispatchEvent(new Event("cart-updated"));
      return true;
    }
  };

  const addItem = async (
    item: Omit<CartItem, "quantity">,
    quantity: number = 1,
  ) => {
    const newItems = [...items];

    const incoming = { ...item, quantity, lineId: crypto.randomUUID() };
    const existing = newItems.findIndex((line) => cartLineIdentity(line) === cartLineIdentity(incoming));

    if (existing >= 0) {
      newItems[existing] = { ...incoming, quantity: newItems[existing].quantity + quantity };
    } else {
      newItems.push(incoming);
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
      (item.lineId ?? cartLineIdentity(item)) === id ? { ...item, quantity, lineId: crypto.randomUUID() } : item,
    );
    setItems(newItems);
    await syncCart(newItems);
  };

  const removeItem = async (id: string) => {
    const index = items.findIndex((item) => (item.lineId ?? cartLineIdentity(item)) === id);
    if (index === -1) return;
    const newItems = [...items];
    newItems.splice(index, 1);
    setItems(newItems);
    await syncCart(newItems);
  };

  const removePurchased = useCallback(async (reference: string, purchased: CartItem[]) => {
    if (user) {
      const response = await fetch("/api/cart/settle", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference, items: purchased.map(({ id, variantId, lineId, quantity, size, personalization }) => ({
          product: Number(id), variant: variantId, id: lineId, quantity, size, personalization,
        })) }),
      });
      if (!response.ok) throw new Error("No pudimos actualizar el carrito.");
    } else {
      const remaining = remainingCart(storedCart(), purchased);
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(remaining));
      setItems(remaining);
    }
    window.dispatchEvent(new Event("cart-updated"));
  }, [user]);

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

  const getItemCount = useCallback(() => {
    return items.reduce((total, item) => total + item.quantity, 0);
  }, [items]);

  const getSubtotal = useCallback(() => {
    return items.reduce((total, item) => {
      const itemPrice = item.price;
      const personalizationPrice = item.personalization?.price || 0;
      return total + (itemPrice + personalizationPrice) * item.quantity;
    }, 0);
  }, [items]);

  const getTotal = useCallback(async () => {
    const subtotal = items.reduce((total, item) => {
      const itemPrice = item.price;
      const personalizationPrice = item.personalization?.price || 0;
      return total + (itemPrice + personalizationPrice) * item.quantity;
    }, 0);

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
    } catch {
      // Fallback to defaults
    }

    const shipping = subtotal > 0 ? 150 : 0;
    return subtotal + shipping;
  }, [items]);

  return {
    items,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    removePurchased,
    itemCount: getItemCount(),
    subtotal: getSubtotal(),
    getTotal,
    isLoaded,
  };
}
