"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";

import { useAuth } from "@/components/auth/AuthProvider";
import { ApiError } from "@/lib/api/client";
import type { CartIndexEntry } from "@/lib/api/merch";
import { addToCart, changeCartItem, getCart, isStockRefusal, removeCartItem } from "@/lib/api/store";
import { authHref } from "@/lib/utils/auth-links";
import type { Locale } from "@/lib/utils/locales";
import type { CartLine } from "@/types/merch";

export const CART = ["store", "cart"] as const;

type Identity = Pick<CartLine, "slug" | "colourId" | "size">;

const sameLine = (a: CartLine, b: Identity) => a.slug === b.slug && a.colourId === b.colourId && a.size === b.size;

type CartValue = {
  lines: readonly CartLine[];
  count: number;
  add: (line: CartLine) => Promise<boolean>;
  setQuantity: (slug: string, colourId: string, size: string, quantity: number) => void;
  remove: (slug: string, colourId: string, size: string) => void;
  clear: () => void;
  busy: boolean;
  failed: "network" | "stock" | "unknown" | null;
  clearFailed: () => void;
};

const CartContext = createContext<CartValue | null>(null);

export function CartProvider({
  children,
  index = [],
  locale,
}: {
  children: ReactNode;
  index?: readonly CartIndexEntry[];
  locale: Locale;
}) {
  const { status } = useAuth();
  const router = useRouter();
  const queries = useQueryClient();
  const server = useQuery({ queryKey: CART, queryFn: getCart, enabled: status === "signed-in", refetchOnWindowFocus: true });
  const change = useMutation({
    mutationFn: (send: () => Promise<void>) => send(),
    onError: (e) => {
      if (process.env.NODE_ENV !== "production") console.error("[cart] the change didn't land:", e instanceof ApiError ? `${e.status} ${e.message}` : e);
    },
    onSettled: () => queries.invalidateQueries({ queryKey: CART }),
  });

  const lines = useMemo(() => {
    const byVariant = new Map(index.map((entry) => [entry.variantId, entry]));
    return (server.data ?? []).flatMap((item): CartLine[] => {
      const entry = byVariant.get(item.variant_id);
      return entry
        ? [{ slug: entry.slug, colourId: entry.colourId, size: entry.size, quantity: item.quantity, variantId: item.variant_id }]
        : [];
    });
  }, [server.data, index]);

  const variantFor = useCallback(
    (line: Identity & { variantId?: string }) =>
      line.variantId ?? index.find((entry) => sameLine({ ...entry, quantity: 0 }, line))?.variantId,
    [index],
  );

  const { mutate, mutateAsync, reset: clearFailed } = change;
  const add = useCallback(
    async (line: CartLine) => {
      if (status !== "signed-in") {
        router.push(authHref(locale, "sign-in", window.location.pathname));
        return false;
      }
      const variant = variantFor(line);
      return mutateAsync(() => (variant ? addToCart(variant, line.quantity) : Promise.reject(new Error(`No variant for ${line.slug}`)))).then(
        () => true,
        () => false,
      );
    },
    [status, router, locale, variantFor, mutateAsync],
  );
  const remove = useCallback(
    (slug: string, colourId: string, size: string) => {
      const variant = variantFor({ slug, colourId, size });
      if (variant) mutate(() => removeCartItem(variant));
    },
    [variantFor, mutate],
  );
  const setQuantity = useCallback(
    (slug: string, colourId: string, size: string, quantity: number) => {
      const current = lines.find((line) => sameLine(line, { slug, colourId, size }));
      if (!current?.variantId) return;
      if (quantity < 1) return remove(slug, colourId, size);
      const delta = quantity - current.quantity;
      const variant = current.variantId;
      if (delta) mutate(() => changeCartItem(variant, delta));
    },
    [lines, remove, mutate],
  );
  const clear = useCallback(() => {
    void queries.invalidateQueries({ queryKey: CART });
  }, [queries]);

  const failed = !change.isError
    ? null
    : isStockRefusal(change.error)
      ? "stock"
      : change.error instanceof ApiError && change.error.status === 0
        ? "network"
        : "unknown";

  const value = useMemo<CartValue>(
    () => ({
      lines,
      count: lines.reduce((sum, line) => sum + line.quantity, 0),
      add,
      setQuantity,
      remove,
      clear,
      busy: change.isPending,
      failed,
      clearFailed,
    }),
    [lines, add, setQuantity, remove, clear, change.isPending, failed, clearFailed],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartValue {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used inside <CartProvider>");
  return value;
}
