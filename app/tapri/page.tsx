import type { Metadata } from "next";
import { Kalam, Yatra_One } from "next/font/google";
import TapriScene from "./tapri-scene";

const signFont = Yatra_One({ weight: "400", subsets: ["devanagari", "latin"] });
/** The hand that letters the buttons and everything people say. */
const handFont = Kalam({ weight: ["400", "700"], subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Tapri: look test",
  description: "A chai tapri at golden hour.",
};

export default function TapriPage() {
  return (
    <div className={handFont.className}>
      <TapriScene signFont={signFont.style.fontFamily} />
    </div>
  );
}
