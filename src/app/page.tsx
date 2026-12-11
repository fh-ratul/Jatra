import { Destinations } from "@/components/landing/sections/destinations";
import { Faq } from "@/components/landing/sections/faq";
import { FinalCta } from "@/components/landing/sections/final-cta";
import { Footer } from "@/components/landing/sections/footer";
import { Navbar } from "@/components/landing/sections/navbar";
import { SmoothScroll } from "@/components/landing/smooth-scroll";
import { Story } from "@/components/landing/story/story";

export default function LandingPage() {
  return (
    <SmoothScroll>
      <div className="landing relative flex flex-1 flex-col">
        <Navbar />
        <main className="flex-1">
          <Story />
          <Destinations />
          <Faq />
          <FinalCta />
        </main>
        <Footer />
      </div>
    </SmoothScroll>
  );
}
