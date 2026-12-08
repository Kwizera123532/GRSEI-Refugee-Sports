import type {
  NewsletterCampaign,
  NewsletterDonationDestination,
  NewsletterProgramDonationChoice,
  NewsletterProgramSection,
} from '../types';

export interface GrseiNewsletterProgramDef {
  id: string;
  title: string;
  shortTitle: string;
  topicDescription: string;
  defaultWebsiteUrl: string;
  defaultDonationChoice: NewsletterProgramDonationChoice;
  accentHex: string;
}

export const GRSEI_WEBSITE_BASE = 'https://www.grseirefugeesports.org';
export const GRSEI_CONTACT_EMAIL = 'contact@grseirefugeesports.org';
export const GRSEI_LOGO_ABSOLUTE_URL =
  'https://www.grseirefugeesports.org/assets/aistudio/GRSEI-Refugee_-png_86f9841d.png';

export const GRSEI_SOCIAL_LINKS = {
  facebook: 'https://www.facebook.com/profile.php?id=61587271952192',
  linkedin: 'https://www.linkedin.com/in/sebastian-kwizera-723747435/',
  instagram: 'https://www.instagram.com/grsei_refugee_sports/',
};

export const APPROVED_DONATION_PROJECTS: Record<
  Exclude<NewsletterProgramDonationChoice, 'none'>,
  {
    id: Exclude<NewsletterProgramDonationChoice, 'none'>;
    title: string;
    subtitle: string;
    url: string;
    buttonLabel: string;
  }
> = {
  'hope-through-sports': {
    id: 'hope-through-sports',
    title: 'GRSEI – Hope Through Sports Empower Refugee Children',
    subtitle: 'Official GlobalGiving Project · ID 80457',
    url: 'https://www.globalgiving.org/projects/hope-through-sports-empower-refugee-children/',
    buttonLabel: 'DONATE NOW',
  },
  'safe-home-50-children': {
    id: 'safe-home-50-children',
    title: 'A.E.O.E.P. – A Safe Home and Future for 50 Children',
    subtitle: 'Official GlobalGiving Children Support Project',
    url: 'https://www.globalgiving.org/projects/a-safe-home-and-future-for-50-children/',
    buttonLabel: 'DONATE NOW',
  },
};

