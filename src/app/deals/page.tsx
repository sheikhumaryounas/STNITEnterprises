import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/page-banner";
import { ProductListing } from "@/components/product-listing";
import { dealProducts, maxDiscount } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Deals & Special Offers",
  description: "Reduced prices on hard drives, memory, servers, networking and more.",
};

export default function DealsPage() {
  return (
    <div className="container-page pt-2 pb-10">
      <Breadcrumbs crumbs={[{ label: "Deals" }]} />
      <section className="animate-fade-up on-dark relative mt-1 overflow-hidden rounded-2xl bg-hero-dark p-6 text-white sm:p-10">
        {maxDiscount > 0 && <p className="relative text-[15px] font-semibold text-lime">Up to {maxDiscount}% off</p>}
        <h1 className="relative mt-3 text-[30px] leading-tight font-bold sm:text-[42px]">Deals &amp; Special Offers</h1>
        <p className="relative mt-2 max-w-xl text-lg text-[#c9cfd5]">Reduced prices on enterprise hardware, while stock lasts.</p>
      </section>
      <div className="mt-8">
        <ProductListing
          products={dealProducts}
          emptyState={
            <div className="rounded-2xl bg-surface px-6 py-12 text-center">
              <p className="text-xl font-bold text-foreground">No special offers right now</p>
              <p className="mx-auto mt-1 max-w-md text-muted-foreground">
                Check back soon, or <Link href="/shop" className="font-semibold text-primary underline-offset-2 hover:underline">browse all products</Link>.
              </p>
            </div>
          }
        />
      </div>
    </div>
  );
}
