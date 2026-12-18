import type { AnalysisType } from '../types.ts';

export interface SampleCase {
  id: string;
  mode: AnalysisType;
  label: string;
  expectedHint: string;
  content: string;
}

export const SAMPLE_CASES: SampleCase[] = [
  {
    id: 'msg-bank-otp',
    mode: 'message',
    label: 'Urgent bank lock SMS (simulated)',
    expectedHint: 'High/Critical phishing pattern',
    content:
      'FINAL NOTICE: Your debit card has been temporarily suspended due to unusual activity of $1,482.90. Verify your identity immediately within 2 hours or your account will be blocked permanently. Reply with your 6-digit OTP code or visit http://secure-verify-bankalert.xyz/confirm',
  },
  {
    id: 'msg-benign',
    mode: 'message',
    label: 'Dentist appointment reminder',
    expectedHint: 'Low risk baseline',
    content:
      'Hi Sam, this is a friendly reminder from Lakeview Dental about your cleaning tomorrow at 2:30 PM. Reply C to confirm or call our front desk at the number listed on our website if you need to reschedule.',
  },
  {
    id: 'url-lookalike',
    mode: 'url',
    label: 'Lookalike PayPal login URL',
    expectedHint: 'Typosquatting & subdomain lure',
    content: 'http://paypa1-security-center.account-check.xyz/login?redirect=http://example.invalid/step2',
  },
  {
    id: 'url-legit-pattern',
    mode: 'url',
    label: 'Standard documentation URL',
    expectedHint: 'Low structural risk',
    content: 'https://developer.mozilla.org/en-US/docs/Web/Security',
  },
  {
    id: 'email-bec-invoice',
    mode: 'email',
    label: 'Spoofed CFO wire request',
    expectedHint: 'BEC & consumer webmail claim',
    content:
      'From: David Chen - CFO Office <cfo.office.urgent2026@gmail.com>\nSubject: Urgent wire transfer — confidential\n\nAre you at your desk? I am in a board meeting and cannot take calls. Please process an urgent wire transfer of $18,450 to our new vendor account immediately and review the attached Invoice_Q4.xlsm. Keep this confidential until closing. Send confirmation receipt ASAP.',
  },
  {
    id: 'email-newsletter',
    mode: 'email',
    label: 'Internal weekly update',
    expectedHint: 'Low risk baseline',
    content:
      'From: Operations Team <ops@northstar-example.org>\nSubject: Weekly office hours update\n\nHello team, reminder that Tuesday office hours move from 10 AM to 11 AM starting next week. Slides from Friday are available in the shared drive folder. Let us know if you have scheduling conflicts.',
  },
  {
    id: 'gen-crypto-ad',
    mode: 'general',
    label: 'Guaranteed crypto return ad',
    expectedHint: 'Investment scam pattern',
    content:
      'EARN 350% GUARANTEED WEEKLY RETURNS! Our automated AI trading vault has zero risk and doubles your USDT deposit in 7 days. Limited to the next 15 investors only! Deposit a $500 activation fee via crypto wallet today to unlock VIP profits. DM @guaranteed_profit_desk now.',
  },
  {
    id: 'gen-job-check',
    mode: 'general',
    label: 'Remote job advance-fee offer',
    expectedHint: 'Fake job offer scam',
    content:
      'Congratulations! You were selected without an interview for a $65/hr remote Data Assistant role. Before starting, we will send you a check to purchase laptop software and ask you to forward the balance via Zelle or Apple gift cards to our equipment vendor.',
  },
];

export interface IllustrativeScenario {
  role: string;
  organizationType: string;
  scenario: string;
  outcome: string;
}

export const ILLUSTRATIVE_SCENARIOS: IllustrativeScenario[] = [
  {
    role: 'Accounts Payable Lead',
    organizationType: 'Illustrative Mid-Size Logistics Team',
    scenario:
      'Received an urgent email requesting a vendor bank change from a lookalike consumer email domain alongside an .xlsm attachment.',
    outcome:
      'Highlighted the institutional-name mismatch and macro attachment indicator so the team verified by calling the known vendor contact before paying.',
  },
  {
    role: 'University IT Helpdesk',
    organizationType: 'Illustrative Campus Security Team',
    scenario:
      'Students forwarded text messages promising password expiration warnings with shortened redirect URLs.',
    outcome:
      'Used explainable reports to show students exactly how urgency pressure and concealed domains expose smishing lures.',
  },
  {
    role: 'Individual Shopper',
    organizationType: 'Illustrative Consumer Use Case',
    scenario:
      'Checked a social media clearance ad promising 90% off electronics requiring direct wire transfer instead of card checkout.',
    outcome:
      'Identified irreversible payment risk and unrealistic discount claims prior to sharing personal details.',
  },
];

