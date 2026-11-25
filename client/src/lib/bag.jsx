// The shopping bag. It lives in localStorage and holds only product ids and quantities;
// names and prices always come fresh from the server.
import { createContext, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'aaron-bag';
export const MAX_QUANTITY_PER_WATCH = 2;

// checkoutKey names this bag. Sending the same key twice can't create two orders.
const emptyBag = () => ({ checkoutKey: crypto.randomUUID(), items: [], reference: null });

function loadBag() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? emptyBag();
  } catch {
    return emptyBag();
  }
}

const BagContext = createContext(null);

export function BagProvider({ children }) {
  const [bag, setBag] = useState(loadBag);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bag));
  }, [bag]);

  function setQuantity(productId, quantity) {
    setBag((current) => {
      const others = current.items.filter((item) => item.productId !== productId);
      const items = quantity > 0 ? [...others, { productId, quantity }] : others;
      return { ...current, items };
    });
  }

  // The reference of the order being paid for, so the order page knows when to empty this bag.
  const rememberOrder = (reference) => setBag((current) => ({ ...current, reference }));

  function emptyAfterPayment(reference) {
    setBag((current) => (current.reference === reference ? emptyBag() : current));
  }

  const value = { ...bag, setQuantity, rememberOrder, emptyAfterPayment };
  return <BagContext.Provider value={value}>{children}</BagContext.Provider>;
}

export const useBag = () => useContext(BagContext);

// Joins the bag with fresh product details. Watches that left the shop are dropped.
export function bagLines(items, products) {
  return items
    .map((item) => ({ ...item, product: products.find(({ id }) => id === item.productId) }))
    .filter((line) => line.product)
    .sort((a, b) => a.productId - b.productId);
}

export const bagTotal = (lines) =>
  lines.reduce((sum, line) => sum + line.product.priceKobo * line.quantity, 0);
