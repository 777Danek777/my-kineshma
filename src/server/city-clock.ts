import "server-only";
import { connection } from "next/server";
import { cityPeriod } from "@/lib/city-time";

/** Request-time clock snapshot, serialized with the page for stable hydration. */
export async function getCityPeriodSnapshot() {
  await connection();
  return cityPeriod(Date.now());
}
