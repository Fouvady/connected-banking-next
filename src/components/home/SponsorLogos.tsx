'use client';

import React from 'react';

// ── Monochrome white SVG logos for all sponsors ──
// Each logo is a clean, recognizable brand mark rendered in white.

const VisaLogo = () => (
  <svg viewBox="0 0 120 40" className="h-5 w-auto" fill="none">
    <text x="0" y="30" fontFamily="Georgia, 'Times New Roman', serif" fontSize="28" fontStyle="italic" fontWeight="400" fill="white">VISA</text>
  </svg>
);

const MastercardLogo = () => (
  <svg viewBox="0 0 80 40" className="h-5 w-auto" fill="none">
    <circle cx="28" cy="20" r="14" stroke="white" strokeWidth="1.5" fill="none" />
    <circle cx="52" cy="20" r="14" stroke="white" strokeWidth="1.5" fill="none" />
    <path d="M40 8.5a14 14 0 0 1 0 23" stroke="white" strokeWidth="1.5" fill="none" />
  </svg>
);

const SWIFTLogo = () => (
  <svg viewBox="0 0 100 40" className="h-5 w-auto" fill="none">
    <text x="0" y="29" fontFamily="system-ui, sans-serif" fontSize="24" fontWeight="700" fill="white" letterSpacing="0.08em">SWIFT</text>
  </svg>
);

const StandardCharteredLogo = () => (
  <svg viewBox="0 0 200 40" className="h-5 w-auto" fill="none">
    <text x="0" y="27" fontFamily="system-ui, sans-serif" fontSize="18" fontWeight="600" fill="white" letterSpacing="0.02em">STANDARD CHARTERED</text>
  </svg>
);

const OracleLogo = () => (
  <svg viewBox="0 0 200 40" className="h-5 w-auto" fill="none">
    <text x="0" y="27" fontFamily="system-ui, sans-serif" fontSize="17" fontWeight="700" fill="white" letterSpacing="0.01em">ORACLE</text>
    <text x="78" y="27" fontFamily="system-ui, sans-serif" fontSize="13" fontWeight="400" fill="white" opacity="0.7" letterSpacing="0.01em">FINANCIAL SERVICES</text>
  </svg>
);

const SAPLogo = () => (
  <svg viewBox="0 0 60 40" className="h-5 w-auto" fill="none">
    <text x="0" y="30" fontFamily="system-ui, sans-serif" fontSize="30" fontWeight="900" fill="white" letterSpacing="0.05em">SAP</text>
  </svg>
);

const MicrosoftLogo = () => (
  <svg viewBox="0 0 100 40" className="h-5 w-auto" fill="none">
    <rect x="0" y="4" width="16" height="16" rx="1" fill="white" />
    <rect x="18" y="4" width="16" height="16" rx="1" fill="white" />
    <rect x="0" y="22" width="16" height="16" rx="1" fill="white" />
    <rect x="18" y="22" width="16" height="16" rx="1" fill="white" />
    <text x="40" y="26" fontFamily="system-ui, sans-serif" fontSize="14" fontWeight="400" fill="white" letterSpacing="0.02em">Microsoft</text>
  </svg>
);

const IBMLogo = () => (
  <svg viewBox="0 0 60 40" className="h-5 w-auto" fill="none">
    <text x="0" y="28" fontFamily="system-ui, sans-serif" fontSize="24" fontWeight="700" fill="white" letterSpacing="0.12em">IBM</text>
  </svg>
);

const FISLogo = () => (
  <svg viewBox="0 0 50 40" className="h-5 w-auto" fill="none">
    <text x="0" y="29" fontFamily="system-ui, sans-serif" fontSize="28" fontWeight="800" fill="white" letterSpacing="0.04em">FIS</text>
  </svg>
);

const TemenosLogo = () => (
  <svg viewBox="0 0 130 40" className="h-5 w-auto" fill="none">
    <text x="0" y="28" fontFamily="system-ui, sans-serif" fontSize="22" fontWeight="300" fill="white" letterSpacing="0.04em">temenos</text>
  </svg>
);

const AWSLogo = () => (
  <svg viewBox="0 0 100 40" className="h-5 w-auto" fill="none">
    <text x="0" y="27" fontFamily="system-ui, sans-serif" fontSize="22" fontWeight="600" fill="white" letterSpacing="0.01em">AWS</text>
    <path d="M0 35 Q10 32 20 34 Q30 36 40 33 Q50 30 60 33 Q70 36 80 34 Q90 32 100 35" stroke="white" strokeWidth="1.2" fill="none" opacity="0.6" />
  </svg>
);

const GoogleCloudLogo = () => (
  <svg viewBox="0 0 180 40" className="h-5 w-auto" fill="none">
    {/* Cloud icon */}
    <path d="M20 26 a8 8 0 0 1 0-14 a6 6 0 0 1 11-4 a7 7 0 0 1 13 8 a5 5 0 0 1-2 10 z" stroke="white" strokeWidth="1.2" fill="none" />
    <text x="44" y="27" fontFamily="system-ui, sans-serif" fontSize="15" fontWeight="400" fill="white" letterSpacing="0.01em">Google Cloud</text>
  </svg>
);

const DeloitteLogo = () => (
  <svg viewBox="0 0 120 40" className="h-5 w-auto" fill="none">
    <circle cx="6" cy="20" r="5" fill="white" />
    <text x="18" y="27" fontFamily="system-ui, sans-serif" fontSize="19" fontWeight="300" fill="white" letterSpacing="0.02em">Deloitte</text>
  </svg>
);

