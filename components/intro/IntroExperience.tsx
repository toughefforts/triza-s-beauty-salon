"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import gsap from "gsap";

const INTRO_SESSION_KEY = "trizas_intro_played";
const STATEMENT_WORDS = [
  { text: "Beauty,", italic: false, gold: false },
  { text: "Refined.", italic: true, gold: false },
  { text: "Confidence,", italic: false, gold: false },
  { text: "Redefined.", italic: true, gold: true },
];

function signalIntroComplete() {
  if (typeof window === "undefined") return;
  delete document.documentElement.dataset.introPending;
  document.body.style.overflow = "";
  window.dispatchEvent(new CustomEvent("trizas:intro-complete"));
}

export function IntroExperience() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const finishedRef = useRef(false);

  const finishIntro = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, "1");
    } catch {
      // Ignore storage errors in restricted environments
    }
    signalIntroComplete();
    setVisible(false);
  }, []);

  const handleSkip = useCallback(() => {
    tlRef.current?.kill();
    tlRef.current = null;
    finishIntro();
  }, [finishIntro]);

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let alreadyPlayed = false;
    try {
      alreadyPlayed = sessionStorage.getItem(INTRO_SESSION_KEY) === "1";
    } catch {
      alreadyPlayed = false;
    }

    if (pathname !== "/" || alreadyPlayed || prefersReduced) {
      signalIntroComplete();
      return;
    }

    finishedRef.current = false;
    document.body.style.overflow = "hidden";
    setVisible(true);

    // Safety guard so the intro can never remain stuck
    const safetyTimer = window.setTimeout(() => {
      handleSkip();
    }, 4200);

    return () => {
      window.clearTimeout(safetyTimer);
      document.body.style.overflow = "";
    };
  }, [pathname, handleSkip]);

  useEffect(() => {
    if (!visible) return;
    const el = overlayRef.current;
    if (!el) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          finishIntro();
        },
      });

      // Stage 01: Full-screen luxury backdrop reveal + ambient champagne glow + central golden hairline + eyebrow
      tl.fromTo(
        ".intro-backdrop",
        { scale: 1.06, opacity: 0 },
        { scale: 1.02, opacity: 1, duration: 0.75, ease: "power2.out" }
      )
        .fromTo(
          ".intro-glow",
          { opacity: 0, scale: 0.85 },
          { opacity: 1, scale: 1, duration: 0.65, ease: "power2.out" },
          "<0.05"
        )
        .fromTo(
          ".intro-line",
          { scaleX: 0, opacity: 0 },
          { scaleX: 1, opacity: 1, duration: 0.6, ease: "power3.inOut" },
          "<0.08"
        )
        .fromTo(
          ".intro-eyebrow",
          { y: 10, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.45, ease: "power3.out" },
          "-=0.35"
        )
        // Stage 02: Original Triza's Beauty Salon logo reveal via mask + scale
        .fromTo(
          ".intro-logo",
          {
            clipPath: "inset(100% 0% 0% 0%)",
            y: 14,
            scale: 0.94,
            opacity: 0,
          },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.75,
            ease: "power4.out",
          },
          "-=0.2"
        )
        // Stage 03: Word-by-word brand statement reveal
        .fromTo(
          ".intro-word",
          { y: 18, opacity: 0, letterSpacing: "0.04em" },
          {
            y: 0,
            opacity: 1,
            letterSpacing: "0em",
            duration: 0.5,
            stagger: 0.09,
            ease: "power3.out",
          },
          "-=0.35"
        )
        // Stage 04: Gentle depth settle of the full-screen backdrop
        .to(
          ".intro-backdrop",
          {
            scale: 1,
            duration: 0.75,
            ease: "power2.out",
          },
          "-=0.35"
        )
        // Stage 05: Coordinated exit into homepage hero
        .to(
          ".intro-content",
          {
            y: -18,
            opacity: 0,
            duration: 0.45,
            ease: "power2.in",
          },
          "+=0.15"
        )
        .add(() => {
          // Trigger Header & Hero entrance right as the curtain begins lifting
          delete document.documentElement.dataset.introPending;
          document.body.style.overflow = "";
          window.dispatchEvent(new CustomEvent("trizas:intro-complete"));
        }, "-=0.12")
        .to(el, {
          clipPath: "inset(0% 0% 100% 0%)",
          duration: 0.7,
          ease: "expo.inOut",
        });

      tlRef.current = tl;
    }, el);

    return () => {
      tlRef.current?.kill();
      tlRef.current = null;
      ctx.revert();
    };
  }, [visible, finishIntro]);

  if (!visible) return null;

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-label="Triza’s Beauty Salon Welcome"
      className="fixed inset-0 z-[120] bg-[#F9F6F0] flex flex-col items-center justify-center overflow-hidden px-6 select-none"
    >
      {/* Full-Screen Luxury Silk & Ivory Backdrop */}
      <div
        aria-hidden="true"
        className="intro-backdrop pointer-events-none absolute inset-0 opacity-0 will-change-transform"
      >
        <Image
          src="/images/intro/trizas-intro-luxury-backdrop.webp"
          alt=""
          fill
          priority
          fetchPriority="high"
          sizes="100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-[#F9F6F0]/45" />
      </div>

      {/* Subtle Champagne Gold Ambient Radial Glow */}
      <div
        aria-hidden="true"
        className="intro-glow pointer-events-none absolute w-[min(78vw,640px)] h-[min(78vw,640px)] rounded-full opacity-0"
        style={{
          background:
            "radial-gradient(circle, rgba(201,151,77,0.16) 0%, rgba(231,216,203,0.18) 45%, rgba(249,246,240,0) 75%)",
        }}
      />

      {/* Centered Luxury Brand Composition */}
      <div className="intro-content relative z-10 flex flex-col items-center text-center max-w-2xl w-full space-y-6">
        <p className="intro-eyebrow opacity-0 text-[11px] sm:text-xs uppercase tracking-[0.26em] text-[#75675E]">
          Jersey City · New Jersey
        </p>

        <div
          aria-hidden="true"
          className="intro-line opacity-0 w-24 sm:w-32 h-px origin-center bg-gradient-to-r from-transparent via-[#C9974D] to-transparent"
        />

        <div className="intro-logo opacity-0 py-1">
          <Image
            src="/images/brand/trizas-beauty-salon-logo.png"
            alt="Triza’s Beauty Salon"
            width={280}
            height={88}
            priority
            className="h-14 sm:h-20 w-auto object-contain mx-auto"
          />
        </div>

        <div
          aria-hidden="true"
          className="intro-line opacity-0 w-40 sm:w-56 h-px origin-center bg-gradient-to-r from-transparent via-[#C9974D] to-transparent"
        />

        <p className="font-serif text-2xl sm:text-4xl text-[#49260F] tracking-tight leading-snug flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1">
          {STATEMENT_WORDS.map((word) => (
            <span
              key={word.text}
              className={`intro-word opacity-0 inline-block ${word.italic ? "italic" : ""} ${
                word.gold ? "text-[#C9974D]" : ""
              }`}
            >
              {word.text}
            </span>
          ))}
        </p>
      </div>

      {/* Discreet Skip Intro Control */}
      <button
        type="button"
        onClick={handleSkip}
        className="absolute bottom-8 pb-[env(safe-area-inset-bottom)] z-20 text-[11px] uppercase tracking-[0.22em] text-[#75675E] hover:text-[#49260F] transition-colors cursor-pointer px-4 py-2"
      >
        Skip Intro
      </button>
    </div>
  );
}
