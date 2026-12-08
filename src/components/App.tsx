import Navigation from "./Navigation";
import Hero from "./hero/Hero";
import About from "./sections/About";
import Skills from "./sections/Skills";
import Work from "./sections/Work";
import Experience from "./sections/Experience";
import Achievements from "./sections/Achievements";
import Contact from "./sections/Contact";
import Backdrop from "./ui/Backdrop";
import RevealObserver from "./ui/RevealObserver";
import TextFx from "./ui/TextFx";
import BackToTop from "./ui/BackToTop";
import { ScrollProvider } from "@/lib/scroll";

export default function App() {
  return (
    <>
      <ScrollProvider />
      <RevealObserver />
      <TextFx />
      <Backdrop />
      <Navigation />
      <BackToTop />
      <main>
        <Hero />
        <About />
        <Skills />
        <Work />
        <Experience />
        <Achievements />
        <Contact />
      </main>
    </>
  );
}
