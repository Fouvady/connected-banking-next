'use client';

import { useState, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2, Calendar, MapPin, Users, Shield, Check,
  Sparkles, ArrowRight, Star, Zap, Award, Loader2
} from 'lucide-react';
import { useNavigation } from '@/store/navigation';
import { events } from '@/lib/data';
import { GradientButton } from '@/components/ui/gradient-button';
import { GlowOrbs } from '@/components/ui/glow-orbs';

const titles = ['Mr', 'Ms', 'Dr'];
const countries = ['Egypt', 'Kenya', 'Ethiopia', 'Ghana', 'South Africa', 'Oman', 'Saudi Arabia', 'Turkey'];
const dietaryOptions = ['None', 'Vegetarian', 'Vegan', 'Halal', 'Kosher', 'Gluten-Free', 'Other'];

const pricingTiers = [
  { name: 'Early Bird', price: '$1,200', description: 'Register 60+ days before event', features: ['Full conference access', 'Networking sessions', 'Lunch & refreshments', 'Digital materials'], icon: Zap, highlight: false },
  { name: 'Standard', price: '$1,800', description: 'Regular registration', features: ['Full conference access', 'Networking sessions', 'Lunch & refreshments', 'Digital materials', 'Workshop access'], icon: Star, highlight: false },
  { name: 'VIP', price: '$3,500', description: 'Premium experience', features: ['Full conference access', 'VIP networking lounge', 'Gala dinner invitation', '1-on-1 with speakers', 'Priority seating', 'Exclusive after-party'], icon: Award, highlight: true },
];

const whyAttend = [
  'Connect with 500+ C-suite banking executives',
  'Learn from 20+ world-class speakers',
  'Discover latest fintech innovations',
  'Expand your business across Africa & MENA',
];

