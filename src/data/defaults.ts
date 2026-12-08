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
  globalGivingUrl:
    'https://www.globalgiving.org/projects/hope-through-sports-empower-refugee-children/',
  globalGivingMonthlyUrl:
    'https://www.globalgiving.org/projects/hope-through-sports-empower-refugee-children/?show=recurring',
  globalGivingSafeHomeUrl:
    'https://www.globalgiving.org/projects/a-safe-home-and-future-for-50-children/',
  globalGivingSafeHomeTitle: 'A.E.O.E.P. – A Safe Home and Future for 50 Children',
  globalGivingShortUrl: 'https://goto.gg/80457',
  globalGivingCartEndpoint: 'https://www.globalgiving.org/dy/cart/view/gg.html',
  globalGivingWidgetScriptUrl: 'https://www.globalgiving.org/javascript/widget/widget.js',
  globalGivingButtonImageUrl: 'https://www.globalgiving.org/img/buttons/donate_now.png',
  globalGivingBadgesImageUrl: '/assets/aistudio/Screenshot_2026-12-05_210736_b684a5bd.jpg',
  globalGivingProjectId: '80457',
  globalGivingProjectName: 'Hope Through Sports Empower Refugee Children',
  campaignTitle: 'SUPPORT REFUGEE CHILDREN THROUGH SPORTS',
  officialYoutubeUrl: 'https://youtu.be/1mh415H4FsE',
  facebookUrl: 'https://www.facebook.com/profile.php?id=61587271952192',
  linkedinUrl: 'https://www.linkedin.com/in/sebastian-kwizera-723747435/',
  instagramUrl: 'https://www.instagram.com/grsei_refugee_sports/',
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
    heroBadge: `Giharo, Burundi · Reg. ${ORGANIZATION_INFO.registrationNumber}`,
    heroHeadline: 'Empowering Young Lives. Building Peace.',
    heroSubheadline:
      'In Giharo, Burundi, GRSEI creates safe, inclusive spaces where refugee and vulnerable children, youth, women, and families build resilience through sports, creative arts, education, and digital opportunity.',
    heroImageUrl: GENERATED_IMAGES.heroFootball,
    heroVideoUrl: '',
    heroPrimaryCtaLabel: 'Donate Now',
    heroTalentCtaLabel: 'Join Now Talent Unbound',
    heroSecondaryCtaLabel: 'Explore Our Programmes',
    factsStrip: [
      {
        label: 'Official Registration',
        value: ORGANIZATION_INFO.registrationNumber,
        subtitle: 'Registered nonprofit organization in Burundi',
      },
      {
        label: 'Community Scope',
        value: '6 Core Programmes',
        subtitle: 'Sports, creative arts, digital skills, leadership, women & peace',
      },
      {
        label: 'Operating Base',
        value: ORGANIZATION_INFO.location,
        subtitle: 'Serving refugee and host-community families',
      },
      {
        label: 'Reporting Transparency',
        value: 'Verified Metrics Only',
        subtitle: 'View documented reports & field media',
      },
    ],
    programmesEyebrow: 'Our Work in Giharo',
    programmesHeading: 'Six Integrated Pillars of Youth & Community Empowerment',
    featuredVideoEyebrow: 'Featured Documentary Film',
    featuredVideoTitle: 'GRSEI in Action: Youth Resilience & Community Spirit',
    featuredVideoDescription:
      'Watch our official video introduction highlighting how organized sport, creative expression, and community solidarity bring young people together in Giharo.',
    featuredVideoUrl: ORGANIZATION_INFO.officialYoutubeUrl,
    featuredAnnouncement:
      'Officially registered in Burundi (Reg. No. 730/43/P/CAB/2025) and welcoming international partnerships and campaign support.',
    newsEyebrow: 'Blog & Community Updates',
    newsHeading: 'Latest News & Activities',
    partnersEyebrow: 'Collaboration & Alignment',
    partnersHeading: 'Building Global Alliances for Refugee Youth',
    partnersDescription:
      'GRSEI welcomes transparent, accountable partnerships with international NGOs, foundations, UN agencies, sports coalitions, and educational institutions. The networks listed alongside represent prospective collaboration and sector alignment areas—we never claim formal endorsement without signed agreements.',
    talentEyebrow: 'Official Creator Platform · Giharo & Beyond',
    talentHeading: 'GRSEI Talent Unbound',
    talentDescription:
      'Are you a young athlete, musician, dancer, painter, or digital creator? Register with Gmail, Facebook, or email, submit two social media links for official verification (15 minutes – 4 hours), publish photos and videos, and invite friends to reach Level 1 Bronze, Level 2 Silver, and Level 3 Gold.',
    donateEyebrow: 'Official GlobalGiving Project · ID: 80457',
    donateHeading: 'SUPPORT REFUGEE CHILDREN THROUGH SPORTS',
    donateDescription:
      'Your donation helps GRSEI empower refugee and vulnerable children and young people through sports, education, talent development, peacebuilding, and community engagement.',
    donateCardTitle: 'Hope Through Sports Empower Refugee Children',
    donateCardDescription:
      'All online donations are securely processed through GlobalGiving (Project ID: 80457). Clicking Donate redirects you directly to GlobalGiving in a new browser tab.',
  },
  about: {
    headerEyebrow: 'About Our Organization',
    headerHeadline: 'Rooted in Giharo. Committed to Youth Dignity and Peace.',
    headerSubtitle:
      'GRSEI – Giharo Refugee Sports & Entertainment Initiative is a legally registered grassroots nonprofit organization in Burundi dedicated to unlocking resilience, education, and community cohesion for refugee and vulnerable populations.',
    storyEyebrow: 'Our Story & Community Approach',
    storyHeadline: 'Why Sports, Arts, and Skills Matter in Displacement',
    storyParagraph1:
      'Displacement interrupts far more than housing—it disrupts schooling, social belonging, mentorship, and safe spaces to grow. In Giharo, Burundi, GRSEI emerged from a clear conviction: young people and families need structured, joyful spaces where healing and practical skill-building happen together.',
    storyParagraph2:
      "Our community-centered approach begins by bringing refugee and host-community youth onto the same pitch and into the same learning circles. Through football, creative arts, digital literacy, women's livelihoods, and peace dialogues, participants build trust across backgrounds while gaining tools for self-reliance.",
    storyImageUrl: GENERATED_IMAGES.peacebuilding,
    storyImageCaption:
      "Illustrative scene reflecting GRSEI's intergenerational dialogue and community-centered approach.",
    missionTitle: 'Holistic Grassroots Empowerment',
    missionText: ORGANIZATION_INFO.mission,
    visionTitle: 'Peaceful, Self-Reliant Communities',
    visionText:
      'A welcoming society in Burundi and the wider region where refugee and vulnerable children, youth, and women thrive with dignity, recognized talent, digital readiness, and peaceful coexistence.',
    founderQuote:
      '"When young people step onto a pitch or pick up a drum, a notebook, or a laptop in a safe environment, they are reminded that displacement does not define the limits of their future. GRSEI exists to stand beside youth, women, and families in Giharo with consistent opportunity and dignity."',
    founderPhotoUrl: '',
  },
  siteSettings: {
    logoUrl: ORGANIZATION_INFO.logoUrl,
    generalEmail: ORGANIZATION_INFO.generalEmail,
    founderEmail: ORGANIZATION_INFO.founderEmail,
    whatsappDisplay: ORGANIZATION_INFO.whatsappDisplay,
    whatsappUrl: ORGANIZATION_INFO.whatsappUrl,
    location: ORGANIZATION_INFO.location,
    registrationNumber: ORGANIZATION_INFO.registrationNumber,
    footerMission: ORGANIZATION_INFO.mission,
    footerNewsletterTitle: 'Receive Stories & Updates From Giharo',
    footerNewsletterDescription:
      'Join our mailing list to receive youth programme milestones, community events, and partnership updates.',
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
      title: 'Supporting "Hope Through Sports Empower Refugee Children" on GlobalGiving',
      category: 'Campaign',
      date: '2025',
      summary:
        'Our international fundraising drive on GlobalGiving (Project ID: 80457) supports essential sports equipment, youth mentorship spaces, and inclusive community activities.',
      content:
        'Through our official GlobalGiving project (Hope Through Sports Empower Refugee Children · Project ID: 80457), supporters worldwide can contribute toward safe sporting equipment, youth workshops, education, and inclusive community peacebuilding. All online contributions are securely processed directly on GlobalGiving.',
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
      name: 'A.E.O.E.P',
      sector: 'Former Umbrella Organization (Separate Legal Entity)',
      relationshipStatus: 'umbrella-history',
      relationshipNote:
        'A.E.O.E.P is a separate organization that previously served as an umbrella organization and administered the GlobalGiving project "Hope Through Sports Empower Refugee Children". GRSEI operates independently under Burundi registration 730/43/P/CAB/2025.',
    },
    {
      id: 'ref-sscn',
      name: 'SSCN',
      sector: 'Sport & Social Cohesion Network',
      relationshipStatus: 'prospective',
      relationshipNote: 'Prospective collaboration reference area (non-endorsed alignment target).',
    },
    {
      id: 'ref-sportanddev',
      name: 'SportandDev',
      sector: 'Global Sport for Development Knowledge Hub',
      relationshipStatus: 'prospective',
      relationshipNote: 'Prospective sector network and learning community reference.',
    },
    {
      id: 'ref-src',
      name: 'Sports for Refugee Coalition',
      sector: 'Refugee Inclusion Through Sport',
      relationshipStatus: 'prospective',
      relationshipNote: 'Prospective coalition alignment area for displaced youth sports.',
    },
    {
      id: 'ref-pollination',
      name: 'The Pollination',
      sector: 'Grassroots Seed & Community Grants',
      relationshipStatus: 'prospective',
      relationshipNote: 'Prospective grassroots funding & capacity collaboration reference.',
    },
  ],
  paymentProviders: [
    {
      id: 'globalgiving',
      name: 'GlobalGiving Official Project (#80457)',
      description:
        'Official GlobalGiving fundraising project: Hope Through Sports Empower Refugee Children (Project ID: 80457).',
      status: 'active',
      isPrimary: true,
      hostedCheckoutUrl:
        'https://www.globalgiving.org/projects/hope-through-sports-empower-refugee-children/',
      instructions:
        'All online donations are securely processed through GlobalGiving (Project ID: 80457 · Short link: http://goto.gg/80457).',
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
    googleAdsId: (import.meta.env.VITE_GOOGLE_ADS_ID || 'AW-18595148019').trim(),
    gaMeasurementId: (import.meta.env.VITE_GA_MEASUREMENT_ID || '').trim(),
    pageViewLabel: (import.meta.env.VITE_GADS_PAGEVIEW_LABEL || '').trim(),
    donationLabel: (import.meta.env.VITE_GADS_DONATION_LABEL || '').trim(),
    contactLabel: (
      import.meta.env.VITE_GADS_CONTACT_LABEL || 'bIEPCLegt8QdEPPh7aJF'
    ).trim(),
    partnerLabel: (import.meta.env.VITE_GADS_PARTNER_LABEL || '').trim(),
    newsletterLabel: (import.meta.env.VITE_GADS_NEWSLETTER_LABEL || '').trim(),
    talentLabel: (import.meta.env.VITE_GADS_TALENT_LABEL || '').trim(),
  },
  talentUnbound: {
    slogan: 'TALENT HAS NO BORDERS.',
    sloganSupportingText:
      'We believe talent has no nationality, background, or geographical limitation. Every young person deserves an opportunity to discover their potential, develop their abilities, and share their talent with the world.',
    journeyHeading: 'OUR CREATOR JOURNEY – REAL TALENT, REAL GROWTH',
    journeySubtitle:
      'Discovering, promoting, and empowering young talents to reach audiences beyond borders.',
    aboutHeading: 'HOW OUR JOURNEY BEGAN',
    aboutStoryParagraphs: [
      'Talent Unbound was established by Giharo Refugee Sports & Entertainment Initiative (GRSEI) to discover, promote, develop, and provide visibility to talented young people.',
      'From its early stages, the programme began welcoming content creators who wanted to showcase their creativity and reach wider audiences through digital platforms.',
      'Among its pioneering creators were Milcash and Black Comedy.',
      'Within approximately three months, Milcash reached around 300,000 followers. Black Comedy, who had already built an audience of more than 100,000 followers on TikTok, gained approximately 50,000 additional followers after joining Talent Unbound.',
      'These early milestones encouraged the programme to continue welcoming new creators and developing more opportunities for young people to showcase their abilities.',
      'Today, Talent Unbound continues to build a growing creative community through content creation, talent competitions, digital engagement, and community events.',
      'The programme also organizes Talent Unbound Events, including its second edition of talent competitions, providing opportunities for young people to demonstrate their talents, creativity, and potential.',
      'Our vision is to connect talented young people across communities and countries, creating opportunities for collaboration, recognition, friendship, and growth.',
    ],
    creatorStories: [
      {
        id: 'pioneer-milcash',
        storyLabel: 'Creator Story 01',
        name: 'Milcash',
        programme: 'Talent Unbound – GRSEI',
        isPioneer: true,
        featured: true,
        achievementSummary:
          'Milcash is one of the pioneering content creators featured in the Talent Unbound programme. Within approximately three months, Milcash reached around 300,000 followers, demonstrating the potential of creativity, consistency, and digital talent when young people receive opportunities and visibility.',
        reportedMilestoneLabel: 'Reported Milestone Followers',
        reportedMilestoneValue: '~300,000',
        secondaryMilestoneLabel: 'Reported Milestone Window',
        secondaryMilestoneValue: '~3 Months',
        highlights: [
          'Approximately 300,000 followers.',
          'Reached within approximately three months.',
          'One of the pioneering creators in Talent Unbound.',
        ],
        historicalMilestoneRecord:
          'Reported milestone of approximately 300,000 followers reached within approximately three months as a pioneering creator in Talent Unbound.',
        currentFollowersNote: '',
        photoUrl: '',
        photoCaption: '',
        verifiedSocialLinks: [],
      },
      {
        id: 'pioneer-black-comedy',
        storyLabel: 'Creator Story 02',
        name: 'Black Comedy',
        programme: 'Talent Unbound – GRSEI',
        isPioneer: true,
        featured: true,
        achievementSummary:
          'Black Comedy joined Talent Unbound with an existing TikTok audience of more than 100,000 followers. Since joining the programme, the creator has gained approximately 50,000 additional followers, bringing the audience to an important growth milestone of more than 150,000 followers.',
        reportedMilestoneLabel: 'Reported Milestone Audience',
        reportedMilestoneValue: '150,000+',
        secondaryMilestoneLabel: 'Reported Post-Joining Growth',
        secondaryMilestoneValue: '+50,000 (from 100,000+)',
        highlights: [
          'More than 100,000 followers before joining Talent Unbound.',
          'Approximately 50,000 additional followers after joining.',
          'More than 150,000 followers as a reported milestone.',
        ],
        historicalMilestoneRecord:
          'Joined with 100,000+ TikTok followers and gained approximately 50,000 additional followers, reaching a reported milestone of more than 150,000 followers.',
        currentFollowersNote: '',
        photoUrl: '',
        photoCaption: '',
        verifiedSocialLinks: [],
      },
    ],
  },
};
