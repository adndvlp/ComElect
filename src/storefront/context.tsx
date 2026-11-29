"use client";

import { createContext, useContext, type ReactNode } from "react";
import { type StoreSettings, publicStoreSettings } from "./settings";

const storefront = createContext(publicStoreSettings());

export function StorefrontProvider({ store, children }: { store: StoreSettings; children: ReactNode }) {
  return <storefront.Provider value={store}>{children}</storefront.Provider>;
}

export const useStorefront = () => useContext(storefront);

