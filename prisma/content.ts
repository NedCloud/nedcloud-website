export interface ServiceContentEntry {
  legacySlug?: string
  slug: string
  title: string
  description: string
  content: string
  icon: string
  features: string[]
  order: number
  published: boolean
}

export const DEFAULT_SITE_SETTINGS_CONTENT = {
  siteName: 'Nedcloud Solutions',
  siteTagline: 'CCIE Data Center, Infrastructure & Agentic AI Consulting',
  siteDescription:
    'CCIE Data Center (#44197) consulting by Michel van Kessel. 25+ years in Cisco Data Center networking, ACI, UCS, DWDM/CWDM, FC/FCoE storage, firewalls, Citrix NetScaler, troubleshooting, firmware/software upgrades, cloud, WAN, and practical Agentic AI.',
  email: 'info@nedcloudsolutions.nl',
  address: 'Netherlands',
  socialLinks: {
    linkedin: 'https://www.linkedin.com/in/michelvankessel',
    github: 'https://github.com/NedCloud',
  },
}

export const OWNER_TEAM_MEMBER = {
  id: 'owner',
  name: 'Michel van Kessel',
  role: 'Founder & Principal Data Center Consultant (CCIE DC #44197)',
  bio: 'CCIE Data Center holder for nearly 12 years (since 2014) with 25+ years in enterprise IT. Deeply analytical specialist in Cisco Data Center networking, ACI, UCS, DWDM/CWDM, FC/FCoE storage (Cisco MDS, Brocade, NetApp), firewalls (Firepower/ASA, Palo Alto, Fortinet), Citrix NetScaler (ADC/VPX/SDX), VMware & Nutanix, cloud & WAN connectivity, root-cause troubleshooting, production firmware & software upgrades, and practical Agentic AI automation.',
  email: 'michel@nedcloudsolutions.nl',
  linkedin: 'https://www.linkedin.com/in/michelvankessel',
  github: 'https://github.com/NedCloud',
  order: 1,
  published: true,
}

export const DEFAULT_SERVICES: ServiceContentEntry[] = [
  {
    legacySlug: 'infrastructure',
    slug: 'infrastructure',
    title: 'Cisco Data Center & Storage Fabrics',
    description:
      'Architecture, migration, and lifecycle engineering for Cisco ACI, Nexus/NX-OS, Cisco UCS servers, DWDM/CWDM optical interconnects, and FC/FCoE SAN (Cisco MDS & Brocade).',
    content:
      'Nearly 12 years of CCIE Data Center (#44197) expertise across the Cisco Data Center networking and server (UCS) stack, including Cisco ACI and Nexus/NX-OS fabrics.\n\nI design, migrate, and harden enterprise data centers end to end — covering DWDM/CWDM optical transport, Fibre Channel (FC/FCoE) storage fabrics (Cisco MDS, Brocade, NetApp), and data center platform software (VMware, Nutanix).',
    icon: 'server',
    features: [
      'Cisco ACI & Nexus / NX-OS Fabrics',
      'Cisco UCS Server Stack (Blades, Rack & Fabric Interconnects)',
      'DWDM / CWDM Optical Interconnects',
      'FC / FCoE SAN (Cisco MDS, Brocade & NetApp)',
    ],
    order: 1,
    published: true,
  },
  {
    legacySlug: 'agentic-ai',
    slug: 'troubleshooting',
    title: 'Analytical Troubleshooting & Diagnostics',
    description:
      'Methodical, cross-layer root-cause analysis across fabrics, UCS, storage, firewalls, Citrix NetScaler load balancers, WAN/Internet edge, and platform software.',
    content:
      'When complex production environments misbehave, guessing wastes time and risks outages. I bring a deeply analytical, evidence-driven approach to isolate faults end to end across every hop.\n\nFrom optical signal issues (DWDM/CWDM) and FC/FCoE storage fabrics to Cisco ACI/Nexus, UCS, firewalls (Cisco Firepower/ASA, Palo Alto, Fortinet), Citrix NetScaler (ADC/VPX/SDX), WAN/Internet edge, and VMware/Nutanix platform software — I trace problems to their true root cause.',
    icon: 'activity',
    features: [
      'Cross-Layer Root-Cause Analysis',
      'Cisco ACI, Nexus & UCS Diagnostics',
      'Firewalls (Firepower/ASA, Palo Alto, Fortinet)',
      'Load Balancers (Citrix NetScaler ADC/VPX/SDX)',
    ],
    order: 2,
    published: true,
  },
  {
    legacySlug: 'fullstack',
    slug: 'upgrades',
    title: 'Firmware & Software Upgrades',
    description:
      'Structured, low-risk production lifecycle upgrades across Cisco ACI, Nexus, UCS, SAN switches, firewalls, Citrix NetScaler, and data center platform software.',
    content:
      'Production upgrades in tightly coupled data centers require careful dependency mapping and disciplined execution.\n\nI plan and execute complex firmware and software upgrades across Cisco ACI, Nexus/NX-OS, Cisco UCS (Fabric Interconnects, IOMs, blade/rack firmware), Cisco MDS/Brocade SAN, firewalls, Citrix NetScaler (ADC/VPX/SDX), and VMware/Nutanix platforms — complete with HCL compatibility checks, pre-flight health audits, minimal-downtime sequencing, post-upgrade validation, and rollback plans.',
    icon: 'refresh',
    features: [
      'Cisco ACI, Nexus & UCS Lifecycle Upgrades',
      'SAN, Firewall & Citrix NetScaler Upgrades',
      'HCL Validation & Pre-Flight Health Checks',
      'Minimal-Downtime Execution & Rollback Plans',
    ],
    order: 3,
    published: true,
  },
  {
    legacySlug: 'cloud',
    slug: 'cloud-ai',
    title: 'Cloud, WAN & Practical Agentic AI',
    description:
      'Resilient WAN/Internet edge and hybrid cloud connectivity (Azure, AWS, GCP), data center platform software, and practical automation & Agentic AI for operations.',
    content:
      'Connecting enterprise data centers reliably to WAN, Internet edge, and public cloud platforms (Azure, AWS, GCP) while maintaining security and operational visibility.\n\nBuilding on 25+ years of real infrastructure operations, I also help teams adopt practical DevNet automation, Infrastructure-as-Code, and governed Agentic AI assistants for telemetry analysis, troubleshooting support, and secure LLM workflows.',
    icon: 'cloud',
    features: [
      'WAN & Internet Edge Architecture',
      'Hybrid & Multi-Cloud (Azure, AWS, GCP)',
      'VMware, Nutanix & Platform Modernization',
      'DevNet Automation & Practical Agentic AI',
    ],
    order: 4,
    published: true,
  },
]
