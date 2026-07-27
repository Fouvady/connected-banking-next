'use client';

import { motion } from 'framer-motion';
import { Users, Lightbulb, ArrowRight, Target, Globe, TrendingUp, Award } from 'lucide-react';
import { useNavigation } from '@/store/navigation';
import { GradientButton } from '@/components/ui/gradient-button';
import { GlowOrbs } from '@/components/ui/glow-orbs';

const teamMembers = [
  {
    name: 'Alexandra Chen',
    role: 'CEO & Founder',
    bio: '20+ years in global banking events and financial services consulting.',
    photo: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&q=80',
  },
  {
    name: 'Omar Farouk',
    role: 'Chief Operations Officer',
    bio: 'Former VP at African Development Bank with deep MENA expertise.',
    photo: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&q=80',
  },
  {
    name: 'Priya Sharma',
    role: 'Head of Partnerships',
    bio: 'Built strategic alliances with 200+ financial institutions globally.',
    photo: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&q=80',
  },
];

const timeline = [
  { year: '2020', title: 'Founded', description: 'Connected Banking Summit was established with a vision to unite Africa and the Middle East.' },
  { year: '2021', title: 'First Event in Cairo', description: 'Launched the flagship summit in Cairo, Egypt, drawing 200+ delegates from 15 countries.' },
  { year: '2022', title: 'Expanded to 4 Regions', description: 'Grew to Kenya, South Africa, Saudi Arabia, and Turkey with hybrid formats.' },
  { year: '2023', title: '20+ Events', description: 'Reached 20+ events completed, 3,000+ delegates, and 100+ sponsors.' },
  { year: '2026', title: '8 Regions, 50+ Events', description: 'Scaled to 8 regions across Africa and the Middle East with 50+ events delivered.' },
  { year: '2026', title: 'Continuing Growth', description: '80+ countries represented, 5,000+ delegates, 200+ sponsors, and 300+ speakers.' },
];

const valueProps = [
  {
    icon: Users,
    title: 'Connect',
    description: 'Build meaningful relationships with C-suite banking executives, central bank governors, fintech founders, and regulators from across Africa and the Middle East. Our curated networking sessions ensure every connection counts.',
  },
  {
    icon: Lightbulb,
    title: 'Innovate',
    description: 'Discover cutting-edge banking technologies, from AI-driven lending to blockchain-based cross-border payments. Stay ahead of the curve with insights from the world\'s leading financial technology innovators.',
  },
  {
    icon: TrendingUp,
    title: 'Transform',
    description: 'Drive real change in your organization. Leave with actionable strategies, frameworks, and partnerships that accelerate your digital transformation journey and deliver measurable business outcomes.',
  },
];

const fadeUp = {
  initial: { opacity: 0, y: 40 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.15 } as const,
  transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] as number[] },
};

