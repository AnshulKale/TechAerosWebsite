'use client';
import { createContext, useContext } from 'react';

/**
 * StoreDataContext
 *
 * Provides store info and products to all blocks inside the Puck editor
 * and the public Render component. We can't use puck.metadata because
 * Puck 0.18 doesn't support that prop. Instead, we wrap <Puck> and
 * <Render> with this provider (possible only when iframe is disabled).
 */
export const StoreDataContext = createContext({ store: null, products: [] });

export function StoreDataProvider({ store, products, children }) {
  return (
    <StoreDataContext.Provider value={{ store: store ?? null, products: products ?? [] }}>
      {children}
    </StoreDataContext.Provider>
  );
}

/** Hook for blocks to consume store data. */
export function useStoreData() {
  return useContext(StoreDataContext);
}