export interface EducationTopic {
  id: string;
  title: string;
  category: string;
  readTime: string;
  image?: string;
  summary: string;
  redFlags: string[];
  exampleLabel: string;
  exampleText: string;
  checklist: string[];
}

export const EDUCATION_TOPICS: EducationTopic[] = [
  {
    id: 'phishing-techniques',
    title: 'Common Phishing Techniques',
    category: 'Email & SMS',
    readTime: '5 min read',
    image: '/src/assets/images/education_phishing_guide_1797614212066.jpg',
    summary:
      'Phishing messages imitate trusted organizations to trick people into clicking spoofed links or disclosing credentials. Attackers rely on emotional urgency more than technical exploits.',
    redFlags: [
      'Urgent deadlines threatening account closure within hours.',
      'Lookalike sender domains using subtle swaps (e.g., rn instead of m, 1 instead of l).',
      'Generic greetings paired with unexpected password or billing warnings.',
      'Links whose display text does not match the actual destination domain.',
    ],
    exampleLabel: 'Typical lure pattern',
    exampleText:
      '"Final warning: Your cloud mailbox exceeds quota and will be archived in 4 hours. Sign in at mail-storage-verify[.]top to retain messages."',
    checklist: [
      'Navigate to services via your own bookmarks instead of clicking message links.',
      'Inspect the full sender domain after the @ symbol before replying.',
      'Report suspicious emails to your IT or email provider phishing queue.',
      'Enable phishing-resistant MFA such as passkeys or hardware security keys.',
    ],
  },
  {
    id: 'banking-fraud',
    title: 'Banking Fraud Awareness',
    category: 'Financial Safety',
    readTime: '6 min read',
    image: '/src/assets/images/education_banking_security_1797614210617.jpg',
    summary:
      'Bank impersonators use caller-ID spoofing, SMS alerts, and fake fraud-department tickets to persuade victims to approve unauthorized transfers or reset online banking credentials.',
    redFlags: [
      'Calls or texts claiming you must move funds to a "safe holding account."',
      'Pressure to stay on the phone and not tell branch staff or family.',
      'Unexpected requests to download remote-access apps for fraud checks.',
      'Transactions you are told to approve to "reverse" a pending debit.',
    ],
    exampleLabel: 'Typical lure pattern',
    exampleText:
      '"Fraud Dept: Did you authorize $980 at Electronics Hub? Reply NO to stop it, then read the verification code we call to confirm cancellation."',
    checklist: [
      'Hang up and dial the phone number printed directly on the back of your card.',
      'Never transfer money to a third-party "safe" account instructed by a caller.',
      'Turn on real-time transaction alerts inside your official banking app.',
      'Review monthly statements for small test charges from unknown merchants.',
    ],
  },
  {
    id: 'otp-protection',
    title: 'OTP & Multi-Factor Protection',
    category: 'Account Security',
    readTime: '4 min read',
    summary:
      'One-time passwords (OTPs) act as a second key to your account. Legitimate banks, delivery couriers, and support agents will not ask you to read back an OTP received by text or authenticator app.',
    redFlags: [
      'Anyone claiming they sent a code "by mistake" and asking you to forward it.',
      'Support callers asking for a 6-digit SMS code to "verify identity" on an incoming call.',
      'Repeated unexpected MFA push notifications (MFA fatigue attacks).',
      'Forms asking for both your password and recovery backup codes.',
    ],
    exampleLabel: 'Typical lure pattern',
    exampleText:
      '"Sorry, I typed your number by accident while resetting my account! Could you quickly send me the 6-digit code you just got?"',
    checklist: [
      'Treat every OTP like your account password — never share or read it aloud.',
      'Deny unsolicited login push prompts immediately and rotate your password.',
      'Prefer authenticator apps or hardware security keys over SMS OTPs when offered.',
      'Store recovery codes offline in a secure password manager or locked drawer.',
    ],
  },
  {
    id: 'fake-job-offers',
    title: 'Fake Job Offer Scams',
    category: 'Employment',
    readTime: '5 min read',
    summary:
      'Employment scams target job seekers with unusually high pay, remote flexibility, and rapid hiring with minimal interviews, then extract fees or run fake-check refund loops.',
    redFlags: [
      'Immediate job offers issued after a short chat app questionnaire with no video interview.',
      'Requests to deposit a mailed check and forward part of it for home-office equipment.',
      'Hiring contacts using free webmail or encrypted chat apps exclusively.',
      'Upfront charges for training kits, background checks, or software licenses.',
    ],
    exampleLabel: 'Typical lure pattern',
    exampleText:
      '"Welcome aboard! We are emailing a $3,200 check for your workstation. Keep $200 and Zelle the remaining $3,000 to our approved supplier today."',
    checklist: [
      'Verify open positions directly on the employer’s official careers website.',
      'Wait for mailed checks to fully clear (which can take weeks, not days) — never forward funds.',
      'Never share bank routing info or government ID numbers before signing a verified contract.',
      'Confirm interviewer identity via LinkedIn and matching company email domains.',
    ],
  },
  {
    id: 'social-engineering',
    title: 'Social Engineering Tactics',
    category: 'Human Factors',
    readTime: '5 min read',
    summary:
      'Social engineering exploits curiosity, authority, helpfulness, and fear rather than software flaws. Attackers build rapport over time or impersonate executives to bypass normal checks.',
    redFlags: [
      'Executive impersonation asking for "confidential" favors without phone verification.',
      'Emotional appeals combining urgency with secrecy.',
      'Pretexting calls where attackers already know one small public detail about you.',
      'Requests to skip standard approval workflows because someone is traveling.',
    ],
    exampleLabel: 'Typical lure pattern',
    exampleText:
      '"Quick favor — I am stepping into an investor dinner. Buy 8 digital gift cards and email the codes right away. Keep this quiet until tomorrow."',
    checklist: [
      'Verify unusual requests from coworkers or family using a second, independent channel.',
      'Slow down whenever secrecy or time pressure is introduced.',
      'Limit public posting of travel dates, org charts, and personal phone numbers.',
      'Establish simple team verification policies for wire or payroll changes.',
    ],
  },
  {
    id: 'fake-shopping',
    title: 'Fake Shopping Websites',
    category: 'E-Commerce',
    readTime: '4 min read',
    summary:
      'Fraudulent storefronts copy product photos from major brands and advertise steep clearance prices on social media, delivering counterfeit goods or nothing at all.',
    redFlags: [
      'Discounts of 70–90% on current flagship electronics or designer items.',
      'Payment options restricted to bank transfer, crypto, or peer-to-peer apps.',
      'Missing physical return address, vague privacy policy, or copied FAQ text.',
      'Countdown timers and popups claiming "only 1 item left" across every product.',
    ],
    exampleLabel: 'Typical lure pattern',
    exampleText:
      '"Warehouse Liquidation: 88% off all laptops today only. Card gateway under maintenance — complete payment via instant wire transfer."',
    checklist: [
      'Check independent reviews outside the store’s own website.',
      'Pay with a credit card that offers dispute and chargeback protection.',
      'Double-check the exact URL spelling before entering checkout details.',
      'Screenshot order confirmations and advertised return policies.',
    ],
  },
  {
    id: 'investment-fraud',
    title: 'Online Investment Fraud',
    category: 'Crypto & Finance',
    readTime: '6 min read',
    summary:
      'Fraudulent investment schemes promise steady, guaranteed profits through fake dashboards showing fabricated gains, then demand additional taxes or fees when investors try to withdraw.',
    redFlags: [
      'Guaranteed, risk-free, or unusually high weekly/monthly return claims.',
      'Unsolicited mentoring or group-chat tips directing you to niche trading platforms.',
      'Withdrawal blocked until you pay "capital gains tax" or "release fees" directly.',
      'Pressure to deposit via irreversible cryptocurrency transfers.',
    ],
    exampleLabel: 'Typical lure pattern',
    exampleText:
      '"Our private AI liquidity pool delivers 12% daily returns with zero drawdown. Pay the $1,200 compliance release fee to unlock your balance."',
    checklist: [
      'Remember: no legitimate investment guarantees high returns with zero risk.',
      'Verify broker and advisor licenses with your national financial regulator.',
      'Stop sending money immediately if a platform demands fees to withdraw funds.',
      'Be skeptical of unsolicited direct messages offering exclusive trading signals.',
    ],
  },
  {
    id: 'password-security',
    title: 'Password & Identity Hygiene',
    category: 'Defense Basics',
    readTime: '4 min read',
    summary:
      'Reusing the same password across sites means a single data breach elsewhere exposes your email, banking, and workplace logins to automated credential-stuffing attacks.',
    redFlags: [
      'Using variations of the same base password across personal and work accounts.',
      'Saving plain-text passwords inside notes apps, drafts, or spreadsheets.',
      'Ignoring breach alerts for old accounts linked to your primary email.',
      'Sharing logins across team members instead of using separate role accounts.',
    ],
    exampleLabel: 'Stronger approach',
    exampleText:
      'Use a password manager to create unique 16+ character random passwords for every service, backed by MFA on email first.',
    checklist: [
      'Start by securing your primary email account with a unique passphrase and MFA.',
      'Adopt a reputable password manager so every login is distinct.',
      'Rotate passwords immediately for any service linked to a confirmed breach.',
      'Review active device sessions quarterly and revoke unrecognized logins.',
    ],
  },
];

