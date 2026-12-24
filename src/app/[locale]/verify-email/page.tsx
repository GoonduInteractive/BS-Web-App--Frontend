import { notFound, redirect } from "next/navigation";

import { isLocale } from "@/lib/utils/locales";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const query = await searchParams;
  const keep = new URLSearchParams();
  for (const key of ["email", "code"]) {
    const value = query[key];
    if (typeof value === "string") keep.set(key, value);
  }
  redirect(`/${locale}/confirm-email${keep.size ? `?${keep}` : ""}`);
}
