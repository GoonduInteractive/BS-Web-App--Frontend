import { notFound } from "next/navigation";

import { CartProvider } from "@/components/merch/CartProvider";
import { orOnRequest } from "@/lib/api/build";
import { getCartIndex } from "@/lib/api/merch";
import { isHidden } from "@/lib/hidden-sections";
import { isLocale } from "@/lib/utils/locales";

export default async function MerchLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  if (isHidden("merch")) return children;
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <CartProvider index={await orOnRequest("merch (cart index)", getCartIndex)} locale={locale}>
      {children}
    </CartProvider>
  );
}