const PwCLogo = () => (
  <svg viewBox="0 0 60 40" className="h-5 w-auto" fill="none">
    <text x="0" y="28" fontFamily="system-ui, sans-serif" fontSize="24" fontWeight="700" fill="white" letterSpacing="0.01em">PwC</text>
  </svg>
);

const EYLogo = () => (
  <svg viewBox="0 0 50 40" className="h-5 w-auto" fill="none">
    <text x="0" y="28" fontFamily="system-ui, sans-serif" fontSize="26" fontWeight="800" fill="white" letterSpacing="0.02em">EY</text>
  </svg>
);

const AccentureLogo = () => (
  <svg viewBox="0 0 140 40" className="h-5 w-auto" fill="none">
    <text x="0" y="26" fontFamily="Georgia, serif" fontSize="19" fontWeight="400" fill="white" fontStyle="italic" letterSpacing="0.01em">accenture</text>
    <path d="M-2 14 L10 20 L-2 26" stroke="white" strokeWidth="1.5" fill="none" />
  </svg>
);

const FlutterwaveLogo = () => (
  <svg viewBox="0 0 160 40" className="h-5 w-auto" fill="none">
    {/* Wave bars */}
    <rect x="0" y="14" width="3" height="12" rx="1.5" fill="white" opacity="0.9" />
    <rect x="5" y="10" width="3" height="20" rx="1.5" fill="white" opacity="0.9" />
    <rect x="10" y="6" width="3" height="28" rx="1.5" fill="white" opacity="0.9" />
    <text x="20" y="27" fontFamily="system-ui, sans-serif" fontSize="17" fontWeight="600" fill="white" letterSpacing="0.01em">Flutterwave</text>
  </svg>
);

const MPesaLogo = () => (
  <svg viewBox="0 0 100 40" className="h-5 w-auto" fill="none">
    <text x="0" y="28" fontFamily="system-ui, sans-serif" fontSize="20" fontWeight="700" fill="white" letterSpacing="0.01em">M</text>
    <text x="16" y="28" fontFamily="system-ui, sans-serif" fontSize="20" fontWeight="400" fill="white" letterSpacing="0.01em">-Pesa</text>
    {/* Signal bars */}
    <rect x="72" y="22" width="3" height="8" rx="1" fill="white" opacity="0.5" />
    <rect x="77" y="18" width="3" height="12" rx="1" fill="white" opacity="0.6" />
    <rect x="82" y="14" width="3" height="16" rx="1" fill="white" opacity="0.7" />
    <rect x="87" y="10" width="3" height="20" rx="1" fill="white" opacity="0.8" />
  </svg>
);

const PaystackLogo = () => (
  <svg viewBox="0 0 130 40" className="h-5 w-auto" fill="none">
    <circle cx="12" cy="20" r="10" stroke="white" strokeWidth="1.5" fill="none" />
    <text x="6" y="25" fontFamily="system-ui, sans-serif" fontSize="14" fontWeight="700" fill="white">P</text>
    <text x="28" y="27" fontFamily="system-ui, sans-serif" fontSize="17" fontWeight="500" fill="white" letterSpacing="0.01em">Paystack</text>
  </svg>
);

const CellulantLogo = () => (
  <svg viewBox="0 0 130 40" className="h-5 w-auto" fill="none">
    {/* Cell dots */}
    <circle cx="8" cy="14" r="3" stroke="white" strokeWidth="1" fill="none" />
    <circle cx="16" cy="14" r="3" stroke="white" strokeWidth="1" fill="none" />
    <circle cx="8" cy="24" r="3" stroke="white" strokeWidth="1" fill="none" />
    <circle cx="16" cy="24" r="3" stroke="white" strokeWidth="1" fill="none" />
    <text x="26" y="27" fontFamily="system-ui, sans-serif" fontSize="17" fontWeight="400" fill="white" letterSpacing="0.01em">Cellulant</text>
  </svg>
);

// ── Logo Registry ───────────────────────────────────────────

const logoMap: Record<string, React.FC> = {
  'Standard Chartered': StandardCharteredLogo,
  'Mastercard': MastercardLogo,
  'SWIFT': SWIFTLogo,
  'Visa': VisaLogo,
  'Oracle Financial Services': OracleLogo,
  'SAP': SAPLogo,
  'Microsoft': MicrosoftLogo,
  'IBM': IBMLogo,
  'FIS': FISLogo,
  'Temenos': TemenosLogo,
  'AWS': AWSLogo,
  'Google Cloud': GoogleCloudLogo,
  'Deloitte': DeloitteLogo,
  'PwC': PwCLogo,
  'EY': EYLogo,
  'Accenture': AccentureLogo,
  'Flutterwave': FlutterwaveLogo,
  'M-Pesa': MPesaLogo,
  'Paystack': PaystackLogo,
  'Cellulant': CellulantLogo,
};

export function SponsorLogo({ name }: { name: string }) {
  const LogoComponent = logoMap[name];
  if (LogoComponent) {
    return <LogoComponent />;
  }
  // Fallback: clean text
  return (
    <span className="text-[15px] font-semibold tracking-[-0.01em] text-white/75 whitespace-nowrap">
      {name}
    </span>
  );
}