export const NEWSLETTER_PROGRAM_CATALOG: GrseiNewsletterProgramDef[] = [
  {
    id: 'football-for-hope',
    title: 'Football for Hope – Sports for Development',
    shortTitle: 'Football for Hope',
    topicDescription: 'Sports, teamwork, inclusion and youth development.',
    defaultWebsiteUrl: `${GRSEI_WEBSITE_BASE}/programmes/sport-for-development`,
    defaultDonationChoice: 'hope-through-sports',
    accentHex: '#0072CE',
  },
  {
    id: 'talent-unbound',
    title: 'Talent Unbound – Talent and Creative Arts Development',
    shortTitle: 'Talent Unbound',
    topicDescription: 'Young creators, talent stories, achievements and creative opportunities.',
    defaultWebsiteUrl: `${GRSEI_WEBSITE_BASE}/talent-unbound`,
    defaultDonationChoice: 'none',
    accentHex: '#0D9488',
  },
  {
    id: 'digital-media-academy',
    title: 'Digital Media Academy',
    shortTitle: 'Digital Media Academy',
    topicDescription: 'Practical computer literacy, digital media and technology training.',
    defaultWebsiteUrl: `${GRSEI_WEBSITE_BASE}/programmes/digital-skills-technology`,
    defaultDonationChoice: 'none',
    accentHex: '#0072CE',
  },
  {
    id: 'education-child-development',
    title: 'Education and Child Development',
    shortTitle: 'Education & Child Development',
    topicDescription: 'Learning opportunities, school support and child development.',
    defaultWebsiteUrl: `${GRSEI_WEBSITE_BASE}/programmes/education-leadership`,
    defaultDonationChoice: 'none',
    accentHex: '#0D9488',
  },
  {
    id: 'womens-empowerment',
    title: "Women's Empowerment and Vocational Skills",
    shortTitle: "Women's Empowerment",
    topicDescription: 'Vocational training, tailoring, sewing and entrepreneurship.',
    defaultWebsiteUrl: `${GRSEI_WEBSITE_BASE}/programmes/womens-skills-livelihoods`,
    defaultDonationChoice: 'none',
    accentHex: '#0A3161',
  },
  {
    id: 'humanitarian-assistance',
    title: 'Community Service and Humanitarian Assistance',
    shortTitle: 'Humanitarian Assistance',
    topicDescription: 'Community support and humanitarian activities.',
    defaultWebsiteUrl: `${GRSEI_WEBSITE_BASE}/impact`,
    defaultDonationChoice: 'none',
    accentHex: '#0D9488',
  },
  {
    id: 'environmental-protection',
    title: 'Environmental Protection',
    shortTitle: 'Environmental Protection',
    topicDescription: 'Environmental awareness and community action.',
    defaultWebsiteUrl: `${GRSEI_WEBSITE_BASE}/programmes/peacebuilding-community-action`,
    defaultDonationChoice: 'none',
    accentHex: '#0D9488',
  },
  {
    id: 'peacebuilding',
    title: 'Peacebuilding and Social Cohesion',
    shortTitle: 'Peacebuilding',
    topicDescription: 'Unity, coexistence and social cohesion.',
    defaultWebsiteUrl: `${GRSEI_WEBSITE_BASE}/programmes/peacebuilding-community-action`,
    defaultDonationChoice: 'none',
    accentHex: '#0072CE',
  },
  {
    id: 'youth-leadership',
    title: 'Youth Leadership and Entrepreneurship',
    shortTitle: 'Youth Leadership',
    topicDescription: 'Mentorship, civic leadership and youth entrepreneurship.',
    defaultWebsiteUrl: `${GRSEI_WEBSITE_BASE}/programmes/education-leadership`,
    defaultDonationChoice: 'none',
    accentHex: '#0A3161',
  },
];

export interface NewsletterTopicPreset {
  id: string;
  label: string;
  programId: string;
  topicFocus: string;
  suggestedDonationDestination: NewsletterDonationDestination;
}

export const NEWSLETTER_TOPIC_PRESETS: NewsletterTopicPreset[] = [
  {
    id: 'topic-football',
    label: 'Football for Hope',
    programId: 'football-for-hope',
    topicFocus: 'Sports, teamwork, inclusion and youth development',
    suggestedDonationDestination: 'hope-through-sports',
  },
  {
    id: 'topic-talent',
    label: 'Talent Unbound',
    programId: 'talent-unbound',
    topicFocus: 'Young creators, talent stories, achievements and creative opportunities',
    suggestedDonationDestination: 'none',
  },
  {
    id: 'topic-women',
    label: "Women's Empowerment",
    programId: 'womens-empowerment',
    topicFocus: 'Vocational training, tailoring, sewing and entrepreneurship',
    suggestedDonationDestination: 'none',
  },
  {
    id: 'topic-education',
    label: 'Education',
    programId: 'education-child-development',
    topicFocus: 'Learning opportunities and child development',
    suggestedDonationDestination: 'safe-home-50-children',
  },
  {
    id: 'topic-humanitarian',
    label: 'Humanitarian Assistance',
    programId: 'humanitarian-assistance',
    topicFocus: 'Community support and humanitarian activities',
    suggestedDonationDestination: 'safe-home-50-children',
  },
  {
    id: 'topic-environment',
    label: 'Environmental Protection',
    programId: 'environmental-protection',
    topicFocus: 'Environmental awareness and community action',
    suggestedDonationDestination: 'none',
  },
  {
    id: 'topic-peacebuilding',
    label: 'Peacebuilding',
    programId: 'peacebuilding',
    topicFocus: 'Unity, coexistence and social cohesion',
    suggestedDonationDestination: 'none',
  },
];

