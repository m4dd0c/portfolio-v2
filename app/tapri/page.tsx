import type { Metadata } from "next";
import { Chewy, Yatra_One } from "next/font/google";
import TapriScene from "./tapri-scene";

const signFont = Yatra_One({ weight: "400", subsets: ["devanagari", "latin"] });
/** Letters the buttons and everything people say, and the place names if Trimen is missing. */
const letterFont = Chewy({ weight: "400", subsets: ["latin"], variable: "--font-chewy" });

export const metadata: Metadata = {
  title: "Mohalla",
  description: "A tiny round neighbourhood at golden hour.",
};

export default function TapriPage() {
  return (
    <div className={`${letterFont.className} ${letterFont.variable}`}>
      <TapriScene signFont={signFont.style.fontFamily} />
    </div>
  );
}
