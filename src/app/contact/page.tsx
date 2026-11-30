"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/Button";
import { FloatingElement } from "@/components/stickers/FloatingElement";
import { Star } from "@/components/stickers/Decorations";
import { Instagram, Twitter, Facebook } from "@/components/stickers/SocialIcons";
import { Mail, Clock, CheckCircle2, MessageCircle } from "lucide-react";
import { SOCIAL_LINKS } from "@/lib/social";
import { openChatWidget } from "@/components/chat/chat-bus";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError("Nama, email, dan pesan wajib diisi.");
      return;
    }

    const mailSubject = subject.trim() || `Pesan dari ${name.trim()} — Doodaily Art`;
    const mailBody = `Nama: ${name.trim()}\nEmail: ${email.trim()}\n\n${message.trim()}`;
    const mailtoUrl = `mailto:hello@doodaily.art?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(mailBody)}`;
    window.location.href = mailtoUrl;
    setSent(true);
  };

  return (
    <div className="container mx-auto px-4 py-12 max-w-5xl min-h-[80vh]">
      <div className="text-center mb-16 relative">
        <FloatingElement className="-top-8 left-1/3 hidden md:block">
          <Star className="text-brand-orange w-10 h-10" />
        </FloatingElement>
        <h1 className="font-display text-5xl md:text-6xl text-brand-blue mb-4">
          Say Hello!
        </h1>
        <p className="text-lg text-foreground/70 font-medium max-w-xl mx-auto">
          Got a question, a custom order request, or just want to chat about
          cute things? We&apos;d love to hear from you.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        {/* Contact Form */}
        <div className="bg-white rounded-[2.5rem] p-8 border-2 border-brand-blue-light shadow-[4px_4px_0px_0px_rgba(0,0,0,0.08)]">
          <h2 className="font-display text-2xl text-brand-blue mb-6">
            Send Us a Message
          </h2>
          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label className="text-sm font-bold text-foreground/70 mb-1 block">
                Your Name <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Doodaily Fan"
                className="w-full h-12 px-5 rounded-full border-2 border-brand-blue-light focus:border-brand-blue focus:outline-none font-medium bg-[#FFFBF2]"
              />
            </div>
            <div>
              <label className="text-sm font-bold text-foreground/70 mb-1 block">
                Email <span className="text-red-400">*</span>
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-12 px-5 rounded-full border-2 border-brand-blue-light focus:border-brand-blue focus:outline-none font-medium bg-[#FFFBF2]"
              />
            </div>
            <div>
              <label className="text-sm font-bold text-foreground/70 mb-1 block">
                Subject
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Custom Order / Question / Just Saying Hi"
                className="w-full h-12 px-5 rounded-full border-2 border-brand-blue-light focus:border-brand-blue focus:outline-none font-medium bg-[#FFFBF2]"
              />
            </div>
            <div>
              <label className="text-sm font-bold text-foreground/70 mb-1 block">
                Message <span className="text-red-400">*</span>
              </label>
              <textarea
                rows={5}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us what's on your mind..."
                className="w-full p-5 rounded-3xl border-2 border-brand-blue-light focus:border-brand-blue focus:outline-none font-medium bg-[#FFFBF2] resize-none"
              ></textarea>
            </div>
            {error && (
              <p className="text-sm font-bold text-red-600">{error}</p>
            )}
            {sent && (
              <div className="rounded-2xl bg-green-50 border border-green-200 px-4 py-3 text-xs font-bold text-green-700 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Aplikasi email dibuka dengan pesanmu. Ingin respons lebih cepat? Pakai tombol Chat Admin di bawah.
              </div>
            )}
            <Button type="submit" size="lg" className="w-full rounded-full h-14">
              Send Message ✨
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => openChatWidget({ kind: "general" })}
              className="w-full rounded-full h-12 gap-2"
            >
              <MessageCircle className="w-4 h-4" /> Chat Langsung dengan Admin
            </Button>
          </form>
        </div>

        {/* Info Cards */}
        <div className="flex flex-col gap-6">
          <div className="bg-brand-blue-light/30 rounded-[2.5rem] p-8 border-2 border-brand-blue-light flex items-start gap-5">
            <div className="w-14 h-14 rounded-full bg-brand-blue text-white flex items-center justify-center shrink-0">
              <Mail className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-display text-xl text-brand-blue mb-1">Email Us</h3>
              <p className="text-foreground/70 font-medium">hello@doodaily.art</p>
              <p className="text-sm text-foreground/50 mt-1">
                We usually reply within 24 hours
              </p>
            </div>
          </div>

          <div className="bg-brand-orange-light/30 rounded-[2.5rem] p-8 border-2 border-brand-orange-light flex items-start gap-5">
            <div className="w-14 h-14 rounded-full bg-brand-orange text-white flex items-center justify-center shrink-0">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-display text-xl text-brand-orange mb-1">
                Working Hours
              </h3>
              <p className="text-foreground/70 font-medium">Mon – Sat, 09:00 – 17:00 WIB</p>
              <p className="text-sm text-foreground/50 mt-1">
                Sunday &amp; holidays: we&apos;re resting 😴
              </p>
            </div>
          </div>

          {/* Social Cards */}
          <div className="bg-white rounded-[2.5rem] p-8 border-2 border-brand-blue-light">
            <h3 className="font-display text-xl text-brand-blue mb-6">
              Come Doodle With Us
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <a
                href={SOCIAL_LINKS.instagram.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-4 rounded-2xl bg-[#FFFBF2] border-2 border-transparent hover:border-brand-blue transition-all group"
              >
                <Instagram className="w-6 h-6 text-brand-blue group-hover:scale-110 transition-transform" />
                <div>
                  <p className="font-bold text-sm text-foreground">Instagram</p>
                  <p className="text-xs text-foreground/50">{SOCIAL_LINKS.instagram.handle}</p>
                </div>
              </a>
              <a
                href={SOCIAL_LINKS.tiktok.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-4 rounded-2xl bg-[#FFFBF2] border-2 border-transparent hover:border-brand-blue transition-all group"
              >
                <span className="font-bold text-brand-blue text-lg group-hover:scale-110 transition-transform">TT</span>
                <div>
                  <p className="font-bold text-sm text-foreground">TikTok</p>
                  <p className="text-xs text-foreground/50">{SOCIAL_LINKS.tiktok.handle}</p>
                </div>
              </a>
              <a
                href={SOCIAL_LINKS.facebook.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-4 rounded-2xl bg-[#FFFBF2] border-2 border-transparent hover:border-brand-blue transition-all group"
              >
                <Facebook className="w-6 h-6 text-brand-blue group-hover:scale-110 transition-transform" />
                <div>
                  <p className="font-bold text-sm text-foreground">Facebook</p>
                  <p className="text-xs text-foreground/50">{SOCIAL_LINKS.facebook.handle}</p>
                </div>
              </a>
              <a
                href={SOCIAL_LINKS.twitter.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-4 rounded-2xl bg-[#FFFBF2] border-2 border-transparent hover:border-brand-blue transition-all group"
              >
                <Twitter className="w-6 h-6 text-brand-blue group-hover:scale-110 transition-transform" />
                <div>
                  <p className="font-bold text-sm text-foreground">X</p>
                  <p className="text-xs text-foreground/50">{SOCIAL_LINKS.twitter.handle}</p>
                </div>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
