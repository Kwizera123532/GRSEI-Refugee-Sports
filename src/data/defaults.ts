import type { CmsState } from '../types';

export const ORGANIZATION_INFO = {
  shortName: 'GRSEI',
  fullName: 'GRSEI – Giharo Refugee Sports & Entertainment Initiative',
  tagline: 'Empowering Young Lives. Building Peace.',
  logoUrl: '/assets/aistudio/GRSEI-Refugee_-png_86f9841d.png',
  founder: 'Kwizera Sebastien',
  country: 'Burundi',
  location: 'Giharo, Burundi',
  registrationNumber: '',
  domain: 'https://www.grseirefugeesports.org',
  generalEmail: 'contact@grseirefugeesports.org',
  infoEmail: 'info@grseirefugeesports.org',
  noReplyEmail: 'noreply@grseirefugeesports.org',
  founderEmail: 'contact@grseirefugeesports.org',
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
  campaignTitle: 'Your Support Can Open Doors to a Brighter Future.',
  officialYoutubeUrl: 'https://youtu.be/1mh415H4FsE',
  facebookUrl: 'https://www.facebook.com/profile.php?id=61587271952192',
  linkedinUrl: 'https://www.linkedin.com/in/sebastian-kwizera-723747435/',
  instagramUrl: 'https://www.instagram.com/grsei_refugee_sports/',
  mission:
    'GRSEI empowers refugee and vulnerable children, young people, women, and families in Giharo, Burundi through sports, education, talent development, creative arts, digital skills, peacebuilding, and community engagement.',
};

export const GENERATED_IMAGES = {
  heroPitchUnity: '/assets/aistudio/Jeunes_unis_par_le_sport_et_la_paix_181f0512.png',
  heroFootball: '/src/assets/images/hero_youth_football_1796112628289.jpg',
  sportTraining: '/assets/aistudio/1776298455882_01d2cfc8.jpg',
  sportAction: '/assets/aistudio/1776298452368_c445111c.jpg',
  sportWarmup: '/assets/aistudio/FB_IMG_1791931535015_c94dff67.jpg',
  creativeArts: '/src/assets/images/programme_creative_arts_1796112630912.jpg',
  culturalDance: '/assets/aistudio/FB_IMG_17893371004364343_32686299.jpg',
  digitalSkills: '/src/assets/images/programme_digital_skills_1796112629569.jpg',
  educationLeadership: '/assets/aistudio/IMG-20261005-WA3375_-_Copy_d57c0d86.jpg',
  academyCare: '/assets/aistudio/IMG-20261005-WA2894_66261d8a.jpg',
  womensSkills: '/assets/aistudio/Screenshot_2026-12-03_022440_810fd39b.jpg',
  womensLivelihoods: '/assets/aistudio/Screenshot_2026-12-03_022505_ae406210.jpg',
  peacebuilding: '/src/assets/images/community_peacebuilding_1796112630537.jpg',
  communityGathering: '/assets/aistudio/Distribution_de_gobelets_dans_une_salle_communautaire_144e1bc3.png',
  childrenNotebooks: '/assets/aistudio/FB_IMG_17893371099919303_1a4e9837.jpg',
  jerseysUnpack: '/assets/aistudio/D_ballage_de_maillots_sportifs_en_famille_ea45477c.png',
  youthClassroom: '/assets/aistudio/FB_IMG_17913088894597424_0edeff84.jpg',
};

