"use client";

const TRUST_PILLARS = [
  "Personalized Beauty Services",
  "Hair, Skin & Nail Care",
  "A Welcoming Salon Experience",
  "Convenient Jersey City Location",
];

function MarqueeTrack({ ariaHidden = false }: { ariaHidden?: boolean }) {
  return (
    <ul
      aria-hidden={ariaHidden}
      className="flex items-center shrink-0 gap-10 sm:gap-14 pr-10 sm:pr-14"
    >
      {TRUST_PILLARS.map((item, idx) => (
        <li
          key={`${item}-${idx}`}
          className="flex items-center gap-3.5 whitespace-nowrap text-[11px] sm:text-xs uppercase tracking-[0.18em] text-[#49260F]"
        >
          <span className="text-[#C9974D] font-serif italic text-sm" aria-hidden="true">
            0{idx + 1}
          </span>
          <span>{item}</span>
          <span className="ml-6 sm:ml-10 text-[#C9974D]/60" aria-hidden="true">
            ·
          </span>
        </li>
      ))}
    </ul>
  );
}

export function TrustStrip() {
  return (
    <section
      aria-label="Salon Highlights"
      className="bg-[#FFFFFF] border-y border-[#DFD5CA] py-5 overflow-hidden"
    >
      <div className="animate-editorial-marquee">
        <MarqueeTrack />
        <MarqueeTrack ariaHidden />
      </div>
    </section>
  );
}
