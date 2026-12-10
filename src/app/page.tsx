import type { Metadata } from "next";
import { ScorebookScreen } from "@/components/scorebook-screen";

export const metadata: Metadata = {
  title: "Scorebook",
};

export default function Home() {
  return <ScorebookScreen />;
}
