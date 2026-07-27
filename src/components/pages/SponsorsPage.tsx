'use client';

import { motion } from 'framer-motion';
import { ExternalLink, Crown, Award, Star, Handshake } from 'lucide-react';
import { sponsors } from '@/lib/data';
import { GradientButton } from '@/components/ui/gradient-button';
import { SponsorLogo } from '@/components/home/SponsorLogos';
import { GlowOrbs } from '@/components/ui/glow-orbs';
import type { Sponsor } from '@/types';

const tierConfig: Record<string, { label: string; icon: typeof Crown; accentColor: string; cols: string; cardClass: string }> = {
  gold: {
    label: 'Gold Sponsors',
    icon: Crown,
    accentColor: 'text-blue-400',
    cols: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-2',
    cardClass: 'border-blue-400/20',
  },
  silver: {
    label: 'Silver Sponsors',
    icon: Award,
    accentColor: 'text-slate-300',
    cols: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
    cardClass: 'border-slate-400/10',
  },
  bronze: {
    label: 'Bronze Sponsors',
    icon: Star,
    accentColor: 'text-orange-300',
    cols: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
    cardClass: 'border-orange-300/10',
  },
  partner: {
    label: 'Strategic Partners',
    icon: Handshake,
    accentColor: 'text-blue-400',
    cols: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
    cardClass: 'border-blue-400/10',
  },
};

const tierOrder = ['gold', 'silver', 'bronze', 'partner'];

function SponsorCard({ sponsor, config }: { sponsor: Sponsor; config: typeof tierConfig.gold }) {
  const Icon = config.icon;
  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.02 }}
      transition={{ duration: 0.3 }}
      className={`glass rounded-2xl p-6 group border ${config.cardClass} hover:glow transition-shadow duration-500`}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="w-12 h-12 rounded-xl glass-strong flex items-center justify-center overflow-hidden">
          <SponsorLogo name={sponsor.name} domain={sponsor.domain} tier={sponsor.tier} compact size={40} />
        </div>
        <span className={`text-xs font-medium uppercase tracking-wider ${config.accentColor} opacity-60`}>
          {sponsor.tier}
        </span>
      </div>
      <h3 className="text-xl font-bold text-foreground mb-2 group-hover:text-blue-400 transition-colors duration-300">
        {sponsor.name}
      </h3>
      <p className="text-muted-foreground/70 text-sm mb-5 leading-relaxed">{sponsor.description}</p>
      {sponsor.website && sponsor.website !== '#' && (
        <a
          href={sponsor.website}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300 transition-colors duration-300"
        >
          Visit Website
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      )}
    </motion.div>
  );
}

function SponsorTierSection({
  tier,
  tierIndex,
}: {
  tier: string;
  tierIndex: number;
}) {
  const config = tierConfig[tier];
  const tierSponsors = sponsors.filter((s) => s.tier === tier);
  const Icon = config.icon;

  return (
    <section className="py-16 px-6">
      <div className="section-divider max-w-6xl mx-auto mb-16" />
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, delay: tierIndex * 0.1 }}
          className="flex items-center gap-4 mb-10"
        >
          <div className="w-12 h-12 rounded-xl glass-strong flex items-center justify-center">
            <Icon className={`w-6 h-6 ${config.accentColor}`} />
          </div>
          <div>
            <h2 className={`text-2xl sm:text-3xl font-bold ${config.accentColor} illuminated-section-heading`}>{config.label}</h2>
            <p className="text-muted-foreground/70 text-sm">{tierSponsors.length} partners</p>
          </div>
        </motion.div>

        <div className={`grid ${config.cols} gap-6`}>
          {tierSponsors.map((sponsor, i) => (
            <motion.div
              key={sponsor.id}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{
                delay: i * 0.08,
                duration: 0.5,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <SponsorCard sponsor={sponsor} config={config} />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function SponsorsPage() {
  return (
    <div className="min-h-screen">
      {/* ─── Hero ─── */}
      <section className="relative pt-32 pb-20 px-6 overflow-hidden bg-black">
        <GlowOrbs />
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
            <Handshake className="w-4 h-4 text-blue-400" />
            <span>20+ Industry-Leading Partners</span>
          </motion.div>
          <h1 className="text-4xl sm:text-5xl md:text-7xl illuminated-hero-text mb-6">
            Our Sponsors
            <br />
            <span className="illuminated-hero-text--accent">&amp; Partners</span>
          </h1>
          <p className="text-lg sm:text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Partnering with the world&apos;s most innovative financial technology companies
            to deliver unmatched summit experiences.
          </p>
        </motion.div>
      </section>

      <div className="section-divider max-w-6xl mx-auto" />

      {/* ─── Sponsor Tiers ─── */}
      {tierOrder.map((tier, i) => (
        <SponsorTierSection key={tier} tier={tier} tierIndex={i} />
      ))}

      {/* ─── Become a Sponsor CTA ─── */}
      <section className="py-20 px-6">
        <div className="section-divider max-w-6xl mx-auto mb-16" />
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.7 }}
          className="max-w-3xl mx-auto text-center glass rounded-3xl p-12 relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-blue-950/20 to-transparent pointer-events-none" />
          <div className="relative z-10">
            <Crown className="w-12 h-12 text-blue-400 mx-auto mb-6" />
            <h2 className="text-3xl sm:text-4xl font-bold illuminated-section-heading mb-4">Become a Sponsor</h2>
            <p className="text-muted-foreground mb-4 text-lg">
              Position your brand in front of 5,000+ banking leaders across 8 regions.
            </p>
            <p className="text-muted-foreground/50 text-sm mb-8">
              Gold, Silver, Bronze, and Partner packages available. Custom packages for multi-event sponsors.
            </p>
            <GradientButton asChild className="inline-flex items-center gap-2 px-8 py-4">
              <a
                href="/api/contact?XTransformPort=3000"
              >
                <ExternalLink className="w-5 h-5" />
                Request Sponsorship Info
              </a>
            </GradientButton>
          </div>
        </motion.div>
      </section>
    </div>
  );
}