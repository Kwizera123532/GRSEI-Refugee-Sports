export type MediaType = 'photo' | 'video' | 'youtube' | string;

export interface GrseiMedia {
  id: string;
  title: string;
  description: string | null;
  media_type: MediaType;
  file_path: string | null;
  youtube_url: string | null;
  category: string | null;
  published: boolean;
  created_at: string;
}

export interface ProgrammeItem {
  id: string;
  slug: string;
  title: string;
  shortSummary: string;
  description: string;
  image: string;
  imageCaption: string;
  secondaryImage?: string;
  secondaryImageCaption?: string;
  objectives: string[];
  activities: string[];
}

export interface StoryItem {
  id: string;
  title: string;
  category: string;
  date: string;
  summary: string;
  content: string;
  image?: string;
  author?: string;
  published: boolean;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  bio: string;
  email?: string;
}

export interface PartnerReference {
  id: string;
  name: string;
  sector: string;
  relationshipNote: string;
  website?: string;
  logoUrl?: string;
}

export interface PaymentProviderConfig {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'configurable';
  hostedCheckoutUrl: string;
  instructions?: string;
  isPrimary?: boolean;
}

export interface HomepageConfig {
  heroHeadline: string;
  heroSubheadline: string;
  featuredVideoTitle: string;
  featuredVideoDescription: string;
  featuredVideoUrl: string;
  featuredAnnouncement: string;
}

export interface ImpactReportItem {
  id: string;
  title: string;
  period: string;
  summary: string;
  status: string;
  downloadUrl?: string;
}

export interface GoogleAdsConfig {
  googleAdsId: string;
  gaMeasurementId?: string;
  donationLabel?: string;
  contactLabel?: string;
  partnerLabel?: string;
  newsletterLabel?: string;
  talentLabel?: string;
}

export interface CmsState {
  homepage: HomepageConfig;
  programmes: ProgrammeItem[];
  stories: StoryItem[];
  team: TeamMember[];
  partners: PartnerReference[];
  paymentProviders: PaymentProviderConfig[];
  reports: ImpactReportItem[];
  googleAds?: GoogleAdsConfig;
}

export interface FormSubmission {
  id: string;
  type: 'contact' | 'partnership' | 'newsletter';
  name: string;
  email: string;
  organization?: string;
  organizationType?: string;
  subject: string;
  message: string;
  createdAt: string;
  reviewed: boolean;
  emailDelivered?: boolean;
  emailChannel?: 'smtp' | 'resend' | 'none' | 'error';
}

export type TalentLevel =
  | 'Starter'
  | 'Level 1: Bronze'
  | 'Level 2: Silver'
  | 'Level 3: Gold';

export interface TalentCreator {
  id: string;
  email: string;
  fullName: string;
  stageName?: string;
  category: string;
  bio?: string;
  authProvider: 'google' | 'facebook' | 'email';
  socialLink1: string;
  socialLink2: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
  reviewedAt?: string;
  referralCode: string;
  referredByCode?: string;
  referralCount: number;
  level: TalentLevel;
}

export interface TalentPost {
  id: string;
  creatorId: string;
  creatorName: string;
  creatorCategory: string;
  creatorLevel: TalentLevel;
  title: string;
  caption: string;
  mediaType: 'photo' | 'video' | 'youtube';
  mediaUrl: string;
  youtubeUrl?: string;
  published: boolean;
  createdAt: string;
}

