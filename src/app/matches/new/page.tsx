import type { Metadata } from "next";
import { NewMatchScreen } from "@/components/match-form";

export const metadata: Metadata = {
  title: "Log a match",
};

export default function NewMatchPage() {
  return <NewMatchScreen />;
}