export default function AboutPage() {
  const { navigate } = useNavigation();

  return (
    <div className="min-h-screen">
      {/* ─── Hero Section ─── */}
      <section className="relative pt-32 pb-20 px-6 overflow-hidden bg-black">
        <GlowOrbs />
        <motion.div
          {...fadeUp}
          className="relative max-w-5xl mx-auto text-center"
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass text-sm text-muted-foreground mb-8"
          >
            <Globe className="w-4 h-4 text-blue-400" />
            <span>Connecting Banking Leaders Since 2020</span>
          </motion.div>
          <h1 className="text-4xl sm:text-5xl md:text-7xl illuminated-hero-text mb-6">
            About Connected
            <br />
            <span className="illuminated-hero-text--accent">Banking Summit</span>
          </h1>
          <p className="text-lg sm:text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Connecting the world&apos;s most influential banking leaders, innovators, and
            policymakers to drive the future of financial services across Africa and the Middle East.
          </p>
        </motion.div>
      </section>

      <div className="section-divider max-w-6xl mx-auto" />

      {/* ─── Mission Section ─── */}
      <section className="py-20 px-6">
        <motion.div
          {...fadeUp}
          className="max-w-4xl mx-auto text-center"
        >
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl glass mb-8">
            <Target className="w-8 h-8 text-blue-400" />
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold illuminated-section-heading mb-6">Our Mission</h2>
          <p className="text-xl sm:text-2xl text-foreground/70 leading-relaxed font-light">
            Our mission is to connect banking leaders, drive innovation, and accelerate
            digital transformation across Africa and the Middle East.
          </p>
        </motion.div>
      </section>

      <div className="section-divider max-w-6xl mx-auto" />

      {/* ─── Value Propositions ─── */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <motion.div
            {...fadeUp}
            className="text-center mb-16"
          >
            <h2 className="text-3xl sm:text-4xl font-bold illuminated-section-heading mb-4">What We Stand For</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Three pillars that define every summit we organize, every connection we facilitate, and every innovation we showcase.
            </p>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {valueProps.map((item, i) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: i * 0.15, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="glass rounded-2xl p-8 group hover:glow transition-all duration-500"
              >
                <div className="w-14 h-14 rounded-xl glass-strong flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                  <item.icon className="w-7 h-7 text-blue-400" />
                </div>
                <h3 className="text-2xl font-bold text-foreground mb-4">{item.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{item.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <div className="section-divider max-w-6xl mx-auto" />

      {/* ─── Timeline Section ─── */}
      <section className="py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <motion.div
            {...fadeUp}
            className="text-center mb-16"
          >
            <h2 className="text-3xl sm:text-4xl font-bold illuminated-section-heading mb-4">Our Journey</h2>
            <p className="text-muted-foreground">From a single event to an industry-defining platform.</p>
          </motion.div>
          <div className="relative">
            <div className="absolute left-4 md:left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-blue-400/30 to-transparent" />
            <div className="space-y-8">
              {timeline.map((item, i) => (
                <motion.div
                  key={item.year}
                  initial={{ opacity: 0, x: i % 2 === 0 ? -40 : 40 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ delay: i * 0.1, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  className={`relative flex items-start gap-6 md:gap-12 ${
                    i % 2 === 0 ? 'md:flex-row' : 'md:flex-row-reverse'
                  }`}
                >
                  <div className="hidden md:block md:w-1/2" />
                  <div className="absolute left-4 md:left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-blue-400 shadow-[0_0_12px_rgba(59,130,246,0.5)] z-10" />
                  <div className={`ml-12 md:ml-0 md:w-1/2 ${i % 2 === 0 ? 'md:pr-12' : 'md:pl-12'}`}>
                    <div className="glass rounded-xl p-6">
                      <span className="text-blue-400 font-mono text-sm font-bold">{item.year}</span>
                      <h3 className="text-lg font-bold text-foreground mt-1">{item.title}</h3>
                      <p className="text-muted-foreground text-sm mt-2">{item.description}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="section-divider max-w-6xl mx-auto" />

      {/* ─── Team Section ─── */}
      <section className="py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <motion.div
            {...fadeUp}
            className="text-center mb-16"
          >
            <h2 className="text-3xl sm:text-4xl font-bold illuminated-section-heading mb-4">Leadership Team</h2>
            <p className="text-muted-foreground">The visionaries behind Connected Banking Summit.</p>
          </motion.div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {teamMembers.map((member, i) => (
              <motion.div
                key={member.name}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: i * 0.15, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="glass rounded-2xl overflow-hidden group text-center"
              >
                <div className="relative h-72 overflow-hidden">
                  <img
                    src={member.photo}
                    alt={member.name}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                </div>
                <div className="p-6">
                  <h3 className="text-xl font-bold text-foreground">{member.name}</h3>
                  <p className="text-blue-400 text-sm mt-1">{member.role}</p>
                  <p className="text-muted-foreground/70 text-sm mt-3">{member.bio}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <div className="section-divider max-w-6xl mx-auto" />

      {/* ─── Stats Band ─── */}
      <section className="py-16 px-6">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            { value: '8', suffix: '+', label: 'Regions' },
            { value: '50', suffix: '+', label: 'Events' },
            { value: '5,000', suffix: '+', label: 'Delegates' },
            { value: '200', suffix: '+', label: 'Sponsors' },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
              className="text-center"
            >
              <div className="text-3xl sm:text-4xl font-bold gradient-text-accent">{stat.value}{stat.suffix}</div>
              <div className="text-muted-foreground/70 text-sm mt-2">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      <div className="section-divider max-w-6xl mx-auto" />

      {/* ─── CTA Section ─── */}
      <section className="py-20 px-6">
        <motion.div
          {...fadeUp}
          className="max-w-3xl mx-auto text-center glass rounded-3xl p-12 relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-blue-950/20 to-transparent pointer-events-none" />
          <div className="relative z-10">
            <Award className="w-12 h-12 text-blue-400 mx-auto mb-6" />
            <h2 className="text-3xl sm:text-4xl font-bold illuminated-section-heading mb-4">Ready to Connect?</h2>
            <p className="text-muted-foreground mb-8 text-lg">
              Join the most influential banking summit in Africa and the Middle East.
            </p>
            <GradientButton
              onClick={() => navigate('register')}
              className="inline-flex items-center gap-2 text-lg px-8 py-4"
            >
              Join Us
              <ArrowRight className="w-5 h-5" />
            </GradientButton>
          </div>
        </motion.div>
      </section>
    </div>
  );
}