export const VERIFIED_IMPACT_STATS = [
  {
    id: 'children-reached',
    value: '350+',
    label: 'Children Reached',
    category: 'Programme Reach',
    subtitle: 'Children reached through GRSEI activities and support.',
  },
  {
    id: 'direct-support',
    value: '150+',
    label: 'Direct Ongoing Support',
    category: 'Focused Care',
    subtitle: 'Children receiving direct support across mentorship, learning, and sports.',
  },
  {
    id: 'quarterly-events',
    value: '1,000+',
    label: 'Quarterly Community Reach',
    category: 'Every Three Months',
    subtitle:
      'Children and young people reached through GRSEI events and community activities over each three-month period.',
  },
] as const;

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
    heroBadge: 'Giharo, Burundi · Grassroots Humanitarian & Youth Initiative',
    heroHeadline: 'Empowering Young Lives. Building Peace.',
    heroSubheadline:
      'Across Giharo, Burundi, GRSEI creates welcoming, practical opportunities for refugee and vulnerable children, youth, women, and families—uniting sport, education, creativity, technology, and community peacebuilding.',
    heroImageUrl: GENERATED_IMAGES.heroPitchUnity,
    heroVideoUrl: '',
    heroPrimaryCtaLabel: 'DONATE NOW – CHANGE A LIFE',
    heroTalentCtaLabel: 'Explore Creative Talent & Stories',
    heroSecondaryCtaLabel: 'DISCOVER OUR WORK',
    factsStrip: [
      {
        label: 'Children Reached',
        value: '350+',
        subtitle: 'Children reached through GRSEI activities and support.',
      },
      {
        label: 'Direct Support',
        value: '150+',
        subtitle: 'Children receiving direct, consistent support.',
      },
      {
        label: 'Community & Event Reach',
        value: '1,000+',
        subtitle: 'Children and young people reached every three months through community events.',
      },
    ],
    programmesEyebrow: 'What We Do',
    programmesHeading: 'Six Pillars Creating Lasting Opportunity',
    featuredVideoEyebrow: 'Inside Our Work',
    featuredVideoTitle: 'Building Opportunities. Inspiring Potential. Creating Change.',
    featuredVideoDescription:
      'In displacement and economic hardship, talent and resilience are never missing—opportunity is. Through structured training, mentorship, creative expression, and family livelihoods, GRSEI stands beside children and communities in Giharo so every young person can thrive with dignity.',
    featuredVideoUrl: ORGANIZATION_INFO.officialYoutubeUrl,
    featuredAnnouncement:
      'Supporting refugee and vulnerable children, youth, and families in Giharo, Burundi through transparent grassroots programmes.',
    newsEyebrow: 'Our Stories',
    newsHeading: 'Voices of Resilience, Talent & Community Solidarity',
    partnersEyebrow: 'Our Partners & Supporters',
    partnersHeading: 'Collaboration Grounded in Accountability',
    partnersDescription:
      'GRSEI works with donors, humanitarian organizations, and refugee-cooperation initiatives to advance dignity and opportunity. Organizational relationships and permissions are described within their specific scope; recognition does not imply endorsement of all GRSEI activities.',
    talentEyebrow: 'Talent Unbound · Creative Youth & Sports Culture',
    talentHeading: 'Where Young Creativity Gains Recognition',
    talentDescription:
      'As part of our Talent Development & Creative Arts pillar, Talent Unbound celebrates youth resilience and cultural creativity—spotlighting inspiring digital and stage journeys alongside sports and leadership.',
    donateEyebrow: 'Featured Campaign · Support Our Mission',
    donateHeading: 'Your Support Can Open Doors to a Brighter Future.',
    donateDescription:
      'Contributions through our official GlobalGiving project equip youth football teams, sustain safe community learning circles, support creative arts gatherings, and strengthen women-led resilience in Giharo.',
    donateCardTitle: 'Hope Through Sports Empower Refugee Children',
    donateCardDescription:
      'Online contributions are securely processed through our official GlobalGiving campaign (Project ID: 80457). Every gift strengthens safe youth programmes on the ground.',
  },
  homeUpdates: [],
  about: {
    headerEyebrow: 'About GRSEI',
    headerHeadline: 'Who We Are: Rooted in Giharo, Driven by Dignity.',
    headerSubtitle:
      'GRSEI – Giharo Refugee Sports & Entertainment Initiative is a grassroots nonprofit organization dedicated to uplifting refugee and vulnerable children, young people, women, and families in Burundi.',
    storyEyebrow: 'Who We Are & Our Approach',
    storyHeadline: 'Creating Safe Pathways Where Youth and Communities Grow Together',
    storyParagraph1:
      'Displacement interrupts schooling, stability, and the simple childhood joy of belonging. Founded in Giharo, Burundi, GRSEI began with a steadfast belief: when young people are welcomed onto a safe pitch, into a mentoring circle, or inside a creative workshop, isolation turns into confidence and lasting peace.',
    storyParagraph2:
      "Rather than treating refugee youth as passive recipients, our community-led approach brings displaced and host-community young people, women, and families side by side. Through structured athletics, creative arts, practical technology literacy, leadership mentoring, and women's skills training, we help neighbors build shared trust and practical futures.",
    storyImageUrl: GENERATED_IMAGES.educationLeadership,
    storyImageCaption:
      'Founder Kwizera Sebastien mentoring young participants during a GRSEI Academy session in Giharo.',
    missionTitle: 'Our Mission',
    missionText: ORGANIZATION_INFO.mission,
    visionTitle: 'Our Vision',
    visionText:
      'A peaceful, inclusive society in Burundi and the wider region where refugee and vulnerable children, youth, and women thrive with dignity, recognized talent, practical skills, and equal opportunity.',
    founderQuote:
      '"Every child deserves a space to feel safe, seen, and encouraged. Whether on the football field, in a classroom, or sharing a cultural performance, GRSEI exists to turn hope into everyday opportunity for young people and families in Giharo."',
    founderPhotoUrl: GENERATED_IMAGES.sportTraining,
  },
  siteSettings: {
    logoUrl: ORGANIZATION_INFO.logoUrl,
    generalEmail: ORGANIZATION_INFO.generalEmail,
    founderEmail: ORGANIZATION_INFO.founderEmail,
    whatsappDisplay: ORGANIZATION_INFO.whatsappDisplay,
    whatsappUrl: ORGANIZATION_INFO.whatsappUrl,
    location: ORGANIZATION_INFO.location,
    registrationNumber: '',
    footerMission: ORGANIZATION_INFO.mission,
    footerNewsletterTitle: 'Stay Connected With Giharo',
    footerNewsletterDescription:
      'Receive seasonal community updates, youth programme milestones, and impact dispatches directly from GRSEI.',
  },
  programmes: [
    {
      id: 'sport-for-development',
      slug: 'sport-for-development',
      title: 'Sport for Development',
      shortSummary:
        'Safe football, athletics, and guided teamwork supporting physical health, trauma healing, and youth unity.',
      description:
        'Sport is a powerful bridge for young people navigating displacement. Our weekly training sessions, friendly unity matches, and mentorship debriefs nurture discipline, physical health, emotional confidence, and mutual respect between refugee and host-community youth.',
      image: GENERATED_IMAGES.sportTraining,
      imageCaption: 'Youth athletes participating in structured football drills and coaching.',
      audience: 'Refugee and host-community children and youth in Giharo.',
      outcomes: [
        'Regular, safe recreational spaces that counter isolation and idle risk.',
        'Improved physical health, teamwork, discipline, and peer friendships.',
        'Peaceful social cohesion built naturally between displaced and local youth.',
      ],
      objectives: [
        'Provide inclusive football and athletics training in safe community spaces.',
        'Use structured play and mentorship to promote emotional resilience and fair play.',
        'Bring displaced and host-community young people together on shared teams.',
      ],
      activities: [
        'Weekly community football and athletics coaching',
        'Inter-community youth unity tournaments and peace matches',
        'Sports kit distribution and life-skills coaching circles',
      ],
    },
    {
      id: 'talent-development-creative-arts',
      slug: 'talent-development-creative-arts',
      title: 'Talent Development & Creative Arts',
      shortSummary:
        'Music, cultural dance, drama, visual expression, and Talent Unbound showcases amplifying young voices.',
      description:
        'Creativity restores agency and voice. Alongside sports, our Talent Development & Creative Arts programme—featured through our Talent Unbound cultural and creator initiatives—encourages young musicians, dancers, storytellers, and visual artists to express their identity, heal, and reach wider audiences.',
      image: GENERATED_IMAGES.creativeArts,
      imageCaption: 'Young artists, drummers, and musicians collaborating in creative arts workshops.',
      secondaryImage: GENERATED_IMAGES.culturalDance,
      secondaryImageCaption: 'Youth cultural dance performance at a community celebration.',
      audience: 'Creative youth, musicians, performers, storytellers, and aspiring digital artists.',
      outcomes: [
        'Increased confidence and positive self-expression through arts and culture.',
        'Community recognition for young talent through live showcases and storytelling.',
        'Healthy creative pathways that inspire peers across communities.',
      ],
      objectives: [
        'Discover and nurture artistic, musical, and cultural talent among youth.',
        'Offer expressive workshops that support emotional wellbeing and belonging.',
        'Host joyful community showcases celebrating cultural heritage and youth talent.',
      ],
      activities: [
        'Drumming, acoustic music, dance, and drama practice circles',
        'Visual art, creative writing, and digital storytelling mentorship',
        'Talent Unbound community competitions and cultural festivals',
      ],
    },
    {
      id: 'digital-skills-technology',
      slug: 'digital-skills-technology',
      title: 'Digital Skills & Technology',
      shortSummary:
        'Foundational computer literacy, typing, digital communication, and online safety preparing youth for tomorrow.',
      description:
        'In today’s world, digital literacy opens doors to education and modern livelihoods. GRSEI equips adolescents and young leaders with practical keyboard fluency, office productivity, safe internet research, and guided peer technology workshops.',
      image: GENERATED_IMAGES.digitalSkills,
      imageCaption: 'Guided digital skills and computer literacy session with youth learners.',
      audience: 'Adolescents, secondary-age learners, and aspiring community organizers.',
      outcomes: [
        'Practical computer familiarity and foundational office skills.',
        'Responsible digital citizenship and online safety awareness.',
        'Greater readiness for remote education and future employment.',
      ],
      objectives: [
        'Narrow the digital opportunity gap for refugee and underserved youth.',
        'Teach essential computer handling, typing, and document creation.',
        'Connect motivated learners with ongoing educational and tech orientation.',
      ],
      activities: [
        'Hands-on computer literacy and typing workshops',
        'Digital communication and study-tool orientation',
        'Collaborative peer learning circles',
      ],
    },
    {
      id: 'education-leadership',
      slug: 'education-leadership',
      title: 'Education & Leadership',
      shortSummary:
        'Study support, school supply drives, peer mentorship, and ethical youth leadership development.',
      description:
        'Displacement makes staying in school an everyday hurdle. GRSEI pairs academic encouragement and notebook distributions with structured leadership mentoring—preparing young people to support classmates, communicate responsibly, and organize positive action in their neighborhoods.',
      image: GENERATED_IMAGES.educationLeadership,
      imageCaption: 'GRSEI Academy mentoring and educational goal-setting session.',
      secondaryImage: GENERATED_IMAGES.childrenNotebooks,
      secondaryImageCaption: 'Children holding newly distributed notebooks alongside community elders.',
      audience: 'School-age children, out-of-school youth seeking support, and youth peer mentors.',
      outcomes: [
        'Renewed school motivation supported by essential learning materials.',
        'Stronger communication, accountability, and civic problem-solving habits.',
        'Active youth leaders coordinating neighborhood service and peer study groups.',
      ],
      objectives: [
        'Encourage school enrollment, literacy retention, and homework support.',
        'Cultivate compassionate, accountable young community leaders.',
        'Strengthen public speaking, planning, and teamwork capacities.',
      ],
      activities: [
        'GRSEI Academy mentorship discussions and goal-setting',
        'School notebook and learning material distributions',
        'Peer study circles and youth volunteer coordination',
      ],
    },
    {
      id: 'womens-skills-livelihoods',
      slug: 'womens-skills-livelihoods',
      title: "Women's Skills & Livelihoods",
      shortSummary:
        'Practical tailoring, trade crafts, financial basics, and cooperative solidarity strengthening families.',
      description:
        'Resilient mothers and young women uplift entire households. Through shared vocational workshops, tailoring skills, micro-enterprise planning, and supportive solidarity circles, GRSEI helps women build sustainable pathways toward household stability and independence.',
      image: GENERATED_IMAGES.womensSkills,
      imageCaption: 'Women practicing tailoring and practical craft skills together.',
      secondaryImage: GENERATED_IMAGES.womensLivelihoods,
      secondaryImageCaption: 'Community woman engaging in local market trade and family livelihoods.',
      audience: 'Refugee and host-community mothers, young women, and women-headed households.',
      outcomes: [
        'Practical income-generating skills in tailoring and local enterprise.',
        'Stronger peer support networks reducing isolation and economic vulnerability.',
        'Improved household stability that directly helps keep children in school.',
      ],
      objectives: [
        'Build practical trade, tailoring, and small-business capacities.',
        'Encourage women-led cooperative savings and mutual mentoring groups.',
        'Elevate women’s leadership and economic dignity across community life.',
      ],
      activities: [
        'Tailoring and hands-on vocational skill-sharing sessions',
        'Basic budgeting and cooperative enterprise guidance',
        'Women solidarity gatherings and family wellbeing dialogues',
      ],
    },
    {
      id: 'peacebuilding-community-action',
      slug: 'peacebuilding-community-action',
      title: 'Peacebuilding & Community Action',
      shortSummary:
        'Intergenerational dialogue, mediation training, and shared civic service uniting refugee and host families.',
      description:
        'Peace is practiced daily when neighbors listen and serve side by side. Our peacebuilding pillar convenes youth, women, and respected elders for respectful dialogue, peaceful conflict resolution, and joint community initiatives that honor shared humanity.',
      image: GENERATED_IMAGES.peacebuilding,
      imageCaption: 'Intergenerational community peacebuilding dialogue gathering.',
      secondaryImage: GENERATED_IMAGES.communityGathering,
      secondaryImageCaption: 'Children and GRSEI community volunteers sharing a joyful hall gathering.',
      audience: 'Youth, women, elders, community leaders, and displaced and host families.',
      outcomes: [
        'Reduced tension and stronger daily trust across neighborhoods.',
        'Practical conflict-resolution and empathy skills among young participants.',
        'Shared civic pride through community-wide solidarity gatherings and service.',
      ],
      objectives: [
        'Cultivate mutual respect and lasting coexistence between communities.',
        'Equip youth with non-violent communication and mediation tools.',
        'Lead joint civic service days and inclusive community celebrations.',
      ],
      activities: [
        'Facilitated intergenerational dialogues and listening circles',
        'Conflict-resolution and empathy workshops for youth',
        'Community clean-ups, solidarity meals, and seasonal outreach events',
      ],
    },
  ],
  stories: [
    {
      id: 'story-hope-through-sports',
      title: 'How Football & Safe Gatherings Create Daily Belonging in Giharo',
      category: 'Sports & Community',
      date: '2025',
      image: GENERATED_IMAGES.heroPitchUnity,
      author: 'GRSEI Field Team',
      summary:
        'Organized training sessions and shared jerseys are turning local fields into trusted meeting grounds where refugee and host youth build friendship and resilience.',
      content:
        'When children arrive on the pitch wearing matching team colors, barriers quietly fade. Through weekly structured football and athletics training—supported internationally via GlobalGiving Project #80457—GRSEI reaches hundreds of children each season with healthy recreation, coaching mentorship, and life-skills reflections.\n\nEach session begins and ends in a circle where young participants share encouragement, learn teamwork, and support one another beyond sport.',
      published: true,
    },
    {
      id: 'story-education-notebooks',
      title: 'Equipping Children With School Supplies & Academy Mentorship',
      category: 'Education & Care',
      date: '2025',
      image: GENERATED_IMAGES.childrenNotebooks,
      author: 'Kwizera Sebastien',
      summary:
        'Alongside community elders and volunteers, GRSEI distributes notebooks, shares academy meals, and encourages students to stay confident in school.',
      content:
        'Staying in school requires both practical supplies and steady encouragement. At GRSEI Academy sessions and community hall gatherings in Giharo, children receive school notebooks, share nutritious meals together, and sit with mentors to talk about attendance, personal goals, and mutual respect.\n\nWith direct ongoing care reaching 150+ children and broader seasonal events welcoming over 1,000 youth and children every three months, education remains central to every goal we set.',
      published: true,
    },
    {
      id: 'story-talent-unbound-creators',
      title: 'Talent Has No Borders: Celebrating Creative Voices Through Talent Unbound',
      category: 'Talent & Culture',
      date: '2025',
      image: GENERATED_IMAGES.culturalDance,
      author: 'GRSEI Editorial',
      summary:
        'Creative expression gives displaced youth visibility and hope—from local cultural dance performances to pioneering Talent Unbound creators Milcash and Black Comedy.',
      content:
        'Under our Talent Development & Creative Arts pillar, Talent Unbound was created to recognize that creativity knows no nationality or borders. Early pioneering creators Milcash (who reached approximately 300,000 followers within three months) and Black Comedy (who added around 50,000 new followers after joining to surpass 150,000 followers) demonstrated how quickly young voices flourish when given a supportive stage.\n\nToday, GRSEI continues nurturing live music, drumming, dance, and youth showcases that affirm community pride.',
      published: true,
    },
    {
      id: 'story-womens-solidarity',
      title: 'Women’s Tailoring & Cooperative Circles Strengthening Households',
      category: "Women's Livelihoods",
      date: '2025',
      image: GENERATED_IMAGES.womensSkills,
      author: 'GRSEI Women Initiative',
      summary:
        'Refugee and host-community women gather to share practical sewing skills, encouragement, and cooperative strategies for family stability.',
      content:
        'Behind every thriving young athlete or student stands a resilient family. Our Women’s Skills & Livelihoods workshops bring women together for practical tailoring sessions, craft sharing, and peer support—strengthening both household dignity and lasting neighborhood solidarity.',
      published: true,
    },
  ],
  team: [
    {
      id: 'team-kwizera-sebastien',
      name: 'Kwizera Sebastien',
      role: 'Founder & Executive Director',
      bio: 'Community organizer, coach, and youth advocate leading GRSEI in Giharo, Burundi—connecting refugee and host-community children, youth, and women with sports, education, creative expression, and peacebuilding.',
      email: 'info@grseirefugeesports.org',
      photoUrl: GENERATED_IMAGES.sportTraining,
    },
  ],
  partners: [
    {
      id: 'ref-globalgiving',
      name: 'GlobalGiving · Project #80457',
      sector: 'Official Online Fundraising Channel',
      relationshipStatus: 'confirmed',
      website: 'https://www.globalgiving.org/projects/hope-through-sports-empower-refugee-children/',
      relationshipNote:
        'Official international fundraising channel hosting the project "Hope Through Sports Empower Refugee Children" (Project ID: 80457), providing secure online contribution processing for GRSEI activities.',
    },
    {
      id: 'ref-aeoep',
      name: 'A.E.O.E.P',
      sector: 'Prior Umbrella Organization (Separate Legal Entity)',
      relationshipStatus: 'umbrella-history',
      relationshipNote:
        'A.E.O.E.P is an independent partner organization that previously served as an umbrella sponsor and administers the GlobalGiving project page supporting "Hope Through Sports Empower Refugee Children". GRSEI operates autonomously in Giharo, Burundi.',
    },
    {
      id: 'ref-global-compact-on-refugees',
      name: 'Global Compact on Refugees (GCR)',
      sector: 'Global Refugee Cooperation Framework',
      relationshipStatus: 'confirmed',
      website: 'https://globalcompactrefugees.org/',
      relationshipNote:
        'GRSEI aligns relevant refugee-focused activities with the Global Compact on Refugees (GCR), a global framework for more predictable and equitable responsibility-sharing. This listing recognizes the initiative framework and does not imply that GCR is a separate contracting organization or endorses all GRSEI activities.',
    },
    {
      id: 'ref-unhcr',
      name: 'UNHCR · The UN Refugee Agency',
      sector: 'Refugee Protection & Humanitarian Cooperation',
      relationshipStatus: 'confirmed',
      website: 'https://www.unhcr.org/',
      relationshipNote:
        "UNHCR has granted GRSEI a non-exclusive, revocable licence to use the UNHCR name and emblem solely to promote the Global Compact on Refugees, the Global Refugee Forum, and affiliated initiatives, subject to the licence terms and UNHCR's prior written approval of each Licensed Media sample. UNHCR's authorization does not constitute endorsement of GRSEI's other activities, products, services, or public statements.",
    },
    {
      id: 'ref-sscn',
      name: 'Sport & Social Cohesion Alliances',
      sector: 'Collaboration & Coalition Networks',
      relationshipStatus: 'prospective',
      relationshipNote:
        'Ongoing sector dialogue and prospective collaboration space with international NGOs, sports coalitions, educational institutions, and humanitarian foundations working for refugee inclusion.',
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
        'All online donations are securely processed through GlobalGiving (Project ID: 80457).',
    },
  ],
  reports: [
    {
      id: 'rep-org-profile',
      title: 'GRSEI Programme & Impact Summary Overview',
      period: '2025–2026 Cycle',
      summary:
        'Donor-ready overview covering GRSEI’s mission, six community pillars in Giharo, verified beneficiary reach (350+ children reached, 150+ direct ongoing support, 1,000+ every three months through community events), and safeguarding principles.',
      status: 'Published Summary',
    },
    {
      id: 'rep-impact-framework',
      title: 'Community Monitoring & Annual Activity Reporting',
      period: 'Ongoing Accountability',
      summary:
        'GRSEI publishes verified beneficiary attendance and outcome summaries only after field validation. Full annual impact briefs are available on request for institutional partners and donors.',
      status: 'Available Upon Partner Request',
    },
  ],
  googleAds: {
    googleAdsId: (import.meta.env.VITE_GOOGLE_ADS_ID || 'AW-18595148019').trim(),
    gaMeasurementId: (import.meta.env.VITE_GA_MEASUREMENT_ID || 'G-B6Y7K8B8E6').trim(),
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
      'Every young person deserves an opportunity to discover their creativity, develop their abilities, and share their voice with dignity.',
    journeyHeading: 'CREATIVE JOURNEYS – TALENT UNBOUND',
    journeySubtitle:
      'Spotlighting creative young people within GRSEI’s Talent Development & Creative Arts pillar.',
    aboutHeading: 'HOW THE CREATIVE SHOWCASE BEGAN',
    aboutStoryParagraphs: [
      'Talent Unbound began within GRSEI’s Talent Development & Creative Arts programme to offer young performers, comedians, musicians, and storytellers an encouraging stage beyond geographic barriers.',
      'Among its pioneering creative voices were Milcash (reaching approximately 300,000 followers within three months) and Black Comedy (adding approximately 50,000 followers after joining to exceed 150,000 followers).',
      'Today, creative workshops and live community showcases continue helping youth build confidence, teamwork, and joyful cultural expression.',
    ],
    creatorStories: [
      {
        id: 'pioneer-milcash',
        storyLabel: 'Creator Story 01',
        name: 'Milcash',
        programme: 'Talent Development & Creative Arts · GRSEI',
        isPioneer: true,
        featured: true,
        achievementSummary:
          'One of GRSEI’s pioneering creative voices, reaching approximately 300,000 followers within around three months—showing what young creativity achieves with encouragement and visibility.',
        reportedMilestoneLabel: 'Audience Milestone',
        reportedMilestoneValue: '~300,000',
        secondaryMilestoneLabel: 'Timeframe',
        secondaryMilestoneValue: '~3 Months',
        highlights: [
          'Approximately 300,000 followers reached.',
          'Achieved within roughly three months.',
          'Pioneering youth creative story in GRSEI.',
        ],
        historicalMilestoneRecord:
          'Reported milestone of approximately 300,000 followers reached within approximately three months as a pioneering creator.',
        currentFollowersNote: '',
        photoUrl: '',
        photoCaption: '',
        verifiedSocialLinks: [],
      },
      {
        id: 'pioneer-black-comedy',
        storyLabel: 'Creator Story 02',
        name: 'Black Comedy',
        programme: 'Talent Development & Creative Arts · GRSEI',
        isPioneer: true,
        featured: true,
        achievementSummary:
          'Joined GRSEI’s creative initiative with over 100,000 existing followers and grew by approximately 50,000 additional followers to pass 150,000.',
        reportedMilestoneLabel: 'Audience Milestone',
        reportedMilestoneValue: '150,000+',
        secondaryMilestoneLabel: 'Growth Highlight',
        secondaryMilestoneValue: '+50,000',
        highlights: [
          'Started with 100,000+ followers.',
          'Gained ~50,000 additional followers after joining.',
          'Surpassed 150,000 followers.',
        ],
        historicalMilestoneRecord:
          'Joined with 100,000+ TikTok followers and gained approximately 50,000 additional followers, surpassing 150,000 followers.',
        currentFollowersNote: '',
        photoUrl: '',
        photoCaption: '',
        verifiedSocialLinks: [],
      },
    ],
  },
};
