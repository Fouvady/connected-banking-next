'use client';

import { useState, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail, Phone, MapPin, Send, CheckCircle2, Globe, Clock,
  MessageSquare, Linkedin, Twitter, ExternalLink
} from 'lucide-react';
import { GradientButton } from '@/components/ui/gradient-button';
import { GlowOrbs } from '@/components/ui/glow-orbs';

const subjects = ['General', 'Sponsorship', 'Speaking', 'Media', 'Other'];

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: 'General',
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/contact?XTransformPort=3000', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!res.ok) throw new Error('Failed to send message');

      setIsSuccess(true);
      setFormData({ name: '', email: '', subject: 'General', message: '' });
    } catch {
      setError('Something went wrong. Please try again or email us directly.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen">
      {/* ─── Hero ─── */}
      <section className="relative pt-32 pb-16 px-6 overflow-hidden bg-black">
        <GlowOrbs />
        <div className="absolute inset-0 bg-gradient-to-b from-blue-950/20 via-transparent to-transparent" />
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="relative max-w-5xl mx-auto text-center"
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass text-sm text-muted-foreground mb-8"
          >
            <MessageSquare className="w-4 h-4 text-blue-400" />
            <span>We&apos;d Love to Hear From You</span>
          </motion.div>
          <h1 className="text-4xl sm:text-5xl md:text-7xl illuminated-hero-text mb-6">
            Contact Us
          </h1>
          <p className="text-lg sm:text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Have questions about our events, sponsorship, or speaking opportunities?
            Our team is ready to help.
          </p>
        </motion.div>
      </section>

      <div className="section-divider max-w-6xl mx-auto" />

      {/* ─── Two Column Layout ─── */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-5 gap-12">
          {/* ─── Left: Form ─── */}
          <div className="lg:col-span-3">
            <motion.div
              initial={{ opacity: 0, x: -40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7 }}
              className="glass rounded-2xl p-8 sm:p-10"
            >
              <h2 className="text-2xl font-bold illuminated-section-heading mb-2">Send a Message</h2>
              <p className="text-muted-foreground/70 text-sm mb-8">Fill out the form and we&apos;ll respond within 24 hours.</p>

              <AnimatePresence mode="wait">
                {isSuccess ? (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="flex flex-col items-center justify-center py-16 text-center"
                  >
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.2, type: 'spring', stiffness: 200, damping: 15 }}
                    >
                      <CheckCircle2 className="w-16 h-16 text-green-400 mb-4" />
                    </motion.div>
                    <h3 className="text-2xl font-bold text-foreground mb-2">Message Sent!</h3>
                    <p className="text-muted-foreground mb-6">Thank you for reaching out. We&apos;ll get back to you shortly.</p>
                    <GradientButton
                      variant="variant"
                      onClick={() => setIsSuccess(false)}
                      className="px-6 py-3 text-sm"
                    >
                      Send Another Message
                    </GradientButton>
                  </motion.div>
                ) : (
                  <motion.form
                    key="form"
                    initial={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onSubmit={handleSubmit}
                    className="space-y-5"
                  >
                    <div>
                      <label className="block text-sm text-muted-foreground mb-2">Name</label>
                      <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        required
                        placeholder="Your full name"
                        className="w-full px-4 py-3.5 rounded-xl bg-foreground/[0.03] border border-foreground/5 text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-blue-400/30 transition-colors duration-300 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-sm text-muted-foreground mb-2">Email</label>
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                        placeholder="you@company.com"
                        className="w-full px-4 py-3.5 rounded-xl bg-foreground/[0.03] border border-foreground/5 text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-blue-400/30 transition-colors duration-300 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-sm text-muted-foreground mb-2">Subject</label>
                      <select
                        name="subject"
                        value={formData.subject}
                        onChange={handleChange}
                        className="w-full px-4 py-3.5 rounded-xl bg-foreground/[0.03] border border-foreground/5 text-foreground focus:outline-none focus:border-blue-400/30 transition-colors duration-300 text-sm appearance-none cursor-pointer"
                      >
                        {subjects.map((s) => (
                          <option key={s} value={s} className="bg-black text-white">
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm text-muted-foreground mb-2">Message</label>
                      <textarea
                        name="message"
                        value={formData.message}
                        onChange={handleChange}
                        required
                        rows={5}
                        placeholder="How can we help you?"
                        className="w-full px-4 py-3.5 rounded-xl bg-foreground/[0.03] border border-foreground/5 text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-blue-400/30 transition-colors duration-300 text-sm resize-none"
                      />
                    </div>

                    {error && (
                      <motion.p
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-red-400 text-sm"
                      >
                        {error}
                      </motion.p>
                    )}

                    <GradientButton
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full flex items-center justify-center gap-2 py-4 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isSubmitting ? (
                        <>
                          <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                            className="w-5 h-5 border-2 border-foreground/30 border-t-foreground rounded-full"
                          />
                          Sending...
                        </>
                      ) : (
                        <>
                          <Send className="w-5 h-5" />
                          Send Message
                        </>
                      )}
                    </GradientButton>
                  </motion.form>
                )}
              </AnimatePresence>
            </motion.div>
          </div>

          {/* ─── Right: Contact Info ─── */}
          <div className="lg:col-span-2 space-y-6">
            <motion.div
              initial={{ opacity: 0, x: 40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7 }}
            >
              {/* Address Card */}
              <div className="glass rounded-2xl p-6 mb-6">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-10 h-10 rounded-xl glass-strong flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5 text-blue-400" />
                  </div>
                  <div>
                    <h3 className="text-foreground font-semibold mb-1">Headquarters</h3>
                    <p className="text-muted-foreground/70 text-sm leading-relaxed">
                      Connected Banking Summit HQ<br />
                      Smart Village, B135<br />
                      Cairo, Egypt 12577
                    </p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl glass-strong flex items-center justify-center shrink-0">
                      <Mail className="w-5 h-5 text-blue-400" />
                    </div>
                    <div>
                      <p className="text-muted-foreground/70 text-xs mb-0.5">Email</p>
                      <a href="mailto:info@connectedbankingsummit.com" className="text-foreground text-sm hover:text-blue-400 transition-colors">
                        info@connectedbankingsummit.com
                      </a>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl glass-strong flex items-center justify-center shrink-0">
                      <Phone className="w-5 h-5 text-blue-400" />
                    </div>
                    <div>
                      <p className="text-muted-foreground/70 text-xs mb-0.5">Phone</p>
                      <a href="tel:+20212345678" className="text-foreground text-sm hover:text-blue-400 transition-colors">
                        +20 2 1234 5678
                      </a>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl glass-strong flex items-center justify-center shrink-0">
                      <Clock className="w-5 h-5 text-blue-400" />
                    </div>
                    <div>
                      <p className="text-muted-foreground/70 text-xs mb-0.5">Working Hours</p>
                      <p className="text-foreground text-sm">Sun — Thu, 9:00 AM — 6:00 PM (EET)</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Social Links */}
              <div className="glass rounded-2xl p-6 mb-6">
                <h3 className="text-foreground font-semibold mb-4">Follow Us</h3>
                <div className="flex gap-3">
                  {[
                    { icon: Linkedin, label: 'LinkedIn', href: '#' },
                    { icon: Twitter, label: 'Twitter', href: '#' },
                    { icon: Globe, label: 'Website', href: '#' },
                  ].map((link) => (
                    <a
                      key={link.label}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-4 py-3 rounded-xl glass hover:bg-foreground/5 text-muted-foreground hover:text-blue-400 transition-all duration-300 text-sm"
                    >
                      <link.icon className="w-4 h-4" />
                      <span className="hidden sm:inline">{link.label}</span>
                    </a>
                  ))}
                </div>
              </div>

              {/* Map Placeholder */}
              <div className="glass rounded-2xl p-6 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-950/10 to-transparent pointer-events-none" />
                <div className="relative z-10">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl glass-strong flex items-center justify-center">
                      <Globe className="w-5 h-5 text-blue-400" />
                    </div>
                    <div>
                      <h3 className="text-foreground font-semibold">Cairo, Egypt</h3>
                      <p className="text-muted-foreground/70 text-xs">30.0444° N, 31.2357° E</p>
                    </div>
                  </div>
                  <div className="w-full h-40 rounded-xl bg-foreground/[0.02] border border-foreground/5 flex items-center justify-center">
                    <div className="text-center">
                      <MapPin className="w-8 h-8 text-blue-400/30 mx-auto mb-2" />
                      <p className="text-muted-foreground/30 text-xs">Interactive map view</p>
                      <a
                        href="https://maps.google.com/?q=30.0444,31.2357"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 mt-2 text-xs text-blue-400/50 hover:text-blue-400 transition-colors"
                      >
                        Open in Google Maps
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
}