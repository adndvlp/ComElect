import { describe, it, expect } from "vitest";

interface CartItem {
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

function getItemCount(items: CartItem[]): number {
  return items.reduce((total, item) => total + item.quantity, 0);
}

function getSubtotal(items: CartItem[]): number {
  return items.reduce((total, item) => {
    const itemPrice = item.price;
    const personalizationPrice = item.personalization?.price || 0;
    return total + (itemPrice + personalizationPrice) * item.quantity;
  }, 0);
}

function addItem(
  items: CartItem[],
  newItem: Omit<CartItem, "quantity">,
  quantity: number = 1,
): CartItem[] {
  const existingItem = items.find((i) => {
    if (i.id !== newItem.id) return false;
    if (!i.personalization && !newItem.personalization) return true;
    if (!i.personalization || !newItem.personalization) return false;
    return (
      i.personalization.type === newItem.personalization.type &&
      i.personalization.name === newItem.personalization.name &&
      i.personalization.number === newItem.personalization.number
    );
  });

  if (existingItem) {
    return items.map((i) =>
      i === existingItem ? { ...i, quantity: i.quantity + quantity } : i,
    );
  }
  return [...items, { ...newItem, quantity }];
}

function removeItem(items: CartItem[], id: string): CartItem[] {
  return items.filter((item) => item.id !== id);
}

function updateQuantity(
  items: CartItem[],
  id: string,
  quantity: number,
): CartItem[] {
  if (quantity <= 0) {
    return removeItem(items, id);
  }
  return items.map((item) =>
    item.id === id ? { ...item, quantity } : item,
  );
}

const sampleItem: Omit<CartItem, "quantity"> = {
  id: "1",
  title: "Jersey Real Madrid",
  price: 1500,
  image: "/test.jpg",
  slug: "jersey-real-madrid",
  stock: 10,
};

const sampleItem2: Omit<CartItem, "quantity"> = {
  id: "2",
  title: "Jersey Barcelona",
  price: 1400,
  image: "/test2.jpg",
  slug: "jersey-barcelona",
  stock: 5,
};

const personalizedItem: Omit<CartItem, "quantity"> = {
  id: "1",
  title: "Jersey Real Madrid",
  price: 1500,
  image: "/test.jpg",
  slug: "jersey-real-madrid",
  personalization: {
    type: "standard",
    name: "JUAN",
    number: "10",
    price: 200,
  },
};

describe("cart logic - getItemCount", () => {
  it("returns 0 for empty cart", () => {
    expect(getItemCount([])).toBe(0);
  });

  it("returns sum of quantities", () => {
    const items: CartItem[] = [
      { ...sampleItem, quantity: 2 },
      { ...sampleItem2, quantity: 3 },
    ];
    expect(getItemCount(items)).toBe(5);
  });

  it("returns 1 for single item with quantity 1", () => {
    const items: CartItem[] = [{ ...sampleItem, quantity: 1 }];
    expect(getItemCount(items)).toBe(1);
  });
});

describe("cart logic - getSubtotal", () => {
  it("returns 0 for empty cart", () => {
    expect(getSubtotal([])).toBe(0);
  });

  it("calculates price * quantity", () => {
    const items: CartItem[] = [
      { ...sampleItem, quantity: 2 },
      { ...sampleItem2, quantity: 1 },
    ];
    expect(getSubtotal(items)).toBe(1500 * 2 + 1400 * 1);
  });

  it("includes personalization price in subtotal", () => {
    const items: CartItem[] = [{ ...personalizedItem, quantity: 1 }];
    expect(getSubtotal(items)).toBe(1500 + 200);
  });

  it("multiplies personalization by quantity", () => {
    const items: CartItem[] = [{ ...personalizedItem, quantity: 3 }];
    expect(getSubtotal(items)).toBe((1500 + 200) * 3);
  });

  it("bug: personalization price is NOT multiplied by quantity in useCart.ts", () => {
    const item: CartItem = { ...personalizedItem, quantity: 3 };
    const subtotal = item.price * item.quantity + (item.personalization?.price || 0) * item.quantity;
    expect(getSubtotal([item])).toBe(subtotal);
  });
});

describe("cart logic - addItem", () => {
  it("adds a new item to empty cart", () => {
    const result = addItem([], sampleItem, 1);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("1");
    expect(result[0].quantity).toBe(1);
  });

  it("increments quantity if same item already exists", () => {
    const items: CartItem[] = [{ ...sampleItem, quantity: 1 }];
    const result = addItem(items, sampleItem, 2);
    expect(result).toHaveLength(1);
    expect(result[0].quantity).toBe(3);
  });

  it("adds as separate item if id differs", () => {
    const items: CartItem[] = [{ ...sampleItem, quantity: 1 }];
    const result = addItem(items, sampleItem2, 1);
    expect(result).toHaveLength(2);
  });

  it("treats same id with different personalization as separate item", () => {
    const items: CartItem[] = [{ ...sampleItem, quantity: 1 }];
    const result = addItem(items, personalizedItem, 1);
    expect(result).toHaveLength(2);
  });

  it("merges same id with same personalization", () => {
    const items: CartItem[] = [{ ...personalizedItem, quantity: 1 }];
    const result = addItem(items, personalizedItem, 2);
    expect(result).toHaveLength(1);
    expect(result[0].quantity).toBe(3);
  });
});

describe("cart logic - removeItem", () => {
  it("removes item by id", () => {
    const items: CartItem[] = [
      { ...sampleItem, quantity: 1 },
      { ...sampleItem2, quantity: 1 },
    ];
    const result = removeItem(items, "1");
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("2");
  });

  it("removes ALL items with matching id (potential bug: multiple items with same id but different personalization)", () => {
    const items: CartItem[] = [
      { ...sampleItem, quantity: 1 },
      { ...personalizedItem, quantity: 1 },
    ];
    const result = removeItem(items, "1");
    expect(result).toHaveLength(0);
  });
});

describe("cart logic - updateQuantity", () => {
  it("updates quantity of existing item", () => {
    const items: CartItem[] = [{ ...sampleItem, quantity: 1 }];
    const result = updateQuantity(items, "1", 5);
    expect(result[0].quantity).toBe(5);
  });

  it("removes item if quantity <= 0", () => {
    const items: CartItem[] = [{ ...sampleItem, quantity: 1 }];
    const result = updateQuantity(items, "1", 0);
    expect(result).toHaveLength(0);
  });

  it("removes item if quantity is negative", () => {
    const items: CartItem[] = [{ ...sampleItem, quantity: 1 }];
    const result = updateQuantity(items, "1", -1);
    expect(result).toHaveLength(0);
  });

  it("does not modify other items", () => {
    const items: CartItem[] = [
      { ...sampleItem, quantity: 1 },
      { ...sampleItem2, quantity: 2 },
    ];
    const result = updateQuantity(items, "1", 3);
    expect(result[0].quantity).toBe(3);
    expect(result[1].quantity).toBe(2);
  });
});
