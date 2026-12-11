import { getBoxes, getKpis } from "@/lib/data";
import HomeClient from "@/components/home-client";

export const dynamic = "force-dynamic";

export default async function Page() {
  const [kpis, boxes] = await Promise.all([getKpis(), getBoxes()]);
  return <HomeClient kpis={kpis} boxes={boxes.slice(0, 4)} />;
}
