import type { Metadata } from "next";
import { Chewy, Kalam, Yatra_One } from "next/font/google";
import TapriScene from "./tapri-scene";

const signFont = Yatra_One({ weight: "400", subsets: ["devanagari", "latin"] });
/** The hand that writes everything people say. */
const handFont = Kalam({ weight: ["400", "700"], subsets: ["latin"] });
/** Letters the buttons, and the place names if Trimen is missing. */
const letterFont = Chewy({ weight: "400", subsets: ["latin"], variable: "--font-chewy" });

export const metadata: Metadata = {
  title: "Tapri: look test",
  description: "A chai tapri at golden hour.",
};

export default function TapriPage() {
  return (
    <div className={`${handFont.className} ${letterFont.variable}`}>
      <TapriScene signFont={signFont.style.fontFamily} />
    </div>
  );
}
