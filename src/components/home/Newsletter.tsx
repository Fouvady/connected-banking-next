'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle } from 'lucide-react';
import { useScrollReveal } from '@/hooks/use-animations';
import { GradientButton } from '@/components/ui/gradient-button';

export default function Newsletter() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const { ref, isVisible } = useScrollReveal(0.1);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    try {
      await fetch('/api/newsletter?XTransformPort=3000', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      setSubmitted(true);
    } catch {
      // Still show success for demo
      setSubmitted(true);
    }
    setLoading(false);
  };

  return (
    <section className="relative py-32 px-4" ref={ref}>
      <div className="section-divider max-w-7xl mx-auto mb-32" />
      {/* Background glow */}
      <div className="absolute inset-0 bg-gradient-to-t from-blue-950/10 via-transparent to-transparent pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-blue-500/5 blur-[100px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={isVisible ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.8 }}
        className="relative max-w-2xl mx-auto text-center"
      >
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-4">
          Stay Informed
        </p>
        <h2 className="text-4xl md:text-5xl lg:text-6xl font-extralight gradient-text mb-6">
          Stay Connected
        </h2>
        <p className="text-muted-foreground text-lg mb-12 max-w-xl mx-auto">
          Join 15,000+ banking professionals. Get exclusive insights, early bird access, and summit updates.
        </p>

        {submitted ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass rounded-2xl p-8 flex flex-col items-center gap-3 glow-border"
            style={{ '--glow-bg': '#0a0a0a' } as React.CSSProperties}
          >
            <CheckCircle className="w-10 h-10 text-blue-400" />
            <p className="text-lg text-foreground">Thank you for subscribing!</p>
            <p className="text-sm text-muted-foreground">You&apos;ll receive our next update soon.</p>
          </motion.div>
        ) : (
          <div
            className="glow-border rounded-2xl max-w-lg mx-auto"
            style={{ '--glow-bg': '#0a0a0a' } as React.CSSProperties}
          >
            <div className="rounded-[14px] p-6 sm:p-8" style={{ background: 'rgba(255,255,255,0.03)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}>
              <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="flex-1 rounded-full px-6 py-4 text-sm text-foreground placeholder-muted-foreground outline-none focus:border-cyan-400/30 transition-colors bg-white/5 border border-white/10"
                />
                <GradientButton
                  type="submit"
                  disabled={loading}
                  className="px-8 py-4 rounded-full flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {loading ? 'Subscribing...' : 'Subscribe'}
                  <ArrowRight className="w-4 h-4" />
                </GradientButton>
              </form>
            </div>
          </div>
        )}

        <p className="text-xs text-muted-foreground/60 mt-4">
          By subscribing, you agree to our Privacy Policy
        </p>
      </motion.div>
    </section>
  );
}