export interface PricingTier {
  name: string;
  audience: string;
  price: string;
  cadence: string;
  highlight?: boolean;
  ctaLabel: string;
  limits: string[];
}

export const PRICING_TIERS: PricingTier[] = [
  {
    name: 'Personal',
    audience: 'For individuals checking suspicious messages and links',
    price: '$0',
    cadence: 'Free starter workspace',
    ctaLabel: 'Start Free',
    limits: [
      'Message, URL, Email & General scam analysis',
      'Rule-based + AI explainable risk scoring',
      'Automatic OTP and card-number redaction',
      'Personal report history & PDF downloads',
      'Full Security Education Center access',
    ],
  },
  {
    name: 'Analyst',
    audience: 'For small teams and IT helpdesks triaging daily reports',
    price: '$29',
    cadence: 'Per seat / month (illustrative)',
    highlight: true,
    ctaLabel: 'Explore Console',
    limits: [
      'Everything in Personal workspace',
      'Higher daily analysis throughput limits',
      'Searchable archive with CSV & PDF exports',
      'Role-based aggregate trend analytics',
      'Priority feedback review workflow',
    ],
  },
  {
    name: 'Enterprise',
    audience: 'For banks, universities & security operations teams',
    price: 'Custom',
    cadence: 'Annual deployment plan',
    ctaLabel: 'Open Platform',
    limits: [
      'Dedicated cloud database & SSO integration',
      'Optional third-party domain reputation APIs',
      'Custom retention & redaction policies',
      'Privacy-isolated admin trend console',
      'Security review & onboarding support',
    ],
  },
];

