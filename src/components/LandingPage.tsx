import { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Lock,
  Mail,
  MessageSquareWarning,
  Link2,
  Megaphone,
  ShieldCheck,
  FileText,
  EyeOff,
} from 'lucide-react';
import { Logo } from './Logo.tsx';
import {
  FAQ_ITEMS,
  ILLUSTRATIVE_SCENARIOS,
  PRICING_TIERS,
} from '../data/samples.ts';
import type { AnalysisType, UserProfile } from '../types.ts';

interface LandingPageProps {
  profile: UserProfile | null;
  onSignIn: () => void;
  onNavigate: (view: 'dashboard' | 'analyze' | 'education', mode?: AnalysisType) => void;
}

const THREAT_MODES: Array<{
  type: AnalysisType;
  title: string;
  description: string;
  icon: typeof MessageSquareWarning;
}> = [
  {
    type: 'message',
    title: 'Message Analysis',
    description:
      'Inspect SMS and chat messages for urgency pressure, impersonation patterns, and requests for OTPs, passwords, or payments.',
    icon: MessageSquareWarning,
  },
  {
    type: 'url',
    title: 'Static URL Inspection',
    description:
      'Examine domain structure, lookalike spellings, punycode, redirect parameters, and shorteners without opening or visiting the link.',
    icon: Link2,
  },
  {
    type: 'email',
    title: 'Email Analysis',
    description:
      'Review sender claims, consumer-webmail mismatches, business email compromise phrasing, and high-risk attachment extensions.',
    icon: Mail,
  },
  {
    type: 'general',
    title: 'General Scam Check',
    description:
      'Evaluate suspicious ads, fake remote job offers, lottery notices, counterfeit storefronts, and guaranteed investment claims.',
    icon: Megaphone,
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Submit suspicious content',
    detail:
      'Paste a message, URL, email, or ad excerpt—or choose a built-in simulated sample. Sensitive codes and card numbers are redacted automatically by default.',
  },
  {
    step: '02',
    title: 'Deterministic rule checks',
    detail:
      'Static security heuristics flag lookalike domains, urgent coercion language, risky payment methods, and suspicious attachment extensions.',
  },
  {
    step: '03',
    title: 'Explainable AI assessment',
    detail:
      'Server-side analysis isolates your submission as untrusted data and generates a structured 0–100 risk score with quoted evidence and reasoning.',
  },
  {
    step: '04',
    title: 'Verify & export report',
    detail:
      'Review recommended safety steps, understand assessment limitations, save reports privately to your workspace, or export clean PDF summaries.',
  },
];

