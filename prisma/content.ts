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
  siteTagline: 'CCIE Data Center, Upgrades & Troubleshooting',
  siteDescription:
    'CCIE Data Center (#44197) consulting by Michel van Kessel. 25+ years in Cisco ACI, UCS, DWDM/CWDM, FC/FCoE storage, firewalls, Citrix NetScaler, troubleshooting, firmware upgrades, cloud, and WAN.',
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
  bio: 'CCIE Data Center #44197 for nearly 12 years (since 2014), with 25+ years in IT infrastructure. Focused on Cisco ACI, Nexus, UCS, DWDM/CWDM, FC/FCoE (Cisco MDS, Brocade, NetApp), firewalls (Firepower/ASA, Palo Alto, Fortinet), Citrix NetScaler (ADC/VPX/SDX), VMware, Nutanix, cloud, WAN, troubleshooting, and firmware/software upgrades.',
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
      'Design, migrations, and day-to-day engineering for Cisco ACI, Nexus/NX-OS, UCS servers, DWDM/CWDM optical links, and FC/FCoE SAN (Cisco MDS & Brocade).',
    content:
      'Nearly 12 years of CCIE Data Center (#44197) work on Cisco data center networking and UCS compute, including ACI and Nexus/NX-OS fabrics.\n\nI design, migrate, and clean up data center stacks across DWDM/CWDM optical links, Fibre Channel (FC/FCoE) storage (Cisco MDS, Brocade, NetApp), and platform software like VMware and Nutanix.',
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
    title: 'Troubleshooting & Root-Cause Analysis',
    description:
      'Tracing cross-layer issues across fabrics, UCS, storage, firewalls, Citrix NetScaler, WAN/Internet edge, and platform software.',
    content:
      'I work methodically through packet paths, logs, counters, and hardware state instead of guessing.\n\nThat covers DWDM/CWDM optical issues, FC/FCoE storage, Cisco ACI/Nexus, UCS, firewalls (Firepower/ASA, Palo Alto, Fortinet), Citrix NetScaler (ADC/VPX/SDX), WAN/Internet edge, and VMware/Nutanix platform software.',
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
      'Low-risk production upgrades for Cisco ACI, Nexus, UCS, SAN switches, firewalls, Citrix NetScaler, and data center platform software.',
    content:
      'Good upgrades come down to preparation: checking compatibility matrices, mapping dependencies, and knowing how to roll back.\n\nI plan and run upgrades across Cisco ACI, Nexus/NX-OS, UCS (Fabric Interconnects, IOMs, blades/rack), Cisco MDS/Brocade SAN, firewalls, Citrix NetScaler (ADC/VPX/SDX), and VMware/Nutanix, with pre-flight health checks, minimal downtime, and post-upgrade verification.',
    icon: 'refresh',
    features: [
      'Cisco ACI, Nexus & UCS Upgrades',
      'SAN, Firewall & Citrix NetScaler Upgrades',
      'HCL Checks & Pre-Flight Health Audits',
      'Minimal Downtime & Rollback Plans',
    ],
    order: 3,
    published: true,
  },
  {
    legacySlug: 'cloud',
    slug: 'cloud-ai',
    title: 'Cloud, WAN & Automation',
    description:
      'WAN/Internet edge and hybrid cloud connectivity (Azure, AWS, GCP), platform software, and practical automation & Agentic AI.',
    content:
      'Connecting on-prem data centers cleanly to the WAN, Internet edge, and public cloud (Azure, AWS, GCP) while keeping routing, security, and visibility straightforward.\n\nOn the automation side, I help teams put DevNet tooling, Infrastructure-as-Code, and self-hosted AI assistants to work on telemetry, diagnostics, and routine operations.',
    icon: 'cloud',
    features: [
      'WAN & Internet Edge Architecture',
      'Hybrid & Multi-Cloud (Azure, AWS, GCP)',
      'VMware, Nutanix & Platform Software',
      'DevNet Automation & Agentic AI',
    ],
    order: 4,
    published: true,
  },
]
