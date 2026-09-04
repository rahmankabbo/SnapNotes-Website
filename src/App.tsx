import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import ProblemSolution from "@/components/ProblemSolution";
import Features from "@/components/Features";
import ProductShowcase from "@/components/ProductShowcase";
import HowItWorks from "@/components/HowItWorks";
import UseCases from "@/components/UseCases";
import WhySnapNotes from "@/components/WhySnapNotes";
import BrowserSupport from "@/components/BrowserSupport";
import GitHubSection from "@/components/GitHubSection";
import Privacy from "@/components/Privacy";
import FAQ from "@/components/FAQ";
import FinalCTA from "@/components/FinalCTA";
import Footer from "@/components/Footer";

export default function App() {
  return (
    <>
      <Navbar />
      <main id="main">
        <Hero />
        <WhySnapNotes />
        <ProblemSolution />
        <Features />
        <ProductShowcase />
        <HowItWorks />
        <UseCases />
        <BrowserSupport />
        <GitHubSection />
        <Privacy />
        <FAQ />
      </main>
      <FinalCTA />
      <Footer />
    </>
  );
}
