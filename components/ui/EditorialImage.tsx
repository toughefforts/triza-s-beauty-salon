"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface EditorialImageProps {
  src: string;
  alt: string;
  priority?: boolean;
  sizes?: string;
  aspectClass?: string;
  className?: string;
  imgClassName?: string;
  parallax?: boolean;
}

export function EditorialImage({
  src,
  alt,
  priority = false,
  sizes = "(max-width: 768px) 100vw, 50vw",
  aspectClass = "aspect-[4/5]",
  className = "",
  imgClassName = "",
  parallax = false,
}: EditorialImageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mediaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const media = mediaRef.current;
    if (!container || !media) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const mm = gsap.matchMedia();
    mm.add(
      {
        isDesktop: "(min-width: 768px)",
        isMobile: "(max-width: 767px)",
      },
      (context) => {
        const { isDesktop } = context.conditions as { isDesktop: boolean };

        if (!priority) {
          gsap.from(container, {
            clipPath: "inset(6% 0% 6% 0%)",
            opacity: 0.7,
            duration: isDesktop ? 0.9 : 0.7,
            ease: "power3.out",
            clearProps: "clipPath,opacity",
            scrollTrigger: {
              trigger: container,
              start: "top 88%",
              once: true,
            },
          });

          gsap.from(media, {
            scale: isDesktop ? 1.07 : 1.04,
            duration: isDesktop ? 1.05 : 0.8,
            ease: "power2.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: container,
              start: "top 88%",
              once: true,
            },
          });
        }

        if (parallax && isDesktop) {
          gsap.to(media, {
            yPercent: 6,
            ease: "none",
            scrollTrigger: {
              trigger: container,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          });
        }
      }
    );

    return () => mm.revert();
  }, [priority, parallax]);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden bg-[#E7D8CB]/40 ${aspectClass} ${className}`}
    >
      <div ref={mediaRef} className="absolute inset-0 will-change-transform">
        <Image
          src={src}
          alt={alt}
          fill
          priority={priority}
          sizes={sizes}
          onLoad={() => ScrollTrigger.refresh()}
          className={`object-cover object-center transition-transform duration-700 ease-out ${imgClassName}`}
        />
      </div>
    </div>
  );
}
