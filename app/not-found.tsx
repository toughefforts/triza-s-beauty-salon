import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export default function NotFound() {
  return (
    <section className="py-28 lg:py-36 bg-[#F9F6F0]">
      <div className="editorial-container max-w-2xl text-center space-y-6">
        <p className="editorial-eyebrow text-[#C9974D]">Page Not Found · 404</p>
        <h1 className="font-serif text-5xl sm:text-6xl text-[#49260F]">
          This page could not be <span className="italic">found.</span>
        </h1>
        <p className="text-base text-[#75675E] leading-relaxed">
          The page you are looking for may have moved. Explore our beauty services or book your
          next visit in Jersey City below.
        </p>
        <div className="flex flex-wrap justify-center gap-4 pt-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 bg-[#49260F] text-[#F9F6F0] px-7 py-4 text-xs uppercase tracking-[0.16em] font-medium"
          >
            <span>Return Home</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/services"
            className="inline-flex items-center gap-2 border border-[#49260F]/35 text-[#49260F] px-7 py-4 text-xs uppercase tracking-[0.16em] font-medium"
          >
            <span>Explore Services</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
