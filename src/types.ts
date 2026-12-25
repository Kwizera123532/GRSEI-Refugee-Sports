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
  audience?: string;
  outcomes?: string[];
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
  photoUrl?: string;
}

export interface PartnerReference {
  id: string;
  name: string;
  sector: string;
  relationshipNote: string;
  relationshipStatus?: 'confirmed' | 'umbrella-history' | 'prospective';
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

export interface HomepageFactItem {
  label: string;
  value: string;
  subtitle: string;
}

export interface HomepageConfig {
  heroHeadline: string;
  heroSubheadline: string;
  heroBadge?: string;
  heroImageUrl?: string;
  heroVideoUrl?: string;
  heroPrimaryCtaLabel?: string;
  heroTalentCtaLabel?: string;
  heroSecondaryCtaLabel?: string;
  factsStrip?: HomepageFactItem[];
  programmesEyebrow?: string;
  programmesHeading?: string;
  featuredVideoEyebrow?: string;
  featuredVideoTitle: string;
  featuredVideoDescription: string;
  featuredVideoUrl: string;
  featuredAnnouncement: string;
  newsEyebrow?: string;
  newsHeading?: string;
  partnersEyebrow?: string;
  partnersHeading?: string;
  partnersDescription?: string;
  talentEyebrow?: string;
  talentHeading?: string;
  talentDescription?: string;
  donateEyebrow?: string;
  donateHeading?: string;
  donateDescription?: string;
  donateCardTitle?: string;
  donateCardDescription?: string;
}

export interface AboutConfig {
  headerEyebrow: string;
  headerHeadline: string;
  headerSubtitle: string;
  storyEyebrow: string;
  storyHeadline: string;
  storyParagraph1: string;
  storyParagraph2: string;
  storyImageUrl: string;
  storyImageCaption: string;
  missionTitle: string;
  missionText: string;
  visionTitle: string;
  visionText: string;
  founderQuote: string;
  founderPhotoUrl?: string;
}

export interface SiteSettingsConfig {
  logoUrl: string;
  generalEmail: string;
  founderEmail: string;
  whatsappDisplay: string;
  whatsappUrl: string;
  location: string;
  registrationNumber: string;
  footerMission: string;
  footerNewsletterTitle: string;
  footerNewsletterDescription: string;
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
  pageViewLabel?: string;
  donationLabel?: string;
  contactLabel?: string;
  partnerLabel?: string;
  newsletterLabel?: string;
  talentLabel?: string;
}

export interface TalentSocialLink {
  platform: string;
  url: string;
}

export interface TalentCreatorStory {
  id: string;
  storyLabel: string;
  name: string;
  programme: string;
  isPioneer: boolean;
  featured: boolean;
  achievementSummary: string;
  reportedMilestoneLabel: string;
  reportedMilestoneValue: string;
  secondaryMilestoneLabel?: string;
  secondaryMilestoneValue?: string;
  highlights: string[];
  historicalMilestoneRecord: string;
  currentFollowersNote?: string;
  photoUrl?: string;
  photoCaption?: string;
  verifiedSocialLinks?: TalentSocialLink[];
}

export interface TalentAppControlConfig {
  appVersion?: string;
  minVersion?: string;
  announcement?: string;
  maintenanceMode?: boolean;
  regionLabel?: string;
  paymentMethods?: {
    mobileMoney?: boolean;
    bankTransfer?: boolean;
    paypal?: boolean;
    card?: boolean;
  };
  paymentNote?: string;
}

export interface TalentUnboundConfig {
  slogan: string;
  sloganSupportingText: string;
  journeyHeading: string;
  journeySubtitle: string;
  aboutHeading: string;
  aboutStoryParagraphs: string[];
  creatorStories: TalentCreatorStory[];
  appControl?: TalentAppControlConfig;
}

export interface HomeUpdateItem {
  id: string;
  title: string;
  category: string;
  message: string;
  personOrTag?: string;
  imageUrl?: string;
  linkUrl?: string;
  linkLabel?: string;
  pinned?: boolean;
  published: boolean;
  createdAt: string;
}

export interface CmsState {
  homepage: HomepageConfig;
  homeUpdates?: HomeUpdateItem[];
  programmes: ProgrammeItem[];
  stories: StoryItem[];
  team: TeamMember[];
  partners: PartnerReference[];
  paymentProviders: PaymentProviderConfig[];
  reports: ImpactReportItem[];
  googleAds?: GoogleAdsConfig;
  about?: AboutConfig;
  siteSettings?: SiteSettingsConfig;
  talentUnbound?: TalentUnboundConfig;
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
  emailChannel?: 'smtp' | 'resend' | 'none' | 'error' | 'admin-import' | 'unsubscribed';
  subscriptionStatus?: 'active' | 'unsubscribed';
  unsubscribedAt?: string;
}

export type NewsletterDonationDestination =
  | 'none'
  | 'hope-through-sports'
  | 'safe-home-50-children'
  | 'both';

export type NewsletterProgramDonationChoice =
  | 'none'
  | 'hope-through-sports'
  | 'safe-home-50-children';

export interface NewsletterProgramSection {
  programId: string;
  programTitle: string;
  headline: string;
  featuredStory: string;
  programUpdate: string;
  communityStory: string;
  imageUrl: string;
  videoUrl: string;
  achievements: string;
  upcomingActivities: string;
  ctaLabel: string;
  websiteUrl: string;
  donationChoice: NewsletterProgramDonationChoice;
}

export interface NewsletterCampaign {
  id: string;
  issueLabel: string;
  title: string;
  subject: string;
  topicFocus: string;
  welcomeMessage: string;
  heroImageUrl: string;
  selectedProgramIds: string[];
  programSections: NewsletterProgramSection[];
  mainCtaLabel: string;
  mainCtaUrl: string;
  donationDestination: NewsletterDonationDestination;
  status: 'draft' | 'sent';
  createdAt: string;
  updatedAt: string;
  sentAt?: string;
  sentCount?: number;
  failedBatches?: number;
  sendMethod?: string;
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
  phone?: string;
  stageName?: string;
  category: string;
  bio?: string;
  avatarUrl?: string;
  coverUrl?: string;
  authProvider: 'google' | 'facebook' | 'email';
  socialLink1?: string;
  socialLink2?: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
  reviewedAt?: string;
  referralCode: string;
  referredByCode?: string;
  referralCount: number;
  level: TalentLevel;
  followersCount?: number;
  followingCount?: number;
  postsCount?: number;
  emailVerified?: boolean;
}

export interface TalentPublicProfile {
  id: string;
  fullName: string;
  stageName?: string;
  category: string;
  bio?: string;
  avatarUrl?: string;
  coverUrl?: string;
  level: TalentLevel;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  isFollowing?: boolean;
  joinedAt?: string;
}

export interface TalentPost {
  id: string;
  creatorId: string;
  creatorName: string;
  creatorAvatarUrl?: string;
  creatorCategory: string;
  creatorLevel: TalentLevel;
  title: string;
  caption: string;
  mediaType: 'photo' | 'video' | 'youtube';
  mediaUrl: string;
  youtubeUrl?: string;
  durationSeconds?: number;
  published: boolean;
  createdAt: string;
  viewsCount?: number;
  likesCount?: number;
  commentsCount?: number;
  likedByMe?: boolean;
  savedByMe?: boolean;
}

export interface TalentComment {
  id: string;
  postId: string;
  creatorId: string;
  creatorName: string;
  creatorAvatarUrl?: string;
  text: string;
  createdAt: string;
}

export interface TalentPeerMessage {
  id: string;
  threadKey: string;
  senderId: string;
  senderName: string;
  recipientId: string;
  recipientName: string;
  message: string;
  flagged?: boolean;
  createdAt: string;
}

export interface TalentPeerThread {
  threadKey: string;
  otherId: string;
  otherName: string;
  otherAvatarUrl?: string;
  lastMessage: string;
  lastSenderId: string;
  lastAt: string;
  messages: TalentPeerMessage[];
}

export interface AdminPeerThread {
  threadKey: string;
  userAId: string;
  userAName: string;
  userBId: string;
  userBName: string;
  lastMessage: string;
  lastAt: string;
  flaggedCount: number;
  messages: TalentPeerMessage[];
}

export interface TalentChatMessage {
  id: string;
  creatorId: string;
  creatorName: string;
  creatorEmail: string;
  senderRole: 'creator' | 'admin';
  senderName: string;
  message: string;
  readByAdmin: boolean;
  readByCreator: boolean;
  createdAt: string;
}

export interface TalentChatThread {
  creatorId: string;
  creatorName: string;
  creatorEmail: string;
  lastMessage: string;
  lastSenderRole: 'creator' | 'admin';
  lastAt: string;
  unreadCount: number;
  messages: TalentChatMessage[];
}

export interface TalentSound {
  id: string;
  title: string;
  artistName: string;
  creatorId: string;
  genre: string;
  audioUrl?: string;
  durationSeconds: number;
  workWithArtists: boolean;
  usesCount: number;
  createdAt: string;
}

export interface TalentLiveRoom {
  id: string;
  hostId: string;
  hostName: string;
  hostAvatarUrl?: string;
  hostVerified?: boolean;
  title: string;
  category: string;
  goalLabel?: string;
  status: 'live' | 'ended';
  viewersCount: number;
  giftsReceivedCoins: number;
  startedAt: string;
  endedAt?: string;
}

export interface TalentLiveEvent {
  id: string;
  roomId: string;
  type: 'chat' | 'gift';
  senderId: string;
  senderName: string;
  message: string;
  giftId?: string;
  giftName?: string;
  giftCoins?: number;
  createdAt: string;
}

export interface TalentStudioStatus {
  followersCount: number;
  totalViews: number;
  totalLikes: number;
  postsCount: number;
  thresholds: {
    followers: number;
    views: number;
    likes: number;
  };
  eligibleForMonetization: boolean;
  verifiedBadge: boolean;
  verificationStatus: 'none' | 'pending' | 'approved' | 'rejected';
  monetizationStatus: 'none' | 'pending' | 'approved' | 'rejected';
  coinBalance: number;
  earnedDiamonds: number;
  verifiedCreatorIds: string[];
  monetizedCreatorIds: string[];
  recentRequests: Array<{
    id: string;
    kind: 'verification' | 'monetization' | 'coins';
    status: 'pending' | 'approved' | 'rejected';
    detail: string;
    createdAt: string;
  }>;
}

export interface AdminEcosystemData {
  verificationRequests: Array<{
    id: string;
    creatorId: string;
    creatorName: string;
    creatorEmail: string;
    reason: string;
    socialProofUrl?: string;
    status: 'pending' | 'approved' | 'rejected';
    createdAt: string;
  }>;
  monetizationRequests: Array<{
    id: string;
    creatorId: string;
    creatorName: string;
    creatorEmail: string;
    payoutMethod: string;
    payoutDetails: string;
    followersCount: number;
    totalViews: number;
    totalLikes: number;
    status: 'pending' | 'approved' | 'rejected';
    createdAt: string;
  }>;
  coinRequests: Array<{
    id: string;
    creatorId: string;
    creatorName: string;
    creatorEmail: string;
    packageId: string;
    coins: number;
    priceUsd: number;
    reference: string;
    status: 'pending' | 'approved' | 'rejected';
    createdAt: string;
  }>;
  soundsCount: number;
  liveRoomsCount: number;
}

export interface TalentSponsoredAd {
  id: string;
  companyName: string;
  title: string;
  caption: string;
  adType:
    | 'Sponsored Video Ads'
    | 'Branded Challenges'
    | 'Brand Promotions'
    | 'Creator Partnerships';
  mediaType: 'image' | 'video';
  mediaUrl: string;
  ctaLabel: string;
  ctaUrl: string;
  targetRegion: string;
  budgetUsd?: number;
  status: 'active' | 'paused' | 'ended';
  impressions: number;
  clicks: number;
  createdAt: string;
}

export interface TalentAdRequest {
  id: string;
  name: string;
  email: string;
  companyName: string;
  adType: string;
  budgetUsd?: string;
  notes: string;
  status: 'new' | 'contacted' | 'approved' | 'rejected';
  createdAt: string;
}



