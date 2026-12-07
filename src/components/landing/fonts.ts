import { Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";

const spaceGrotesk = Space_Grotesk({ variable: "--font-space-grotesk", subsets: ["latin"] });
const plusJakarta = Plus_Jakarta_Sans({ variable: "--font-plus-jakarta", subsets: ["latin"] });

/** Font variables for the landing page; put on its root element next to the `landing` class. */
export const landingFonts = `${spaceGrotesk.variable} ${plusJakarta.variable}`;
