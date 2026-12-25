import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, ExternalLink, HeartHandshake, Users, TrendingUp,
  Dribbble, Palette, Laptop, GraduationCap, Heart, Handshake, ShieldCheck,
  MapPin, Mail,
} from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { GENERATED_IMAGES, ORGANIZATION_INFO, VERIFIED_IMPACT_STATS } from '../data/defaults';
import { isSafeHttpUrl } from '../lib/supabase';
import { trackDonationCheckoutInitiated } from '../lib/googleAds';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';

export function HomePage() {
  const { cms } = useCms();
  const hp = cms.homepage;
  const heroImg = hp.heroImageUrl && (isSafeHttpUrl(hp.heroImageUrl) || hp.heroImageUrl.startsWith('/'))
    ? hp.heroImageUrl : GENERATED_IMAGES.heroPitchUnity;
  const donateUrl = ORGANIZATION_INFO.globalGivingUrl;
  const updates = (cms.homeUpdates || [])
    .filter((item) => item.published)
    .sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    }).slice(0, 3);
  const partners = cms.partners || [];
  const featuredPartners = partners.filter((p) => ['ref-unhcr', 'ref-global-compact-on-refugees'].includes(p.id));
  const otherPartners = partners.filter((p) => !['ref-unhcr', 'ref-global-compact-on-refugees'].includes(p.id));
  const pillars = [
    { title: 'Sport for Development', text: 'Using football and sport to build confidence, teamwork and inclusion.', icon: Dribbble },
    { title: 'Talent Development & Creative Arts', text: 'Creating space for music, dance, performance and young creative voices.', icon: Palette },
    { title: 'Digital Skills & Technology', text: 'Building practical digital literacy and safer access to technology.', icon: Laptop },
    { title: 'Education & Leadership', text: 'Encouraging learning, mentorship and responsible youth leadership.', icon: GraduationCap },
    { title: 'Women’s Skills & Livelihoods', text: 'Supporting practical skills, livelihoods and stronger family resilience.', icon: Heart },
    { title: 'Peacebuilding & Community Action', text: 'Bringing refugee and host communities together through dialogue and action.', icon: Handshake },
  ];

  return (
    <main className="grsei-institutional-home">
      <style>{`
        .grsei-institutional-home{--gr-navy:#09264a;--gr-deep:#061b36;--gr-green:#167443;--gr-gold:#e5ad28;--gr-ink:#172b42;--gr-muted:#5c6b7b;--gr-line:#dce5eb;background:#fff;color:var(--gr-ink);font-family:Arial,Helvetica,sans-serif}
        .grsei-institutional-home *{box-sizing:border-box}
        .grsei-institutional-home h1,.grsei-institutional-home h2,.grsei-institutional-home h3{font-family:Georgia,'Times New Roman',serif;letter-spacing:-.02em}
        .grsei-institutional-home p{line-height:1.75}
        .grsei-institutional-home .gr-wrap{width:min(1180px,calc(100% - 40px));margin-inline:auto}
        .grsei-institutional-home .gr-kicker{font-size:.76rem;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:var(--gr-green)}
        .grsei-institutional-home .gr-section{padding:76px 0}
        .grsei-institutional-home .gr-section-title{font-size:clamp(2rem,4vw,3rem);line-height:1.12;color:var(--gr-navy);margin:10px 0 14px}
        .grsei-institutional-home .gr-lead{font-size:1.05rem;color:var(--gr-muted);max-width:760px;margin-inline:auto}
        .grsei-institutional-home .gr-btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:48px;padding:12px 21px;border-radius:5px;font-weight:750;font-size:.94rem;text-decoration:none;transition:background .18s ease,transform .18s ease}
        .grsei-institutional-home .gr-btn:hover{transform:translateY(-2px)}
        .grsei-institutional-home .gr-btn-primary{background:var(--gr-gold);color:#14243a;border:1px solid #d59a13}
        .grsei-institutional-home .gr-btn-outline{border:1px solid rgba(255,255,255,.72);color:#fff;background:rgba(4,22,44,.25)}
        .grsei-institutional-home .gr-hero{position:relative;min-height:560px;display:flex;align-items:center;overflow:hidden;background:var(--gr-deep);color:#fff}
        .grsei-institutional-home .gr-hero-photo{position:absolute;inset:0}
        .grsei-institutional-home .gr-hero-photo img{width:100%;height:100%;object-fit:cover;object-position:center}
        .grsei-institutional-home .gr-hero-shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(4,22,44,.94) 0%,rgba(4,22,44,.83) 43%,rgba(4,22,44,.18) 100%),linear-gradient(0deg,rgba(4,22,44,.35),transparent 50%)}
        .grsei-institutional-home .gr-hero-inner{position:relative;z-index:1;padding:90px 0 100px}
        .grsei-institutional-home .gr-hero-copy{max-width:650px}
        .grsei-institutional-home .gr-hero h1{font-size:clamp(2.7rem,6.2vw,5.15rem);line-height:1.02;color:#fff;margin:18px 0 22px;font-weight:700}
        .grsei-institutional-home .gr-hero h1 span{color:#f3c64d}
        .grsei-institutional-home .gr-hero p{font-size:clamp(1rem,1.5vw,1.2rem);max-width:610px;color:#f1f5f8;margin:0 0 28px}
        .grsei-institutional-home .gr-eyebrow{display:inline-flex;align-items:center;gap:9px;color:#f6d46f;font-size:.78rem;font-weight:800;letter-spacing:.14em;text-transform:uppercase}
        .grsei-institutional-home .gr-hero-actions{display:flex;flex-wrap:wrap;gap:12px}
        .grsei-institutional-home .gr-stats{position:relative;z-index:2;margin-top:-42px}
        .grsei-institutional-home .gr-stat-panel{display:grid;grid-template-columns:repeat(3,1fr);background:var(--gr-navy);color:#fff;border-bottom:5px solid var(--gr-green);box-shadow:0 14px 35px rgba(8,31,56,.15)}
        .grsei-institutional-home .gr-stat{padding:26px 28px;display:flex;align-items:center;justify-content:center;gap:16px;border-right:1px solid rgba(255,255,255,.25)}
        .grsei-institutional-home .gr-stat:last-child{border:0}
        .grsei-institutional-home .gr-stat svg{width:32px;height:32px;color:#f3c64d;flex:none}
        .grsei-institutional-home .gr-stat strong{display:block;color:#f3c64d;font-size:2rem;line-height:1.1}
        .grsei-institutional-home .gr-stat span{display:block;margin-top:5px;font-size:.9rem;color:#f5f7fa}
        .grsei-institutional-home .gr-pillar-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;margin-top:38px}
        .grsei-institutional-home .gr-pillar{padding:27px 25px;border:1px solid var(--gr-line);border-top:4px solid var(--gr-green);background:#fff;box-shadow:0 8px 24px rgba(16,44,68,.055);min-height:210px}
        .grsei-institutional-home .gr-pillar svg{width:31px;height:31px;color:var(--gr-green);margin-bottom:18px}
        .grsei-institutional-home .gr-pillar h3{font-size:1.25rem;line-height:1.25;color:var(--gr-navy);margin:0 0 10px}
        .grsei-institutional-home .gr-pillar p{font-size:.94rem;color:var(--gr-muted);margin:0}
        .grsei-institutional-home .gr-story{display:grid;grid-template-columns:1fr 1fr;gap:55px;align-items:center}
        .grsei-institutional-home .gr-story-image{height:390px;overflow:hidden;background:#e8eef1}
        .grsei-institutional-home .gr-story-image img{width:100%;height:100%;object-fit:cover}
        .grsei-institutional-home .gr-story-copy h2{font-size:clamp(2rem,4vw,3rem);line-height:1.13;color:var(--gr-navy);margin:12px 0 18px}
        .grsei-institutional-home .gr-story-copy p{color:var(--gr-muted);font-size:1rem}
        .grsei-institutional-home .gr-partners{background:#f4f7f6;border-block:1px solid var(--gr-line)}
        .grsei-institutional-home .gr-featured-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px;max-width:980px;margin:38px auto 0}
        .grsei-institutional-home .gr-featured{background:#fff;border:1px solid #d7e1e4;padding:30px 32px;min-height:330px;display:flex;flex-direction:column;align-items:center;text-align:center;justify-content:center;box-shadow:0 8px 24px rgba(16,44,68,.05)}
        .grsei-institutional-home .gr-featured-logo{height:130px;width:100%;display:flex;align-items:center;justify-content:center}
        .grsei-institutional-home .gr-featured-logo img{max-width:100%;max-height:100%;object-fit:contain}
        .grsei-institutional-home .gr-logo-pending{width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:#f7f9fa;border:1px dashed #c5d0d5;color:#6b7c88;font-size:.82rem;font-weight:800;letter-spacing:.1em}
        .grsei-institutional-home .gr-featured h3{font-size:1.45rem;color:var(--gr-navy);margin:18px 0 8px}
        .grsei-institutional-home .gr-featured p{font-size:.91rem;color:var(--gr-muted);max-width:600px;margin:0}
        .grsei-institutional-home .gr-featured a,.grsei-institutional-home .gr-partner-link{margin-top:16px;color:var(--gr-green);font-weight:750;font-size:.9rem;text-decoration:underline;text-underline-offset:3px}
        .grsei-institutional-home .gr-other-partners{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-top:24px}
        .grsei-institutional-home .gr-other-partner{padding:20px;background:#fff;border:1px solid var(--gr-line);display:flex;gap:15px;align-items:flex-start}
        .grsei-institutional-home .gr-other-logo{width:64px;height:64px;flex:none;display:grid;place-items:center;background:#f4f7f6;color:var(--gr-green)}
        .grsei-institutional-home .gr-other-logo img{max-width:100%;max-height:100%;object-fit:contain}
        .grsei-institutional-home .gr-other-partner h3{font-family:Arial,sans-serif;font-size:1rem;font-weight:750;color:var(--gr-navy);margin:0 0 6px}
        .grsei-institutional-home .gr-other-partner p{font-size:.83rem;color:var(--gr-muted);line-height:1.6;margin:0}
        .grsei-institutional-home .gr-updates{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;margin-top:34px}
        .grsei-institutional-home .gr-update{border:1px solid var(--gr-line);background:#fff;overflow:hidden}
        .grsei-institutional-home .gr-update-image{height:190px;background:#e8eef1}
        .grsei-institutional-home .gr-update-image img{width:100%;height:100%;object-fit:cover}
        .grsei-institutional-home .gr-update-body{padding:22px}
        .grsei-institutional-home .gr-update h3{font-size:1.22rem;line-height:1.3;color:var(--gr-navy);margin:8px 0}
        .grsei-institutional-home .gr-update p{font-size:.9rem;color:var(--gr-muted);margin:0}
        .grsei-institutional-home .gr-cta-band{background:var(--gr-green);color:#fff;padding:44px 0}
        .grsei-institutional-home .gr-cta-inner{display:flex;align-items:center;justify-content:space-between;gap:24px}
        .grsei-institutional-home .gr-cta-band h2{font-size:clamp(1.7rem,3vw,2.4rem);line-height:1.2;color:#fff;margin:0}
        .grsei-institutional-home .gr-contact-strip{background:#f4f7f6;padding:28px 0;color:var(--gr-ink)}
        .grsei-institutional-home .gr-contact-items{display:flex;flex-wrap:wrap;gap:24px 40px;align-items:center}
        .grsei-institutional-home .gr-contact-items a{color:var(--gr-navy);font-weight:650;text-decoration:none}
        .grsei-institutional-home .gr-contact-items svg{display:inline-block;width:17px;height:17px;color:var(--gr-green);vertical-align:middle;margin-right:8px}
        body:has(.grsei-institutional-home){background:#fff!important;color:#172b42!important;background-image:none!important}
        body:has(.grsei-institutional-home) .grsei-site-header{width:100%;max-width:none;border:0;border-radius:0;background:#fff!important;color:var(--gr-navy)!important;box-shadow:0 2px 12px rgba(8,31,56,.09);backdrop-filter:none}
        body:has(.grsei-institutional-home) .grsei-site-header .text-white{color:var(--gr-navy)!important}
        body:has(.grsei-institutional-home) .grsei-site-header nav a{color:var(--gr-navy)!important}
        body:has(.grsei-institutional-home) .grsei-site-header nav a:hover{background:#edf4ef}
        body:has(.grsei-institutional-home) .grsei-site-header .grsei-neon-cta{background:var(--gr-gold)!important;color:#14243a!important;box-shadow:none;border:1px solid #d59a13}
        body:has(.grsei-institutional-home) .grsei-site-header nav a.border-fuchsia-400{border-color:var(--gr-green)!important}
        body:has(.grsei-institutional-home) .grsei-site-header button{color:var(--gr-navy)!important}
        body:has(.grsei-institutional-home) #mobile-navigation{background:#fff!important;border-color:#dce5eb!important;color:var(--gr-navy)!important}
        body:has(.grsei-institutional-home) #mobile-navigation a{color:var(--gr-navy)!important}
        body:has(.grsei-institutional-home) #mobile-navigation a.bg-gradient-to-r{background:var(--gr-green)!important;color:#fff!important}
        body:has(.grsei-institutional-home) #mobile-navigation a.bg-\\[\\#15803D\\]{background:var(--gr-green)!important;color:#fff!important}

        body:has(.grsei-institutional-home) footer{background:var(--gr-deep)!important;color:#edf2f6!important}
        @media(max-width:800px){.grsei-institutional-home .gr-hero{min-height:500px}.grsei-institutional-home .gr-hero-inner{padding:75px 0 85px}.grsei-institutional-home .gr-stat{padding:20px 12px;gap:10px}.grsei-institutional-home .gr-stat strong{font-size:1.6rem}.grsei-institutional-home .gr-pillar-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.grsei-institutional-home .gr-story{gap:30px}.grsei-institutional-home .gr-other-partners{grid-template-columns:repeat(2,minmax(0,1fr))}}
        @media(max-width:600px){.grsei-institutional-home .gr-wrap{width:min(100% - 28px,1180px)}.grsei-institutional-home .gr-section{padding:54px 0}.grsei-institutional-home .gr-hero{min-height:540px}.grsei-institutional-home .gr-hero-shade{background:linear-gradient(90deg,rgba(4,22,44,.94),rgba(4,22,44,.68)),linear-gradient(0deg,rgba(4,22,44,.45),transparent)}.grsei-institutional-home .gr-hero-inner{padding:70px 0 82px}.grsei-institutional-home .gr-stats{margin-top:-28px}.grsei-institutional-home .gr-stat-panel{grid-template-columns:1fr}.grsei-institutional-home .gr-stat{justify-content:flex-start;padding:15px 22px;border-right:0;border-bottom:1px solid rgba(255,255,255,.2)}.grsei-institutional-home .gr-stat:last-child{border-bottom:0}.grsei-institutional-home .gr-stat svg{width:27px;height:27px}.grsei-institutional-home .gr-stat strong{font-size:1.55rem}.grsei-institutional-home .gr-pillar-grid,.grsei-institutional-home .gr-featured-grid,.grsei-institutional-home .gr-updates,.grsei-institutional-home .gr-other-partners{grid-template-columns:1fr}.grsei-institutional-home .gr-pillar{min-height:0}.grsei-institutional-home .gr-story{grid-template-columns:1fr;gap:26px}.grsei-institutional-home .gr-story-image{height:270px;order:0}.grsei-institutional-home .gr-featured{min-height:280px;padding:24px}.grsei-institutional-home .gr-featured-logo{height:110px}.grsei-institutional-home .gr-cta-inner{align-items:flex-start;flex-direction:column}.grsei-institutional-home .gr-contact-items{align-items:flex-start;flex-direction:column;gap:14px}}
      `}</style>

      <SeoHead title="GRSEI | Empowering Young Lives. Building Peace." description="GRSEI is a community-led initiative in Giharo, Burundi, supporting refugee and host-community children, youth and families through sport, education, creative arts, digital skills and peacebuilding." />

      <section className="gr-hero">
        <div className="gr-hero-photo"><ResilientImage src={heroImg} alt="Children and young people taking part in community football activities in Giharo, Burundi" className="h-full w-full object-cover" fallbackTitle="GRSEI Community Sports in Giharo" /></div>
        <div className="gr-hero-shade" />
        <div className="gr-wrap gr-hero-inner">
          <div className="gr-hero-copy">
            <div className="gr-eyebrow"><span aria-hidden="true">●</span> Giharo, Burundi · Community-led initiative</div>
            <h1>Empowering Young Lives.<br /><span>Building Peace.</span></h1>
            <p>Through sport, education, creative arts and digital skills, GRSEI supports refugee and host-community children, young people and families to build opportunity, dignity and lasting peace.</p>
            <div className="gr-hero-actions">
              <a href={donateUrl} target="_blank" rel="noopener noreferrer" onClick={() => trackDonationCheckoutInitiated(cms.googleAds, { source: 'home_hero' })} className="gr-btn gr-btn-primary"><HeartHandshake size={18} /> Support Our Mission <ExternalLink size={15} /></a>
              <Link to="/about" className="gr-btn gr-btn-outline">Discover GRSEI <ArrowRight size={17} /></Link>
            </div>
          </div>
        </div>
      </section>

      <div className="gr-wrap gr-stats" aria-label="GRSEI impact at a glance">
        <div className="gr-stat-panel">
          {VERIFIED_IMPACT_STATS.map((stat, index) => {
            const Icon = index === 0 ? Users : index === 1 ? Heart : TrendingUp;
            return <div className="gr-stat" key={stat.id}><Icon aria-hidden="true" /><div><strong>{stat.value}</strong><span>{stat.label}</span></div></div>;
          })}
        </div>
      </div>

      <section className="gr-section">
        <div className="gr-wrap">
          <div className="text-center">
            <div className="gr-kicker">What We Do</div>
            <h2 className="gr-section-title">Six Programmes. One Shared Future.</h2>
            <p className="gr-lead">Our work connects sport, learning, creativity, livelihoods and peacebuilding to help communities thrive together.</p>
          </div>
          <div className="gr-pillar-grid">
            {pillars.map(({title,text,icon:Icon}) => <article className="gr-pillar" key={title}><Icon aria-hidden="true" /><h3>{title}</h3><p>{text}</p></article>)}
          </div>
        </div>
      </section>

      <section className="gr-section" style={{background:'#f7f9fa'}}>
        <div className="gr-wrap gr-story">
          <div className="gr-story-image"><ResilientImage src={GENERATED_IMAGES.educationLeadership} alt="Young people taking part in a GRSEI learning and mentorship activity" className="h-full w-full object-cover" fallbackTitle="GRSEI Youth Learning and Mentorship" /></div>
          <div className="gr-story-copy">
            <div className="gr-kicker">Rooted in Giharo · Committed to Every Young Person</div>
            <h2>Opportunity grows when communities stand together.</h2>
            <p>GRSEI works alongside refugee and host-community families in Giharo, Burundi. We create welcoming spaces where children and young people can play, learn, express their talents and build positive relationships.</p>
            <p>Our approach is community-centred: practical activities, local participation and a commitment to dignity, inclusion and peace.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/about" className="gr-btn gr-btn-primary">Read Our Story <ArrowRight size={17}/></Link>
              <Link to="/impact" className="gr-btn" style={{border:'1px solid #b9c9d0',color:'#09264a'}}>Explore Our Impact</Link>
            </div>
          </div>
        </div>
      </section>

      {updates.length > 0 && <section className="gr-section"><div className="gr-wrap">
        <div className="flex flex-wrap items-end justify-between gap-4"><div><div className="gr-kicker">From the Community</div><h2 className="gr-section-title">Latest News &amp; Updates</h2></div><Link to="/news" className="font-bold" style={{color:'#167443'}}>All news <ArrowRight className="inline" size={16}/></Link></div>
        <div className="gr-updates">{updates.map((item) => {
          const image = item.imageUrl && (isSafeHttpUrl(item.imageUrl) || item.imageUrl.startsWith('/')) ? item.imageUrl : null;
          const link = item.linkUrl && (isSafeHttpUrl(item.linkUrl) || item.linkUrl.startsWith('/')) ? item.linkUrl : null;
          return <article className="gr-update" key={item.id}>{image && <div className="gr-update-image"><ResilientImage src={image} alt={item.title} className="h-full w-full object-cover" fallbackTitle={item.title}/></div>}<div className="gr-update-body"><div className="gr-kicker">{item.category || 'GRSEI Update'}</div><h3>{item.title}</h3><p>{item.message}</p>{link && (link.startsWith('/') ? <Link to={link} className="gr-partner-link">{item.linkLabel || 'Read more'} <ArrowRight className="inline" size={14}/></Link> : <a href={link} target="_blank" rel="noopener noreferrer" className="gr-partner-link">{item.linkLabel || 'Read more'} <ExternalLink className="inline" size={14}/></a>)}</div></article>;
        })}</div>
      </div></section>}

      {partners.length > 0 && <section className="gr-section gr-partners"><div className="gr-wrap">
        <div className="text-center"><div className="gr-kicker">Collaboration &amp; Shared Commitments</div><h2 className="gr-section-title">Working Together for Refugee Inclusion</h2><p className="gr-lead">GRSEI values constructive cooperation and shared efforts that strengthen dignity, opportunity and protection for refugees and host communities.</p></div>
        {featuredPartners.length > 0 && <div className="gr-featured-grid">{featuredPartners.map((partner) => {
          const logo = partner.logoUrl && (isSafeHttpUrl(partner.logoUrl) || partner.logoUrl.startsWith('/')) ? partner.logoUrl : null;
          const site = partner.website && isSafeHttpUrl(partner.website) ? partner.website : null;
          return <article className="gr-featured" key={partner.id}><div className="gr-featured-logo">{logo ? <img src={logo} alt={partner.name + ' logo'} loading="lazy"/> : <div className="gr-logo-pending">{partner.id === 'ref-unhcr' ? 'UNHCR MARK · UPLOAD IN ADMIN' : 'GCR MARK · UPLOAD IN ADMIN'}</div>}</div><div className="gr-kicker">{partner.id === 'ref-unhcr' ? 'UNHCR · Authorized initiative use' : 'Global Compact on Refugees'}</div><h3>{partner.name}</h3><p>{partner.relationshipNote}</p>{site && <a href={site} target="_blank" rel="noopener noreferrer">Official website <ExternalLink className="inline" size={14}/></a>}</article>;
        })}</div>}
        {otherPartners.length > 0 && <div className="gr-other-partners">{otherPartners.map((partner) => {
          const logo = partner.logoUrl && (isSafeHttpUrl(partner.logoUrl) || partner.logoUrl.startsWith('/')) ? partner.logoUrl : null;
          return <article className="gr-other-partner" key={partner.id}><div className="gr-other-logo">{logo ? <img src={logo} alt={partner.name + ' logo'} loading="lazy"/> : <Handshake size={25}/>}</div><div><h3>{partner.name}</h3>{partner.sector && <p>{partner.sector}</p>}{partner.relationshipNote && <p className="mt-2">{partner.relationshipNote}</p>}</div></article>;
        })}</div>}
        <div className="mt-8 text-center"><Link to="/partners" className="gr-btn" style={{border:'1px solid #b9c9d0',color:'#09264a'}}>View Partnership Information <ArrowRight size={16}/></Link></div>
      </div></section>}

      <section className="gr-cta-band"><div className="gr-wrap gr-cta-inner"><div><div className="gr-eyebrow">Be part of lasting change</div><h2 className="mt-2">Help create a brighter, more peaceful future.</h2><p className="mt-2 max-w-2xl text-white/90">Your support helps young people access sport, learning, creative opportunities and community support.</p></div><a href={donateUrl} target="_blank" rel="noopener noreferrer" onClick={() => trackDonationCheckoutInitiated(cms.googleAds, { source: 'home_closing_cta' })} className="gr-btn gr-btn-primary shrink-0"><HeartHandshake size={18}/> Donate to GRSEI <ExternalLink size={15}/></a></div></section>

      <section className="gr-contact-strip"><div className="gr-wrap gr-contact-items"><span><MapPin/> Giharo, Rutana, Burundi</span><a href="mailto:contact@grseirefugeesports.org"><Mail/> contact@grseirefugeesports.org</a><Link to="/contact" className="font-bold" style={{color:'#167443'}}>Contact our team <ArrowRight className="inline" size={15}/></Link><span className="inline-flex items-center gap-2"><ShieldCheck size={17}/> Dignity · Inclusion · Peace</span></div></section>
    </main>
  );
}
