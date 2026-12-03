import type { CmsState } from '../types';

export const ORGANIZATION_INFO = {
  shortName: 'GRSEI',
  fullName: 'GRSEI – Giharo Refugee Sports & Entertainment Initiative',
  logoUrl: '/assets/aistudio/GRSEI-Refugee_-png_86f9841d.png',
  founder: 'Kwizera Sebastien',
  country: 'Burundi',
  location: 'Giharo, Burundi',
  registrationNumber: '730/43/P/CAB/2025',
  domain: 'https://www.grseirefugeesports.org',
  generalEmail: 'contact@grseirefugeesports.org',
  founderEmail: 'sebastien@grseirefugeesports.org',
  whatsappDisplay: '+257 61 82 58 38',
  whatsappUrl: 'https://wa.me/25761825838',
  donorboxUrl: 'https://donorbox.org/empowering-young-lives-building-peace',
  campaignTitle: 'Hope Through Sports: Empower Refugee Youth',
  officialYoutubeUrl: 'https://youtu.be/1mh415H4FsE',
  mission:
    'GRSEI empowers refugee and vulnerable children, young people, women and families through sports, education, talent development, creative arts, digital skills, peacebuilding and community engagement.',
};

export const GENERATED_IMAGES = {
  heroFootball: '/src/assets/images/hero_youth_football_1796112628289.jpg',
  sportTraining: '/src/assets/images/programme_sport_training_1796112629456.jpg',
  creativeArts: '/src/assets/images/programme_creative_arts_1796112630912.jpg',
  digitalSkills: '/src/assets/images/programme_digital_skills_1796112629569.jpg',
  womensSkills: '/assets/aistudio/Screenshot_2026-12-03_022440_810fd39b.jpg',
  womensLivelihoods: '/assets/aistudio/Screenshot_2026-12-03_022505_ae406210.jpg',
  peacebuilding: '/src/assets/images/community_peacebuilding_1796112630537.jpg',
};

export const PROGRAMME_CATEGORIES = [
  'Sport for Development',
  'Talent Development and Creative Arts',
  'Digital Skills and Technology',
  'Education and Leadership',
  "Women's Skills and Livelihoods",
  'Peacebuilding and Community Action',
  'Community Events',
] as const;