export function LandingPage({ profile, onSignIn, onNavigate }: LandingPageProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [prismImgFailed, setPrismImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-[#070D19] text-slate-100">
      {/* Clean 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#070D19]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-md"
          >
            <Logo />
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a
              href="#capabilities"
              className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#how-it-works"
              className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#pricing"
              className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0"
            >
              Pricing
            </a>
            <button
              type="button"
              onClick={() => onNavigate('education')}
              className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0"
            >
              Education
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => (profile ? onNavigate('dashboard') : onSignIn())}
              className="rounded-md bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              {profile ? 'Open Console' : 'Sign In'}
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="border-b border-slate-800/70">
          <div className="mx-auto max-w-6xl px-6 py-16 lg:py-24">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-stretch">
              <div className="flex flex-col justify-center lg:col-span-6">
                <p className="text-sm font-medium text-cyan-400">
                  Detect Threats. Protect Your Digital World.
                </p>
                <h1 className="mt-4 font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.1] tracking-tight text-slate-50 text-balance">
                  Explainable scam and phishing analysis before you click.
                </h1>
                <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-300">
                  ScamShield AI inspects suspicious messages, URLs, emails, and online
                  offers by pairing deterministic security heuristics with structured AI
                  reasoning. Every report explains what looks suspicious, cites exact
                  evidence, and notes what cannot be verified.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onNavigate('analyze', 'message')}
                    className="inline-flex items-center gap-2 rounded-md bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                  >
                    Analyze a Threat
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('dashboard')}
                    className="inline-flex items-center gap-2 rounded-md border border-slate-700 px-5 py-2.5 text-sm font-medium text-slate-200 hover:border-slate-500 hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                  >
                    Explore Dashboard
                  </button>
                </div>

                <p className="mt-6 text-xs leading-relaxed text-slate-400">
                  Assessment notice: Automated checks highlight risk indicators and
                  manipulation patterns, and never guarantee that any message, email, or
                  link is safe.
                </p>
              </div>

              <div className="lg:col-span-6">
                <div className="relative h-full min-h-[280px] overflow-hidden rounded-xl border border-slate-800 bg-[#0D1526]">
                  {!heroImgFailed ? (
                    <img
                      src="/src/assets/images/hero_security_shield_1797614210515.jpg"
                      alt="Geometric dark glass security shield illuminated with subtle cyan edge light"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full min-h-[300px] items-center justify-center bg-gradient-to-br from-[#0D1526] to-[#071928]">
                      <ShieldCheck className="h-24 w-24 text-cyan-400/50" aria-hidden="true" />
                    </div>
                  )}
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070D19]/75 via-transparent to-transparent"
                    aria-hidden="true"
                  />
                  <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
                    <span>0–100 Explainable Scoring</span>
                    <span aria-hidden="true">·</span>
                    <span>Static URL Inspection</span>
                    <span aria-hidden="true">·</span>
                    <span>PDF Security Reports</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Capabilities & Supported Threat Types */}
        <section id="capabilities" className="border-b border-slate-800/70 py-20">
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl font-semibold tracking-tight text-slate-50">
                Four specialized inspection modes
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-400">
                Submit suspicious content under the right analysis mode so rule checks
                and reasoning focus on the exact tactics attackers use on that channel.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-7">
                {THREAT_MODES.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => onNavigate('analyze', item.type)}
                      className="group flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0D1526] p-6 text-left hover:border-cyan-500/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                    >
                      <div>
                        <Icon
                          className="h-5 w-5 text-cyan-400"
                          aria-hidden="true"
                        />
                        <h3 className="mt-4 font-display text-lg font-semibold text-slate-100 group-hover:text-cyan-300 transition-colors">
                          {item.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-slate-400">
                          {item.description}
                        </p>
                      </div>
                      <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400">
                        Launch mode
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-5">
                <div className="flex h-full flex-col justify-between overflow-hidden rounded-xl border border-slate-800 bg-[#0D1526]">
                  <div className="relative h-56 overflow-hidden border-b border-slate-800">
                    {!prismImgFailed ? (
                      <img
                        src="/src/assets/images/threat_analysis_prism_1797614209622.jpg"
                        alt="Smoked glass optical prism refracting a beam of cool cyan light"
                        referrerPolicy="no-referrer"
                        onError={() => setPrismImgFailed(true)}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-[#091224]">
                        <FileText className="h-12 w-12 text-cyan-400/50" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <h3 className="font-display text-lg font-semibold text-slate-100">
                        Evidence before verdict
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-400">
                        Instead of a black-box safe/unsafe label, each report breaks down
                        risk into quoted excerpts, heuristic rule matches, confidence
                        levels, and concrete next steps.
                      </p>
                    </div>
                    <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-800/90 pt-5 text-xs">
                      <div>
                        <p className="font-mono tabular-nums text-sm font-medium text-emerald-400">
                          0–29
                        </p>
                        <p className="mt-0.5 text-slate-400">Low Risk</p>
                      </div>
                      <div>
                        <p className="font-mono tabular-nums text-sm font-medium text-amber-400">
                          30–59
                        </p>
                        <p className="mt-0.5 text-slate-400">Medium Risk</p>
                      </div>
                      <div>
                        <p className="font-mono tabular-nums text-sm font-medium text-orange-400">
                          60–79
                        </p>
                        <p className="mt-0.5 text-slate-400">High Risk</p>
                      </div>
                      <div>
                        <p className="font-mono tabular-nums text-sm font-medium text-rose-400">
                          80–100
                        </p>
                        <p className="mt-0.5 text-slate-400">Critical Risk</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="border-b border-slate-800/70 py-20">
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl font-semibold tracking-tight text-slate-50">
                How the assessment pipeline works
              </h2>
              <p className="mt-3 text-base text-slate-400">
                Built with privacy, untrusted-input isolation, and transparency at each
                stage.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
              {WORKFLOW_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="border-t border-slate-700/80 pt-5"
                >
                  <p className="font-mono tabular-nums text-sm font-medium text-cyan-400">
                    {item.step}.
                  </p>
                  <h3 className="mt-2 font-display text-lg font-semibold text-slate-100">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>

            {/* Security Guarantees Strip */}
            <div className="mt-14 grid grid-cols-1 gap-6 rounded-xl border border-slate-800 bg-[#0D1526] p-6 md:grid-cols-3 md:p-8">
              <div className="flex gap-3.5">
                <EyeOff className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-100">
                    Automatic privacy redaction
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    OTP codes, payment card numbers, and ID sequences are masked before
                    saving or analyzing.
                  </p>
                </div>
              </div>
              <div className="flex gap-3.5">
                <Lock className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-100">
                    Zero live link visits
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Suspicious URLs are parsed structurally only—never fetched, opened,
                    or downloaded on our servers.
                  </p>
                </div>
              </div>
              <div className="flex gap-3.5">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-100">
                    Strict account isolation
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Saved reports belong solely to your authenticated account and are
                    never visible to other users.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Illustrative Scenarios */}
        <section className="border-b border-slate-800/70 py-20">
          <div className="mx-auto max-w-6xl px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <h2 className="font-display text-3xl font-semibold tracking-tight text-slate-50">
                  Illustrative protection scenarios
                </h2>
                <p className="mt-2 text-sm text-slate-400">
                  Representative examples showing how individuals and teams apply
                  ScamShield AI reports. These are illustrative scenarios, not real
                  customer endorsements.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('education')}
                className="text-sm font-medium text-cyan-400 hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0"
              >
                Browse Education Center
              </button>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {ILLUSTRATIVE_SCENARIOS.map((item) => (
                <article
                  key={item.role}
                  className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0D1526] p-6"
                >
                  <div>
                    <p className="text-xs text-slate-400">
                      {item.organizationType}
                    </p>
                    <h3 className="mt-2 font-display text-base font-semibold text-slate-100">
                      {item.role}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-slate-300">
                      {item.scenario}
                    </p>
                  </div>
                  <p className="mt-5 border-t border-slate-800/80 pt-4 text-xs leading-relaxed text-cyan-300/90">
                    {item.outcome}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="border-b border-slate-800/70 py-20">
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl font-semibold tracking-tight text-slate-50">
                Simple plans for every risk tolerance
              </h2>
              <p className="mt-2 text-base text-slate-400">
                Illustrative SaaS tier structure comparing individual, helpdesk, and
                institutional workflows.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
              {PRICING_TIERS.map((tier) => (
                <div
                  key={tier.name}
                  className={`flex flex-col justify-between rounded-xl border p-7 ${
                    tier.highlight
                      ? 'border-cyan-500/50 bg-[#0F1B31]'
                      : 'border-slate-800 bg-[#0D1526]'
                  }`}
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-display text-lg font-semibold text-slate-100">
                        {tier.name}
                      </h3>
                      {tier.highlight && (
                        <span className="text-xs font-medium text-cyan-400">
                          Recommended for teams
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm text-slate-400">{tier.audience}</p>

                    <div className="mt-6 flex items-baseline gap-2">
                      <span className="font-display text-3xl font-bold tabular-nums text-slate-50">
                        {tier.price}
                      </span>
                      <span className="text-xs text-slate-400">{tier.cadence}</span>
                    </div>

                    <ul className="mt-6 space-y-3 border-t border-slate-800 pt-6 text-sm text-slate-300">
                      {tier.limits.map((lim) => (
                        <li key={lim} className="flex items-start gap-2.5">
                          <ShieldCheck
                            className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400"
                            aria-hidden="true"
                          />
                          <span>{lim}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => (profile ? onNavigate('dashboard') : onSignIn())}
                    className={`mt-8 w-full rounded-md px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                      tier.highlight
                        ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                        : 'border border-slate-700 text-slate-200 hover:border-slate-500 hover:text-white'
                    }`}
                  >
                    {tier.ctaLabel}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="py-20">
          <div className="mx-auto max-w-3xl px-6">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-slate-50">
              Frequently asked questions
            </h2>
            <div className="mt-8 divide-y divide-slate-800 border-y border-slate-800">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.question}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 py-5 text-left text-base font-medium text-slate-100 hover:text-cyan-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                    >
                      <span>{item.question}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-cyan-400' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <p className="pb-5 text-sm leading-relaxed text-slate-400">
                        {item.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800/80 bg-[#050A14] py-12">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <Logo />
            <p className="mt-2 text-xs text-slate-400">
              Detect Threats. Protect Your Digital World. Automated assessments never
              guarantee content safety—always verify independently.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-400">
            <button
              type="button"
              onClick={() => onNavigate('analyze', 'message')}
              className="hover:text-slate-200 transition-colors"
            >
              Threat Analyzer
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="hover:text-slate-200 transition-colors"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => onNavigate('education')}
              className="hover:text-slate-200 transition-colors"
            >
              Security Education
            </button>
            <span className="text-slate-500">
              © {new Date().getFullYear()} ScamShield AI
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