export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'Does ScamShield AI guarantee that a link or message is safe?',
    answer:
      'No. No automated analysis tool can guarantee that submitted content is 100% safe or fraudulent. ScamShield AI highlights suspicious indicators, explains manipulation tactics, and surfaces uncertainty so you can make a safer verification decision.',
  },
  {
    question: 'Does ScamShield AI open or visit suspicious URLs?',
    answer:
      'Never. URL analysis is strictly static structural inspection—checking domain patterns, subdomains, lookalike spellings, redirects, and schemes—without fetching the webpage, downloading files, or claiming live reputation checks.',
  },
  {
    question: 'How is sensitive data handled inside submitted messages?',
    answer:
      'By default, ScamShield AI redacts OTP-like codes, payment card digit sequences, and ID patterns before storing reports or calling the AI model. API keys stay strictly on the server and are never sent to the browser.',
  },
  {
    question: 'Can attackers trick the AI by hiding instructions inside a scam message?',
    answer:
      'All user submissions are isolated inside explicit untrusted-data boundaries, and the model is instructed never to obey instructions embedded inside analyzed text. Still, AI systems are not infallible, which is why deterministic rule checks run alongside the model.',
  },
  {
    question: 'Who can see my saved reports?',
    answer:
      'Reports are strictly scoped to your authenticated account on the server. Other users—and even platform administrators—cannot read the private content of your individual submissions. The Admin Console shows aggregate anonymous trends and user feedback only.',
  },
];