export function getProgramDef(programId: string): GrseiNewsletterProgramDef {
  return (
    NEWSLETTER_PROGRAM_CATALOG.find((p) => p.id === programId) ||
    NEWSLETTER_PROGRAM_CATALOG[0]
  );
}

export function createBlankProgramSection(programId: string): NewsletterProgramSection {
  const def = getProgramDef(programId);
  return {
    programId: def.id,
    programTitle: def.title,
    headline: '',
    featuredStory: '',
    programUpdate: '',
    communityStory: '',
    imageUrl: '',
    videoUrl: '',
    achievements: '',
    upcomingActivities: '',
    ctaLabel: 'LEARN MORE',
    websiteUrl: def.defaultWebsiteUrl,
    donationChoice: def.defaultDonationChoice,
  };
}

export function escapeEmailHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function stripEmailHeaderNewlines(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

export function sanitizeEmailUrl(rawUrl: string | undefined | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/')) {
    return `${GRSEI_WEBSITE_BASE}${trimmed}`;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function sanitizeApprovedDonationChoice(
  choice: unknown
): NewsletterProgramDonationChoice {
  if (choice === 'hope-through-sports' || choice === 'safe-home-50-children') {
    return choice;
  }
  return 'none';
}

export function sanitizeDonationDestination(
  dest: unknown
): NewsletterDonationDestination {
  if (
    dest === 'hope-through-sports' ||
    dest === 'safe-home-50-children' ||
    dest === 'both'
  ) {
    return dest;
  }
  return 'none';
}

function formatMultilineHtml(text: string): string {
  return escapeEmailHtml(text.trim()).replace(/\n/g, '<br />');
}

export interface RenderedNewsletterOutput {
  subject: string;
  html: string;
  text: string;
}

export function renderGrseiNewsletterEmail(
  campaign: Partial<NewsletterCampaign>,
  options?: {
    unsubscribeUrl?: string;
    previewMode?: boolean;
  }
): RenderedNewsletterOutput {
  const title = (campaign.title || '').trim() || 'GRSEI Community Newsletter';
  const subject = stripEmailHeaderNewlines(campaign.subject || title);
  const issueLabel =
    (campaign.issueLabel || '').trim() ||
    `GRSEI Newsletter · ${new Date().toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    })}`;
  const topicFocus = (campaign.topicFocus || '').trim();
  const welcomeMessage = (campaign.welcomeMessage || '').trim();
  const heroImage = sanitizeEmailUrl(campaign.heroImageUrl);
  const sections = Array.isArray(campaign.programSections)
    ? campaign.programSections
    : [];

  const unsubscribeUrl =
    sanitizeEmailUrl(options?.unsubscribeUrl) ||
    `${GRSEI_WEBSITE_BASE}/unsubscribe`;

  const mainCtaUrl =
    sanitizeEmailUrl(campaign.mainCtaUrl) || `${GRSEI_WEBSITE_BASE}/programmes`;
  const mainCtaLabel = (campaign.mainCtaLabel || '').trim() || 'Visit GRSEI Website';
  const donationDest = sanitizeDonationDestination(campaign.donationDestination);

  const issueItems = sections
    .map((sec) => {
      const def = getProgramDef(sec.programId);
      const heading = sec.headline.trim() || def.shortTitle;
      return {
        programTitle: def.shortTitle,
        heading,
        accentHex: def.accentHex,
      };
    });

  const inThisIssueHtml =
    issueItems.length > 0
      ? `
        <tr>
          <td style="padding: 0 28px 24px 28px;" class="mobile-pad">
            <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color: #F8FAFC; border: 1px solid #DCE6F2; border-radius: 12px;">
              <tr>
                <td style="padding: 18px 20px;">
                  <p style="margin: 0 0 10px 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #0072CE;">
                    In This Issue
                  </p>
                  <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
                    ${issueItems
                      .map(
                        (item) => `
                          <tr>
                            <td width="16" valign="top" style="padding: 4px 0; font-size: 14px; color: #F59E0B; font-weight: 700;">&#9679;</td>
                            <td style="padding: 4px 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 14px; line-height: 1.45; color: #0F172A;">
                              <strong style="color: #0A3161;">${escapeEmailHtml(item.programTitle)}:</strong>
                              <span style="color: #334155;"> ${escapeEmailHtml(item.heading)}</span>
                            </td>
                          </tr>
                        `
                      )
                      .join('')}
                  </table>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      `
      : '';

  const programCardsHtml = sections
    .map((sec, idx) => {
      const def = getProgramDef(sec.programId);
      const secHeadline = sec.headline.trim() || def.title;
      const secPhoto = sanitizeEmailUrl(sec.imageUrl);
      const secVideo = sanitizeEmailUrl(sec.videoUrl);
      const secWebsite = sanitizeEmailUrl(sec.websiteUrl) || def.defaultWebsiteUrl;
      const secCtaLabel = (sec.ctaLabel || '').trim() || 'LEARN MORE';
      const approvedDonation = sanitizeApprovedDonationChoice(sec.donationChoice);
      const donationProject =
        approvedDonation !== 'none'
          ? APPROVED_DONATION_PROJECTS[approvedDonation]
          : null;

      const hasDivider = idx > 0;

      return `
        ${
          hasDivider
            ? `
              <tr>
                <td style="padding: 4px 28px 24px 28px;" class="mobile-pad">
                  <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
                    <tr>
                      <td style="height: 1px; background-color: #E2E8F0; font-size: 0; line-height: 0;">&nbsp;</td>
                    </tr>
                  </table>
                </td>
              </tr>
            `
            : ''
        }
        <tr>
          <td style="padding: 0 28px 26px 28px;" class="mobile-pad">
            <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 14px; overflow: hidden;">
              <tr>
                <td style="height: 4px; background-color: ${def.accentHex}; font-size: 0; line-height: 0;">&nbsp;</td>
              </tr>
              ${
                secPhoto
                  ? `
                    <tr>
                      <td style="padding: 0;">
                        <img src="${escapeEmailHtml(secPhoto)}" alt="${escapeEmailHtml(secHeadline)}" width="564" style="width: 100%; max-width: 564px; height: auto; display: block; border: 0;" />
                      </td>
                    </tr>
                  `
                  : ''
              }
              <tr>
                <td style="padding: 22px 22px 24px 22px;">
                  <p style="margin: 0 0 6px 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: ${def.accentHex};">
                    ${escapeEmailHtml(def.title)}
                  </p>
                  <h2 style="margin: 0 0 12px 0; font-family: Georgia, 'Times New Roman', serif; font-size: 21px; line-height: 1.3; color: #0A3161; font-weight: 700;">
                    ${escapeEmailHtml(secHeadline)}
                  </h2>

                  ${
                    sec.featuredStory.trim()
                      ? `<p style="margin: 0 0 12px 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 15px; line-height: 1.65; color: #1E293B;">${formatMultilineHtml(sec.featuredStory)}</p>`
                      : ''
                  }

                  ${
                    sec.programUpdate.trim()
                      ? `
                        <p style="margin: 14px 0 4px 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #0072CE;">
                          Programme Update
                        </p>
                        <p style="margin: 0 0 12px 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 14px; line-height: 1.65; color: #334155;">${formatMultilineHtml(sec.programUpdate)}</p>
                      `
                      : ''
                  }

                  ${
                    sec.communityStory.trim()
                      ? `
                        <p style="margin: 14px 0 4px 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #0D9488;">
                          Community Story
                        </p>
                        <p style="margin: 0 0 12px 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 14px; line-height: 1.65; color: #334155;">${formatMultilineHtml(sec.communityStory)}</p>
                      `
                      : ''
                  }

                  ${
                    sec.achievements.trim()
                      ? `
                        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin: 14px 0; background-color: #F0FDFA; border: 1px solid #99F6E4; border-radius: 10px;">
                          <tr>
                            <td style="padding: 14px 16px;">
                              <p style="margin: 0 0 4px 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #0F766E;">
                                Achievements &amp; Milestones
                              </p>
                              <p style="margin: 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 14px; line-height: 1.6; color: #134E4A;">${formatMultilineHtml(sec.achievements)}</p>
                            </td>
                          </tr>
                        </table>
                      `
                      : ''
                  }

                  ${
                    sec.upcomingActivities.trim()
                      ? `
                        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin: 14px 0; background-color: #FFFBEB; border: 1px solid #FDE68A; border-radius: 10px;">
                          <tr>
                            <td style="padding: 14px 16px;">
                              <p style="margin: 0 0 4px 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #B45309;">
                                Upcoming Activities
                              </p>
                              <p style="margin: 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 14px; line-height: 1.6; color: #78350F;">${formatMultilineHtml(sec.upcomingActivities)}</p>
                            </td>
                          </tr>
                        </table>
                      `
                      : ''
                  }

                  ${
                    secVideo
                      ? `
                        <p style="margin: 12px 0 14px 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 13px;">
                          <a href="${escapeEmailHtml(secVideo)}" target="_blank" rel="noopener noreferrer" style="color: #0072CE; font-weight: 600; text-decoration: underline;">
                            &#9654; Watch Programme Video
                          </a>
                        </p>
                      `
                      : ''
                  }

                  <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top: 14px;">
                    <tr>
                      ${
                        donationProject
                          ? `
                            <td style="padding-right: 10px; padding-bottom: 8px;">
                              <a href="${escapeEmailHtml(donationProject.url)}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background-color: #F59E0B; color: #040914; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 13px; font-weight: 700; text-decoration: none; padding: 11px 22px; border-radius: 8px;">
                                ${escapeEmailHtml(donationProject.buttonLabel)}
                              </a>
                            </td>
                          `
                          : ''
                      }
                      <td style="padding-bottom: 8px;">
                        <a href="${escapeEmailHtml(secWebsite)}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background-color: ${
                          donationProject ? '#FFFFFF' : '#0072CE'
                        }; color: ${
                          donationProject ? '#0072CE' : '#FFFFFF'
                        }; border: 1px solid #0072CE; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 13px; font-weight: 700; text-decoration: none; padding: 10px 20px; border-radius: 8px;">
                          ${escapeEmailHtml(secCtaLabel)}
                        </a>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      `;
    })
    .join('');

  const footerDonationProjects: Array<
    (typeof APPROVED_DONATION_PROJECTS)[keyof typeof APPROVED_DONATION_PROJECTS]
  > = [];
  if (donationDest === 'hope-through-sports' || donationDest === 'both') {
    footerDonationProjects.push(APPROVED_DONATION_PROJECTS['hope-through-sports']);
  }
  if (donationDest === 'safe-home-50-children' || donationDest === 'both') {
    footerDonationProjects.push(APPROVED_DONATION_PROJECTS['safe-home-50-children']);
  }

  const donationBannerHtml =
    footerDonationProjects.length > 0
      ? `
        <tr>
          <td style="padding: 4px 28px 28px 28px;" class="mobile-pad">
            <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color: #0A3161; border-radius: 14px; overflow: hidden;">
              <tr>
                <td style="height: 4px; background-color: #F59E0B; font-size: 0; line-height: 0;">&nbsp;</td>
              </tr>
              <tr>
                <td style="padding: 24px 22px; text-align: center;">
                  <p style="margin: 0 0 6px 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #F59E0B;">
                    Support Our Official GlobalGiving Projects
                  </p>
                  <h3 style="margin: 0 0 10px 0; font-family: Georgia, 'Times New Roman', serif; font-size: 20px; line-height: 1.3; color: #FFFFFF; font-weight: 700;">
                    Stand With Refugee &amp; Vulnerable Children
                  </h3>
                  <p style="margin: 0 0 18px 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 14px; line-height: 1.55; color: #DBEAFE;">
                    Every contribution directly supports safe sports, education, and community care via GlobalGiving.
                  </p>
                  ${footerDonationProjects
                    .map(
                      (proj) => `
                        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin-bottom: 12px; background-color: #113D75; border: 1px solid #1E5496; border-radius: 10px;">
                          <tr>
                            <td style="padding: 14px 16px; text-align: left;">
                              <p style="margin: 0 0 3px 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 14px; font-weight: 700; color: #FFFFFF;">
                                ${escapeEmailHtml(proj.title)}
                              </p>
                              <p style="margin: 0 0 12px 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 12px; color: #BAE6FD;">
                                ${escapeEmailHtml(proj.subtitle)}
                              </p>
                              <a href="${escapeEmailHtml(proj.url)}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background-color: #F59E0B; color: #040914; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 13px; font-weight: 700; text-decoration: none; padding: 11px 24px; border-radius: 8px;">
                                ${escapeEmailHtml(proj.buttonLabel)}
                              </a>
                            </td>
                          </tr>
                        </table>
                      `
                    )
                    .join('')}
                </td>
              </tr>
            </table>
          </td>
        </tr>
      `
      : `
        <tr>
          <td style="padding: 4px 28px 28px 28px;" class="mobile-pad">
            <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color: #F8FAFC; border: 1px solid #DCE6F2; border-radius: 14px;">
              <tr>
                <td style="padding: 22px; text-align: center;">
                  <p style="margin: 0 0 12px 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 14px; line-height: 1.55; color: #334155;">
                    Explore our community programmes and stories from Giharo, Burundi.
                  </p>
                  <a href="${escapeEmailHtml(mainCtaUrl)}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background-color: #0072CE; color: #FFFFFF; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 13px; font-weight: 700; text-decoration: none; padding: 11px 24px; border-radius: 8px;">
                    ${escapeEmailHtml(mainCtaLabel)}
                  </a>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      `;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeEmailHtml(subject)}</title>
  <style type="text/css">
    @media only screen and (max-width: 600px) {
      .email-container { width: 100% !important; }
      .mobile-pad { padding-left: 16px !important; padding-right: 16px !important; }
      .hero-title { font-size: 24px !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #EEF2F7; -webkit-text-size-adjust: 100%;">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color: #EEF2F7;">
    <tr>
      <td align="center" style="padding: 24px 12px;">
        <table role="presentation" cellpadding="0" cellspacing="0" width="620" class="email-container" style="max-width: 620px; width: 100%; background-color: #FFFFFF; border-radius: 16px; overflow: hidden; border: 1px solid #D8E2EF;">
          <!-- Top Logo Color Accent Strip -->
          <tr>
            <td>
              <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td width="25%" style="height: 5px; background-color: #0A3161; font-size: 0; line-height: 0;">&nbsp;</td>
                  <td width="25%" style="height: 5px; background-color: #0072CE; font-size: 0; line-height: 0;">&nbsp;</td>
                  <td width="25%" style="height: 5px; background-color: #0D9488; font-size: 0; line-height: 0;">&nbsp;</td>
                  <td width="25%" style="height: 5px; background-color: #F59E0B; font-size: 0; line-height: 0;">&nbsp;</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Top White Logo Masthead -->
          <tr>
            <td style="padding: 18px 28px; background-color: #FFFFFF; border-bottom: 1px solid #E2E8F0;" class="mobile-pad">
              <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td valign="middle">
                    <a href="${GRSEI_WEBSITE_BASE}" target="_blank" rel="noopener noreferrer" style="text-decoration: none;">
                      <img src="${GRSEI_LOGO_ABSOLUTE_URL}" alt="GRSEI Official Logo" width="54" height="54" style="width: 54px; height: 54px; display: inline-block; vertical-align: middle; border: 0;" />
                    </a>
                  </td>
                  <td valign="middle" align="right" style="padding-left: 12px;">
                    <p style="margin: 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 13px; font-weight: 700; color: #0A3161;">
                      GRSEI Newsletter
                    </p>
                    <p style="margin: 2px 0 0 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 11px; color: #64748B;">
                      ${escapeEmailHtml(issueLabel)}
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Branded Navy Header Banner -->
          <tr>
            <td style="padding: 28px 28px 26px 28px; background-color: #0A3161;" class="mobile-pad">
              <p style="margin: 0 0 8px 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #F59E0B;">
                Giharo Refugee Sports &amp; Entertainment Initiative
              </p>
              <h1 class="hero-title" style="margin: 0; font-family: Georgia, 'Times New Roman', serif; font-size: 28px; line-height: 1.25; color: #FFFFFF; font-weight: 700;">
                ${escapeEmailHtml(title)}
              </h1>
              ${
                topicFocus
                  ? `<p style="margin: 10px 0 0 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 14px; line-height: 1.5; color: #BAE6FD;">${escapeEmailHtml(topicFocus)}</p>`
                  : ''
              }
            </td>
          </tr>

          ${
            heroImage
              ? `
                <tr>
                  <td style="padding: 0;">
                    <img src="${escapeEmailHtml(heroImage)}" alt="${escapeEmailHtml(title)}" width="620" style="width: 100%; max-width: 620px; height: auto; display: block; border: 0;" />
                  </td>
                </tr>
              `
              : ''
          }

          <!-- Welcome Message -->
          <tr>
            <td style="padding: 26px 28px 22px 28px;" class="mobile-pad">
              ${
                welcomeMessage
                  ? `<p style="margin: 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 15px; line-height: 1.7; color: #1E293B;">${formatMultilineHtml(welcomeMessage)}</p>`
                  : `<p style="margin: 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 15px; line-height: 1.7; color: #1E293B;">Warm greetings from Giharo, Burundi. Thank you for standing with refugee and vulnerable children, youth, and families through GRSEI.</p>`
              }
            </td>
          </tr>

          ${inThisIssueHtml}
          ${programCardsHtml}
          ${donationBannerHtml}

          <!-- Professional GRSEI Email Footer -->
          <tr>
            <td style="padding: 26px 28px; background-color: #061833; color: #CBD5E1;" class="mobile-pad">
              <p style="margin: 0 0 6px 0; font-family: Georgia, 'Times New Roman', serif; font-size: 16px; font-weight: 700; color: #FFFFFF;">
                Giharo Refugee Sports &amp; Entertainment Initiative (GRSEI)
              </p>
              <p style="margin: 0 0 14px 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 12px; line-height: 1.6; color: #94A3B8;">
                Empowering refugee and vulnerable children, young people, women, and families in Giharo, Burundi through sports, education, talent development, creative arts, digital skills, peacebuilding, and community engagement.
              </p>

              <p style="margin: 0 0 6px 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 12px; color: #E2E8F0;">
                <strong>Website:</strong> <a href="${GRSEI_WEBSITE_BASE}" target="_blank" rel="noopener noreferrer" style="color: #38BDF8; text-decoration: none;">${GRSEI_WEBSITE_BASE}</a>
              </p>
              <p style="margin: 0 0 14px 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 12px; color: #E2E8F0;">
                <strong>Contact:</strong> <a href="mailto:${GRSEI_CONTACT_EMAIL}" style="color: #38BDF8; text-decoration: none;">${GRSEI_CONTACT_EMAIL}</a>
              </p>

              <p style="margin: 0 0 16px 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 12px; color: #F59E0B;">
                <a href="${GRSEI_SOCIAL_LINKS.facebook}" target="_blank" rel="noopener noreferrer" style="color: #F59E0B; text-decoration: underline;">Facebook</a>
                &nbsp;&middot;&nbsp;
                <a href="${GRSEI_SOCIAL_LINKS.linkedin}" target="_blank" rel="noopener noreferrer" style="color: #F59E0B; text-decoration: underline;">LinkedIn</a>
                &nbsp;&middot;&nbsp;
                <a href="${GRSEI_SOCIAL_LINKS.instagram}" target="_blank" rel="noopener noreferrer" style="color: #F59E0B; text-decoration: underline;">Instagram</a>
              </p>

              <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td style="border-top: 1px solid #1E3A5F; padding-top: 14px; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 11px; line-height: 1.55; color: #94A3B8;">
                    You are receiving this newsletter because you subscribed to GRSEI updates.
                    <a href="${escapeEmailHtml(unsubscribeUrl)}" target="_blank" rel="noopener noreferrer" style="color: #FDE68A; text-decoration: underline; font-weight: 600;">
                      Unsubscribe in one click
                    </a>
                    at any time.
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const textParts: string[] = [
    'GRSEI – Giharo Refugee Sports & Entertainment Initiative',
    title,
    issueLabel,
    ...(topicFocus ? [topicFocus] : []),
    '',
    welcomeMessage ||
      'Warm greetings from Giharo, Burundi. Thank you for standing with refugee and vulnerable children, youth, and families through GRSEI.',
    '',
  ];

  sections.forEach((sec) => {
    const def = getProgramDef(sec.programId);
    const secHeadline = sec.headline.trim() || def.title;
    const secWebsite = sanitizeEmailUrl(sec.websiteUrl) || def.defaultWebsiteUrl;
    const approvedDonation = sanitizeApprovedDonationChoice(sec.donationChoice);
    const donationProject =
      approvedDonation !== 'none'
        ? APPROVED_DONATION_PROJECTS[approvedDonation]
        : null;

    textParts.push(`--- ${def.title.toUpperCase()} ---`);
    textParts.push(secHeadline);
    if (sec.featuredStory.trim()) textParts.push(sec.featuredStory.trim());
    if (sec.programUpdate.trim()) {
      textParts.push(`Programme Update: ${sec.programUpdate.trim()}`);
    }
    if (sec.communityStory.trim()) {
      textParts.push(`Community Story: ${sec.communityStory.trim()}`);
    }
    if (sec.achievements.trim()) {
      textParts.push(`Achievements & Milestones: ${sec.achievements.trim()}`);
    }
    if (sec.upcomingActivities.trim()) {
      textParts.push(`Upcoming Activities: ${sec.upcomingActivities.trim()}`);
    }
    if (donationProject) {
      textParts.push(`${donationProject.buttonLabel} (${donationProject.title}): ${donationProject.url}`);
    }
    textParts.push(`Learn More: ${secWebsite}`);
    textParts.push('');
  });

  if (footerDonationProjects.length > 0) {
    textParts.push('SUPPORT OUR OFFICIAL GLOBALGIVING PROJECTS:');
    footerDonationProjects.forEach((p) => {
      textParts.push(`- ${p.title}: ${p.url}`);
    });
    textParts.push('');
  }

  textParts.push(
    'Giharo Refugee Sports & Entertainment Initiative (GRSEI)',
    `Website: ${GRSEI_WEBSITE_BASE}`,
    `Contact: ${GRSEI_CONTACT_EMAIL}`,
    `Facebook: ${GRSEI_SOCIAL_LINKS.facebook}`,
    `LinkedIn: ${GRSEI_SOCIAL_LINKS.linkedin}`,
    `Instagram: ${GRSEI_SOCIAL_LINKS.instagram}`,
    '',
    `Unsubscribe: ${unsubscribeUrl}`
  );

  return {
    subject,
    html,
    text: textParts.join('\n'),
  };
}
