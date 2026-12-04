import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductView from "../_components/ProductView";
import { PRODUCT_IDS, catalogueItem, factsFor, isProductId, leanFacts, leanProduct } from "../_lib/catalogue";
import { productPage, productSuggestions } from "../_lib/service";

export function generateStaticParams() {
  return PRODUCT_IDS.map((productId) => ({ productId }));
}

export async function generateMetadata({ params }: PageProps<"/sport/[productId]">): Promise<Metadata> {
  const { productId } = await params;
  const product = isProductId(productId) ? leanProduct(productId) : null;
  return { title: product ? `${product.name} · Decathlon Smart Description` : "Produit introuvable" };
}

// Server side: the big catalogue files are read here; the client only gets the fields the page renders.
// The first render is the anonymous visitor's page (accessible default level, French); ProductView
// fetches it again from /sport/api once the local profile and language are known.
export default async function SportProductPage({ params }: PageProps<"/sport/[productId]">) {
  const { productId } = await params;
  if (!isProductId(productId)) notFound();
  const product = leanProduct(productId);
  const facts = factsFor(productId);
  if (!product || !facts) notFound();
  return (
    <ProductView
      productId={productId}
      product={product}
      facts={leanFacts(facts)}
      item={catalogueItem(productId)}
      initialPage={productPage(productId, null, "fr")}
      initialSuggestions={productSuggestions(productId, null, "fr")}
    />
  );
}
