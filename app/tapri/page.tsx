import type { Metadata } from "next";
import { Yatra_One } from "next/font/google";
import TapriScene from "./tapri-scene";

const signFont = Yatra_One({ weight: "400", subsets: ["devanagari", "latin"] });

export const metadata: Metadata = {
  title: "Tapri: look test",
  description: "A chai tapri at golden hour.",
};

export default function TapriPage() {
  return <TapriScene signFont={signFont.style.fontFamily} />;
}
