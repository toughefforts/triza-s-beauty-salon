"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2 } from "lucide-react";
import { trackEvent } from "@/lib/analytics";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name."),
  email: z.string().trim().email("Please enter a valid email address."),
  phone: z.string().trim().min(7, "Please enter a valid phone number."),
  message: z.string().trim().min(10, "Please share a brief message (at least 10 characters)."),
  website: z.string().max(0).optional(),
});

type ContactValues = z.infer<typeof contactSchema>;

export function ContactForm() {
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [serverMsg, setServerMsg] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
  });

  const onSubmit = async (values: ContactValues) => {
    setStatus("submitting");
    setServerMsg("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "contact", ...values }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setStatus("error");
        setServerMsg(data.error || "Unable to send your message right now.");
        return;
      }
      trackEvent("contact_form_submit", { status: "success" });
      setStatus("success");
      setServerMsg(data.message);
      reset();
    } catch {
      setStatus("error");
      setServerMsg("Network error. Please call the salon directly.");
    }
  };

  if (status === "success") {
    return (
      <div className="bg-[#FFFFFF] border border-[#C9974D] p-8 space-y-3">
        <div className="flex items-center gap-2 text-[#49260F]">
          <CheckCircle2 className="h-5 w-5 text-[#C9974D]" aria-hidden="true" />
          <h3 className="font-serif text-2xl">Message Sent</h3>
        </div>
        <p className="text-sm text-[#24201D] leading-relaxed">{serverMsg}</p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="bg-[#FFFFFF] border border-[#DFD5CA] p-8 sm:p-10 space-y-5"
    >
      <h2 className="font-serif text-3xl text-[#49260F]">Send an Enquiry</h2>

      {/* Honeypot field */}
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
        {...register("website")}
      />

      <div>
        <label
          htmlFor="contact-name"
          className="block text-xs uppercase tracking-[0.14em] text-[#49260F] mb-2"
        >
          Full Name *
        </label>
        <input
          id="contact-name"
          type="text"
          {...register("name")}
          className="w-full bg-[#F9F6F0] border border-[#DFD5CA] px-4 py-3 text-sm focus:border-[#49260F] focus:outline-none"
        />
        {errors.name && <p className="text-xs text-red-700 mt-1">{errors.name.message}</p>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label
            htmlFor="contact-email"
            className="block text-xs uppercase tracking-[0.14em] text-[#49260F] mb-2"
          >
            Email Address *
          </label>
          <input
            id="contact-email"
            type="email"
            {...register("email")}
            className="w-full bg-[#F9F6F0] border border-[#DFD5CA] px-4 py-3 text-sm focus:border-[#49260F] focus:outline-none"
          />
          {errors.email && <p className="text-xs text-red-700 mt-1">{errors.email.message}</p>}
        </div>

        <div>
          <label
            htmlFor="contact-phone"
            className="block text-xs uppercase tracking-[0.14em] text-[#49260F] mb-2"
          >
            Phone Number *
          </label>
          <input
            id="contact-phone"
            type="tel"
            {...register("phone")}
            className="w-full bg-[#F9F6F0] border border-[#DFD5CA] px-4 py-3 text-sm focus:border-[#49260F] focus:outline-none"
          />
          {errors.phone && <p className="text-xs text-red-700 mt-1">{errors.phone.message}</p>}
        </div>
      </div>

      <div>
        <label
          htmlFor="contact-message"
          className="block text-xs uppercase tracking-[0.14em] text-[#49260F] mb-2"
        >
          Message *
        </label>
        <textarea
          id="contact-message"
          rows={4}
          {...register("message")}
          placeholder="How can we help with your upcoming visit?"
          className="w-full bg-[#F9F6F0] border border-[#DFD5CA] px-4 py-3 text-sm focus:border-[#49260F] focus:outline-none"
        />
        {errors.message && <p className="text-xs text-red-700 mt-1">{errors.message.message}</p>}
      </div>

      {status === "error" && (
        <p className="text-xs text-red-700 bg-red-50 border border-red-200 p-3">{serverMsg}</p>
      )}

      <button
        type="submit"
        disabled={status === "submitting"}
        className="w-full bg-[#49260F] text-[#F9F6F0] hover:bg-[#341908] disabled:opacity-60 py-4 text-xs uppercase tracking-[0.16em] font-medium transition-colors cursor-pointer"
      >
        {status === "submitting" ? "Sending..." : "Send Message"}
      </button>
    </form>
  );
}
