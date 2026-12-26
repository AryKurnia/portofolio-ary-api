// Bentuk respons PUBLIK: hanya field yang dibutuhkan halaman portofolio (tanpa data admin).
const { periodLabel, TYPE_LABELS } = require('../timeline/presenter');
const { toImageResponse } = require('../shared/media');
const { displayLabel } = require('../social-links/presenter');
const { toRepoResponse } = require('../projects/presenter');

const toPublicProfile = (profile) => ({
  greeting: profile.greeting,
  tagline: profile.tagline,
  role_badge: profile.roleBadge || null,
  location: profile.location || null,
  about: profile.about,
  project_intro: profile.projectIntro || null,
  email: profile.email,
  photo: toImageResponse(profile.photo),
});

const toPublicProject = (project) => ({
  id: project.id,
  title: project.title,
  description: project.description,
  image: toImageResponse(project.image),
  images: (project.images ?? []).map(toImageResponse),
  role: project.role ?? null,
  team: project.team ?? null,
  tech_stack: project.techStack ?? [],
  link_url: project.linkUrl,
  repo_url: project.repoUrl ?? null,
  repo: toRepoResponse(project.repo),
  show_button: project.showButton,
});

const toPublicPosition = (position) => ({
  id: position.id,
  title: position.title,
  type: position.type,
  type_label: TYPE_LABELS[position.type],
  event_name: position.eventName,
  start_date: position.startDate,
  end_date: position.endDate,
  is_current: position.isCurrent,
  period_label: periodLabel(position),
  description: position.description,
});

const toPublicOrganization = (organization) => ({
  id: organization.id,
  name: organization.name,
  location: organization.location,
  is_current: organization.positions.some((position) => position.isCurrent),
  positions: organization.positions.map(toPublicPosition),
});

const toPublicTimeline = (timeline) =>
  Object.fromEntries(
    Object.entries(timeline).map(([group, organizations]) => [
      group,
      organizations.map(toPublicOrganization),
    ])
  );

const toPublicSocialLink = (link) => ({
  platform: link.platform,
  label: displayLabel(link),
  url: link.url,
});

// File hanya berisi yang dibutuhkan tombol View: mime menentukan lightbox (gambar) atau tab baru (PDF).
const toPublicCertificateFile = (file) =>
  file
    ? { url: toImageResponse(file).url, mime: file.mime, width: file.width, height: file.height }
    : null;

const toPublicCertificate = (certificate) => ({
  id: certificate.id,
  name: certificate.name,
  issuer: certificate.issuer,
  issued_at: certificate.issuedAt,
  expires_at: certificate.expiresAt,
  credential_id: certificate.credentialId,
  credential_url: certificate.credentialUrl,
  file: toPublicCertificateFile(certificate.file),
});

const toPublicSkill = (skill) => ({
  id: skill.id,
  name: skill.name,
  logo: toImageResponse(skill.logo),
});

const toPublicPortfolio = ({ profile, skills, projects, timeline, socialLinks, certificates }) => ({
  profile: toPublicProfile(profile),
  skills: skills.map(toPublicSkill),
  projects: {
    items: projects.items.map(toPublicProject),
    total: projects.total,
    has_more: projects.hasMore,
  },
  timeline: toPublicTimeline(timeline),
  social_links: socialLinks.map(toPublicSocialLink),
  certificates: certificates.map(toPublicCertificate),
});

module.exports = {
  toPublicProfile,
  toPublicProject,
  toPublicTimeline,
  toPublicSocialLink,
  toPublicCertificate,
  toPublicSkill,
  toPublicPortfolio,
};