export default function RegisterPage() {
  const { navigate } = useNavigation();

  const [selectedEvent, setSelectedEvent] = useState(events[0]?.id || '');
  const [formData, setFormData] = useState({
    title: 'Mr',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    company: '',
    jobTitle: '',
    country: 'Egypt',
    dietary: '',
    specialRequirements: '',
    agreeTerms: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCheckbox = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, agreeTerms: e.target.checked }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.agreeTerms) {
      setError('You must agree to the Terms and Conditions to register.');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch('/api/register?XTransformPort=3000', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, eventId: selectedEvent }),
      });

      if (!res.ok) throw new Error('Registration failed');

      setIsSuccess(true);
    } catch {
      setError('Something went wrong. Please try again or contact us directly.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedEventData = events.find((e) => e.id === selectedEvent);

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
            <Sparkles className="w-4 h-4 text-blue-400" />
            <span>Secure Your Spot Today</span>
          </motion.div>
          <h1 className="text-4xl sm:text-5xl md:text-7xl illuminated-hero-text mb-6">
            Register Now
          </h1>
          <p className="text-lg sm:text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Join 5,000+ banking leaders. Choose your event, complete the form, and
            secure your place at the summit.
          </p>
        </motion.div>
      </section>

      <div className="section-divider max-w-6xl mx-auto" />

      {/* ─── Two Column Layout ─── */}
      <section className="py-16 px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-5 gap-12">
          {/* ─── Left: Registration Form ─── */}
          <div className="lg:col-span-3">
            <motion.div
              initial={{ opacity: 0, x: -40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7 }}
              className="glass rounded-2xl p-8 sm:p-10"
            >
              <h2 className="text-2xl font-bold illuminated-section-heading mb-2">Registration Form</h2>
              <p className="text-muted-foreground/70 text-sm mb-8">Complete all fields to secure your registration.</p>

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
                      initial={{ scale: 0, rotate: -180 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ delay: 0.2, type: 'spring', stiffness: 200, damping: 12 }}
                      className="relative mb-6"
                    >
                      <div className="w-24 h-24 rounded-full bg-green-400/10 border-2 border-green-400/30 flex items-center justify-center">
                        <CheckCircle2 className="w-14 h-14 text-green-400" />
                      </div>
                      <motion.div
                        className="absolute inset-0 rounded-full border-2 border-green-400/20"
                        initial={{ scale: 1, opacity: 0.5 }}
                        animate={{ scale: 1.5, opacity: 0 }}
                        transition={{ delay: 0.5, duration: 1.5, repeat: 2 }}
                      />
                      <motion.div
                        className="absolute inset-0 rounded-full border-2 border-green-400/10"
                        initial={{ scale: 1, opacity: 0.3 }}
                        animate={{ scale: 2, opacity: 0 }}
                        transition={{ delay: 0.8, duration: 1.5, repeat: 1 }}
                      />
                    </motion.div>

                    <h3 className="text-3xl font-bold text-foreground mb-2">Registration Complete!</h3>
                    <p className="text-muted-foreground mb-2">
                      You&apos;re registered for <span className="text-blue-400 font-medium">{selectedEventData?.title}</span>
                    </p>
                    <p className="text-muted-foreground/50 text-sm mb-8">
                      A confirmation email has been sent to {formData.email}
                    </p>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <GradientButton
                        variant="variant"
                        onClick={() => {
                          setIsSuccess(false);
                          setFormData({
                            title: 'Mr', firstName: '', lastName: '', email: '', phone: '',
                            company: '', jobTitle: '', country: 'Egypt', dietary: '',
                            specialRequirements: '', agreeTerms: false,
                          });
                        }}
                        className="px-6 py-3 text-sm"
                      >
                        Register Another
                      </GradientButton>
                      <GradientButton
                        onClick={() => navigate('events')}
                        className="px-6 py-3 text-sm inline-flex items-center justify-center gap-2"
                      >
                        View All Events
                        <ArrowRight className="w-4 h-4" />
                      </GradientButton>
                    </div>
                  </motion.div>
                ) : (
                  <motion.form
                    key="form"
                    initial={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onSubmit={handleSubmit}
                    className="space-y-5"
                  >
                    {/* Event selector */}
                    <div>
                      <label className="block text-sm text-muted-foreground mb-2">Select Event</label>
                      <div className="space-y-2 max-h-48 overflow-y-auto pr-2" style={{ scrollbarWidth: 'thin' }}>
                        {events.map((event) => (
                          <label
                            key={event.id}
                            className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all duration-300 ${
                              selectedEvent === event.id
                                ? 'bg-blue-400/10 border border-blue-400/20'
                                : 'glass hover:bg-foreground/[0.03]'
                            }`}
                          >
                            <input
                              type="radio"
                              name="eventId"
                              value={event.id}
                              checked={selectedEvent === event.id}
                              onChange={(e) => setSelectedEvent(e.target.value)}
                              className="sr-only"
                            />
                            <div
                              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors duration-300 ${
                                selectedEvent === event.id
                                  ? 'border-blue-400 bg-blue-400'
                                  : 'border-foreground/20'
                              }`}
                            >
                              {selectedEvent === event.id && (
                                <div className="w-2 h-2 rounded-full bg-black" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-foreground text-sm font-medium truncate">{event.title}</p>
                              <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground/70">
                                <span className="flex items-center gap-1">
                                  <Calendar className="w-3 h-3" />
                                  {new Date(event.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                </span>
                                <span className="flex items-center gap-1">
                                  <MapPin className="w-3 h-3" />
                                  {event.city}
                                </span>
                                <span className="flex items-center gap-1">
                                  <Users className="w-3 h-3" />
                                  {event.capacity - event.registered} spots left
                                </span>
                              </div>
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="section-divider" />

                    {/* Title, First Name, Last Name */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm text-muted-foreground mb-2">Title</label>
                        <select
                          name="title"
                          value={formData.title}
                          onChange={handleChange}
                          className="w-full px-4 py-3.5 rounded-xl bg-foreground/[0.03] border border-foreground/5 text-foreground focus:outline-none focus:border-blue-400/30 transition-colors duration-300 text-sm appearance-none cursor-pointer"
                        >
                          {titles.map((t) => (
                            <option key={t} value={t} className="bg-black text-white">{t}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm text-muted-foreground mb-2">First Name</label>
                        <input
                          type="text"
                          name="firstName"
                          value={formData.firstName}
                          onChange={handleChange}
                          required
                          placeholder="John"
                          className="w-full px-4 py-3.5 rounded-xl bg-foreground/[0.03] border border-foreground/5 text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-blue-400/30 transition-colors duration-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-sm text-muted-foreground mb-2">Last Name</label>
                        <input
                          type="text"
                          name="lastName"
                          value={formData.lastName}
                          onChange={handleChange}
                          required
                          placeholder="Doe"
                          className="w-full px-4 py-3.5 rounded-xl bg-foreground/[0.03] border border-foreground/5 text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-blue-400/30 transition-colors duration-300 text-sm"
                        />
                      </div>
                    </div>

                    {/* Email, Phone */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm text-muted-foreground mb-2">Email</label>
                        <input
                          type="email"
                          name="email"
                          value={formData.email}
                          onChange={handleChange}
                          required
                          placeholder="john@company.com"
                          className="w-full px-4 py-3.5 rounded-xl bg-foreground/[0.03] border border-foreground/5 text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-blue-400/30 transition-colors duration-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-sm text-muted-foreground mb-2">Phone</label>
                        <input
                          type="tel"
                          name="phone"
                          value={formData.phone}
                          onChange={handleChange}
                          placeholder="+20 123 456 7890"
                          className="w-full px-4 py-3.5 rounded-xl bg-foreground/[0.03] border border-foreground/5 text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-blue-400/30 transition-colors duration-300 text-sm"
                        />
                      </div>
                    </div>

                    {/* Company, Job Title */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm text-muted-foreground mb-2">Company</label>
                        <input
                          type="text"
                          name="company"
                          value={formData.company}
                          onChange={handleChange}
                          required
                          placeholder="Your company name"
                          className="w-full px-4 py-3.5 rounded-xl bg-foreground/[0.03] border border-foreground/5 text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-blue-400/30 transition-colors duration-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-sm text-muted-foreground mb-2">Job Title</label>
                        <input
                          type="text"
                          name="jobTitle"
                          value={formData.jobTitle}
                          onChange={handleChange}
                          required
                          placeholder="CEO, CTO, VP..."
                          className="w-full px-4 py-3.5 rounded-xl bg-foreground/[0.03] border border-foreground/5 text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-blue-400/30 transition-colors duration-300 text-sm"
                        />
                      </div>
                    </div>

                    {/* Country, Dietary */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm text-muted-foreground mb-2">Country</label>
                        <select
                          name="country"
                          value={formData.country}
                          onChange={handleChange}
                          className="w-full px-4 py-3.5 rounded-xl bg-foreground/[0.03] border border-foreground/5 text-foreground focus:outline-none focus:border-blue-400/30 transition-colors duration-300 text-sm appearance-none cursor-pointer"
                        >
                          {countries.map((c) => (
                            <option key={c} value={c} className="bg-black text-white">{c}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm text-muted-foreground mb-2">Dietary Requirements</label>
                        <select
                          name="dietary"
                          value={formData.dietary}
                          onChange={handleChange}
                          className="w-full px-4 py-3.5 rounded-xl bg-foreground/[0.03] border border-foreground/5 text-foreground focus:outline-none focus:border-blue-400/30 transition-colors duration-300 text-sm appearance-none cursor-pointer"
                        >
                          {dietaryOptions.map((opt) => (
                            <option key={opt} value={opt} className="bg-black text-white">{opt}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Special Requirements */}
                    <div>
                      <label className="block text-sm text-muted-foreground mb-2">Special Requirements</label>
                      <textarea
                        name="specialRequirements"
                        value={formData.specialRequirements}
                        onChange={handleChange}
                        rows={3}
                        placeholder="Any accessibility needs, dietary allergies, or special requests..."
                        className="w-full px-4 py-3.5 rounded-xl bg-foreground/[0.03] border border-foreground/5 text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-blue-400/30 transition-colors duration-300 text-sm resize-none"
                      />
                    </div>

                    {/* Terms checkbox */}
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        id="agreeTerms"
                        checked={formData.agreeTerms}
                        onChange={handleCheckbox}
                        className="mt-1 w-4 h-4 rounded border-foreground/20 bg-foreground/[0.03] text-blue-400 focus:ring-blue-400/30 cursor-pointer accent-blue-400"
                      />
                      <label htmlFor="agreeTerms" className="text-sm text-muted-foreground/70 cursor-pointer">
                        I agree to the{' '}
                        <span className="text-blue-400 hover:underline">Terms and Conditions</span>
                        {' '}and{' '}
                        <span className="text-blue-400 hover:underline">Privacy Policy</span>
                        {' '}of Connected Banking Summit.
                      </label>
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
                      className="w-full flex items-center justify-center gap-2 py-4 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          Processing Registration...
                        </>
                      ) : (
                        <>
                          Complete Registration
                          <ArrowRight className="w-5 h-5" />
                        </>
                      )}
                    </GradientButton>
                  </motion.form>
                )}
              </AnimatePresence>
            </motion.div>
          </div>

          {/* ─── Right: Sidebar ─── */}
          <div className="lg:col-span-2 space-y-6">
            <motion.div
              initial={{ opacity: 0, x: 40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7 }}
            >
              {/* Why Attend */}
              <div className="glass rounded-2xl p-6 mb-6">
                <h3 className="text-lg font-bold illuminated-section-heading mb-4">Why Attend?</h3>
                <div className="space-y-3">
                  {whyAttend.map((item, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: 20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ delay: 0.3 + i * 0.1, duration: 0.4 }}
                      className="flex items-start gap-3"
                    >
                      <div className="w-5 h-5 rounded-full bg-blue-400/10 border border-blue-400/20 flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-3 h-3 text-blue-400" />
                      </div>
                      <p className="text-foreground/60 text-sm">{item}</p>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Pricing Tiers */}
              <div className="space-y-4">
                <h3 className="text-lg font-bold illuminated-section-heading">Pricing</h3>
                {pricingTiers.map((tier, i) => (
                  <motion.div
                    key={tier.name}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ delay: 0.5 + i * 0.1, duration: 0.5 }}
                    className={`rounded-2xl p-5 ${
                      tier.highlight
                        ? 'glass-strong border border-blue-400/20 glow'
                        : 'glass'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <tier.icon className={`w-5 h-5 ${tier.highlight ? 'text-blue-400' : 'text-muted-foreground/70'}`} />
                        <span className={`font-semibold ${tier.highlight ? 'text-blue-400' : 'text-foreground/70'}`}>
                          {tier.name}
                        </span>
                      </div>
                      <span className={`text-2xl font-bold ${tier.highlight ? 'gradient-text-accent' : 'text-foreground'}`}>
                        {tier.price}
                      </span>
                    </div>
                    <p className="text-muted-foreground/50 text-xs mb-3">{tier.description}</p>
                    <div className="space-y-1.5">
                      {tier.features.map((feat) => (
                        <div key={feat} className="flex items-center gap-2 text-xs text-muted-foreground/70">
                          <Check className="w-3 h-3 text-blue-400/50 shrink-0" />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Security note */}
              <div className="glass rounded-2xl p-4 mt-6">
                <div className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-blue-400 shrink-0" />
                  <div>
                    <p className="text-muted-foreground text-xs font-medium">Secure Registration</p>
                    <p className="text-muted-foreground/50 text-xs">Your data is encrypted and never shared.</p>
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