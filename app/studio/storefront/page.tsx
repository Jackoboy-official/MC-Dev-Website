import type { Metadata } from "next";
import { StorefrontBuilder } from "@/components/storefront/StorefrontBuilder";

export const metadata: Metadata = {
  title: "Storefront builder",
  robots: { index: false },
};

export default function StorefrontBuilderPage() {
  return <StorefrontBuilder />;
}