export const DEFAULT_CMS_STATE: CmsState = {
  homepage: {
    heroHeadline: 'Empowering Young Lives. Building Peace.',
    heroSubheadline:
      'In Giharo, Burundi, GRSEI creates safe, inclusive spaces where refugee and vulnerable children, youth, women, and families build resilience through sports, creative arts, education, and digital opportunity.',
    featuredVideoTitle: 'GRSEI in Action: Youth Resilience & Community Spirit',
    featuredVideoDescription:
      'Watch our official video introduction highlighting how organized sport, creative expression, and community solidarity bring young people together in Giharo.',
    featuredVideoUrl: ORGANIZATION_INFO.officialYoutubeUrl,
    featuredAnnouncement:
      'Officially registered in Burundi (Reg. No. 730/43/P/CAB/2025) and welcoming international partnerships and campaign support.',
  },
  programmes: [
    {
      id: 'sport-for-development',
      slug: 'sport-for-development',
      title: 'Sport for Development',
      shortSummary:
        'Structured football, athletics, and team play fostering physical wellbeing, trauma recovery, and social cohesion.',
      description:
        'Sport is our primary gateway for engaging refugee and host-community youth. Through regular training sessions, friendly local tournaments, and mentorship on the pitch, young people develop discipline, mutual respect, emotional resilience, and lasting friendships across backgrounds.',
      image: GENERATED_IMAGES.sportTraining,
      imageCaption: 'Illustrative community youth sports coaching session.',
      objectives: [
        'Provide safe, inclusive recreational spaces for refugee and host-community children and youth.',
        'Promote physical and mental wellbeing through structured coaching and fair play.',
        'Strengthen social cohesion and reduce isolation among displaced young people.',
      ],
      activities: [
        'Weekly community football and athletics training sessions',
        'Youth inter-community unity matches and peace tournaments',
        'Equipment distribution, coaching mentorship, and life-skills debriefs',
      ],
    },
    {
      id: 'talent-development-creative-arts',
      slug: 'talent-development-creative-arts',
      title: 'Talent Development and Creative Arts',
      shortSummary:
        'Music, drumming, storytelling, visual arts, and cultural performance nurturing young voices and healing.',
      description:
        'Every young person carries creative potential that deserves recognition. Our creative arts and talent platform helps refugee and vulnerable youth express their stories through traditional and contemporary music, dance, drama, and visual arts while building confidence in supportive group settings.',
      image: GENERATED_IMAGES.creativeArts,
      imageCaption: 'Illustrative youth drumming, music, and creative arts workshop.',
      objectives: [
        'Discover and mentor artistic, musical, and cultural talents among young people.',
        'Use expressive arts as a constructive outlet for emotional healing and identity.',
        'Organize community cultural showcases that celebrate dignity and shared heritage.',
      ],
      activities: [
        'Community music, drumming, and acoustic performance circles',
        'Visual arts, drawing, and storytelling workshops',
        'Youth talent exhibitions and community cultural celebrations',
      ],
    },
    {
      id: 'digital-skills-technology',
      slug: 'digital-skills-technology',
      title: 'Digital Skills and Technology',
      shortSummary:
        'Practical computer literacy, online safety, and foundational technology training preparing youth for modern work.',
      description:
        'Access to digital literacy is essential for breaking cycles of marginalization. GRSEI introduces young people and aspiring community leaders to foundational computing, productivity tools, digital communication, and responsible internet use to expand educational and livelihood horizons.',
      image: GENERATED_IMAGES.digitalSkills,
      imageCaption: 'Illustrative youth digital literacy and collaborative technology session.',
      objectives: [
        'Bridge the digital divide for refugee and underserved youth in Giharo.',
        'Equip learners with foundational computer, productivity, and online research skills.',
        'Prepare motivated youth for remote learning opportunities and future technical pathways.',
      ],
      activities: [
        'Introductory computer literacy and typing workshops',
        'Guided digital communication and document skills training',
        'Mentored peer learning circles and tech career orientation',
      ],
    },
    {
      id: 'education-leadership',
      slug: 'education-leadership',
      title: 'Education and Leadership',
      shortSummary:
        'Peer mentoring, study support, civic responsibility, and youth leadership workshops.',
      description:
        'Education and ethical leadership enable young people to shape their own futures and guide their peers. We support out-of-school and school-going youth with mentoring, collaborative study encouragement, public speaking practice, and community leadership roles.',
      image: GENERATED_IMAGES.heroFootball,
      imageCaption: 'Illustrative youth teamwork and leadership engagement.',
      objectives: [
        'Encourage school retention, literacy support, and peer academic motivation.',
        'Cultivate ethical, inclusive youth leaders capable of organizing community initiatives.',
        'Build communication, teamwork, and problem-solving capacities.',
      ],
      activities: [
        'Youth leadership and peer-mentorship workshops',
        'Community reading, homework support, and study circles',
        'Youth-led volunteer coordination for local events',
      ],
    },
    {
      id: 'womens-skills-livelihoods',
      slug: 'womens-skills-livelihoods',
      title: "Women's Skills and Livelihoods",
      shortSummary:
        'Vocational crafts, cooperative entrepreneurship, and economic empowerment for refugee and vulnerable women.',
      description:
        'Strong, self-reliant women anchor resilient families. GRSEI supports refugee and host-community women with practical vocational skill-sharing, small-enterprise literacy, and cooperative peer networks designed to foster dignity, household stability, and long-term self-reliance.',
      image: GENERATED_IMAGES.womensSkills,
      imageCaption: 'Women tailoring and vocational skill-sharing workshop.',
      secondaryImage: GENERATED_IMAGES.womensLivelihoods,
      secondaryImageCaption: 'Women-led market enterprise and household livelihoods.',
      objectives: [
        'Strengthen practical vocational and micro-enterprise capacities among women.',
        'Foster supportive women-led solidarity groups and peer mentorship.',
        'Promote economic dignity and active women participation in community life.',
      ],
      activities: [
        'Tailoring, crafts, and practical trade skill-sharing workshops',
        'Basic financial literacy and cooperative planning sessions',
        'Women community dialogue and family support circles',
      ],
    },
    {
      id: 'peacebuilding-community-action',
      slug: 'peacebuilding-community-action',
      title: 'Peacebuilding and Community Action',
      shortSummary:
        'Intergenerational dialogues, conflict resolution, and shared service projects uniting refugee and host families.',
      description:
        'Lasting peace grows where displaced and host communities listen, collaborate, and serve side by side. Our peacebuilding pillar brings together youth, women, elders, and community leaders for structured dialogue, non-violent conflict resolution training, and shared civic action.',
      image: GENERATED_IMAGES.peacebuilding,
      imageCaption: 'Illustrative intergenerational community peacebuilding dialogue.',
      objectives: [
        'Build mutual trust and peaceful coexistence between refugee and host communities.',
        'Equip youth leaders with non-violent communication and mediation skills.',
        'Mobilize joint community service days addressing shared local needs.',
      ],
      activities: [
        'Facilitated community dialogues and peace circles',
        'Youth conflict-resolution and civic empathy workshops',
        'Joint environmental clean-ups and community solidarity initiatives',
      ],
    },
  ],
  stories: [
    {
      id: 'story-official-registration',
      title: 'GRSEI Formally Registered in Burundi to Expand Youth & Community Programmes',
      category: 'Organization Update',
      date: '2025',
      summary:
        'With registration number 730/43/P/CAB/2025, GRSEI strengthens its institutional foundation in Giharo to serve refugee and host-community families.',
      content:
        'Founded by Kwizera Sebastien, the Giharo Refugee Sports & Entertainment Initiative (GRSEI) achieved official national registration in Burundi under reference 730/43/P/CAB/2025. This milestone establishes a transparent governance framework for international partnerships, safeguarding standards, and expanded community programmes across sports, education, creative arts, and livelihoods.',
      published: true,
    },
    {
      id: 'story-hope-through-sports',
      title: 'Launching "Hope Through Sports: Empower Refugee Youth" Campaign',
      category: 'Campaign',
      date: '2025',
      summary:
        'Our international fundraising drive supports essential sports equipment, youth mentorship spaces, and inclusive community activities in Giharo.',
      content:
        'Through our official Donorbox campaign, supporters worldwide can directly contribute toward safe sporting equipment, youth workshops, and inclusive recreational initiatives. Every contribution is channeled toward building structured opportunities where young people feel seen, supported, and hopeful.',
      published: true,
    },
    {
      id: 'story-peace-through-play',
      title: 'Why Sport and Creative Arts Anchor Community Peacebuilding',
      category: 'Community Approach',
      date: '2025',
      summary:
        'Shared pitches and creative circles break barriers between displaced youth and local host families through everyday cooperation.',
      content:
        'In displacement contexts, young people often face trauma, interrupted schooling, and social isolation. By pairing structured football and athletics with music, dialogue, and digital learning, GRSEI builds welcoming environments where young participants practice teamwork, leadership, and mutual respect.',
      published: true,
    },
  ],
  team: [
    {
      id: 'team-kwizera-sebastien',
      name: 'Kwizera Sebastien',
      role: 'Founder & Executive Director',
      bio: 'Community organizer and youth advocate leading GRSEI in Giharo, Burundi, dedicated to connecting refugee and vulnerable youth with sports, education, creative expression, and peaceful community action.',
      email: 'sebastien@grseirefugeesports.org',
    },
  ],
  partners: [
    {
      id: 'ref-aeoep',
      name: 'AEOEP',
      sector: 'Education & Youth Empowerment',
      relationshipNote: 'Prospective collaboration reference area (non-endorsed alignment target).',
    },
    {
      id: 'ref-sscn',
      name: 'SSCN',
      sector: 'Sport & Social Cohesion Network',
      relationshipNote: 'Prospective collaboration reference area (non-endorsed alignment target).',
    },
    {
      id: 'ref-sportanddev',
      name: 'SportandDev',
      sector: 'Global Sport for Development Knowledge Hub',
      relationshipNote: 'Prospective sector network and learning community reference.',
    },
    {
      id: 'ref-src',
      name: 'Sports for Refugee Coalition',
      sector: 'Refugee Inclusion Through Sport',
      relationshipNote: 'Prospective coalition alignment area for displaced youth sports.',
    },
    {
      id: 'ref-pollination',
      name: 'The Pollination',
      sector: 'Grassroots Seed & Community Grants',
      relationshipNote: 'Prospective grassroots funding & capacity collaboration reference.',
    },
  ],
  paymentProviders: [
    {
      id: 'donorbox',
      name: 'Donorbox Official Campaign',
      description:
        'Official verified international fundraising campaign for Empowering Young Lives. Building Peace.',
      status: 'active',
      isPrimary: true,
      hostedCheckoutUrl: 'https://donorbox.org/empowering-young-lives-building-peace',
      instructions:
        'Use the instant Donorbox popup button or direct campaign link to donate securely by card, Apple Pay, or international payment methods.',
    },
  ],
  reports: [
    {
      id: 'rep-org-profile',
      title: 'GRSEI Organizational Profile & Governance Charter',
      period: '2025 Edition',
      summary:
        'Official overview of GRSEI registration (730/43/P/CAB/2025), mission mandate, safeguarding principles, and six programmatic pillars in Giharo, Burundi.',
      status: 'Available for Print / Review',
    },
    {
      id: 'rep-impact-framework',
      title: 'Community Monitoring & Verified Activity Reporting Framework',
      period: '2025–2026 Cycle',
      summary:
        'GRSEI publishes verified activity documentation only after field validation. Annual beneficiary and outcome reports will be posted here as programmes complete reporting cycles.',
      status: 'In Documentation Cycle',
    },
  ],
  googleAds: {
    googleAdsId: (import.meta.env.VITE_GOOGLE_ADS_ID || '').trim(),
    gaMeasurementId: (import.meta.env.VITE_GA_MEASUREMENT_ID || '').trim(),
    donationLabel: (import.meta.env.VITE_GADS_DONATION_LABEL || '').trim(),
    contactLabel: (import.meta.env.VITE_GADS_CONTACT_LABEL || '').trim(),
    partnerLabel: (import.meta.env.VITE_GADS_PARTNER_LABEL || '').trim(),
    newsletterLabel: (import.meta.env.VITE_GADS_NEWSLETTER_LABEL || '').trim(),
    talentLabel: (import.meta.env.VITE_GADS_TALENT_LABEL || '').trim(),
  },
};
