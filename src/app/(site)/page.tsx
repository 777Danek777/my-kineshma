import { HomePage } from "@/components/home-page";
import { getPublishedNews, getPublicCategories } from "@/server/news/public";
import { getPublicAppearance } from "@/server/settings/appearance";
import { getCityPeriodSnapshot } from "@/server/city-clock";

export const dynamic = "force-dynamic";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; view?: string }>;
}) {
  const params = await searchParams;
  const [articles, categories, appearance] = await Promise.all([
    getPublishedNews(),
    getPublicCategories(),
    getPublicAppearance(),
  ]);
  const initialPeriod = await getCityPeriodSnapshot();
  return (
    <HomePage
      key={`${params.category ?? ""}:${params.q ?? ""}:${params.view ?? ""}`}
      articles={articles}
      categories={categories}
      appearance={appearance}
      initialPeriod={initialPeriod}
      demo={false}
      initialCategory={
        typeof params.category === "string" ? params.category : undefined
      }
      initialQuery={typeof params.q === "string" ? params.q.slice(0, 180) : ""}
      initialView={params.view === "photos" || params.view === "resident" || params.view === "events" ? params.view : "all"}
    />
  );
}
