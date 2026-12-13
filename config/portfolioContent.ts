/**
 * Centralized, strongly typed content configuration for the interactive portfolio.
 * Keeps copy and structured data separate from presentation components.
 * Do not populate with fabricated projects, skills, credentials, or statistics.
 */

export interface PersonalInfo {
  readonly fullName: string;
  readonly displayName: string;
  readonly projectMark: string;
  readonly roleSummary: string;
}

export interface HeroAction {
  readonly label: string;
  readonly href: string;
}

export interface HeroContent {
  readonly eyebrow: string;
  readonly name: string;
  readonly identity: string;
  readonly statement: string;
  readonly primaryAction: HeroAction;
  readonly secondaryAction: HeroAction;
}

export interface AboutContent {
  readonly id: "about";
  readonly identifier: string;
  readonly headline: string;
  readonly introduction: string;
  readonly supportingParagraph: string;
  readonly philosophyWords: readonly string[];
}

export interface NavigationItem {
  readonly id: string;
  readonly label: string;
  readonly href: string;
}

export interface SkillGroupPlaceholder {
  readonly category: string;
  readonly items: readonly string[];
}

export interface ProjectItemPlaceholder {
  readonly slug: string;
  readonly title: string;
  readonly summary: string;
  readonly tags: readonly string[];
  readonly link?: string;
}

export interface EducationEntryPlaceholder {
  readonly institution: string;
  readonly program: string;
  readonly period: string;
}

export interface ExperienceEntryPlaceholder {
  readonly organization: string;
  readonly role: string;
  readonly period: string;
  readonly highlights: readonly string[];
}

export interface AchievementEntryPlaceholder {
  readonly title: string;
  readonly context: string;
  readonly year: string;
}

export interface SocialLinkPlaceholder {
  readonly platform: string;
  readonly label: string;
  readonly href: string;
}

export interface ContactConfig {
  readonly email?: string;
  readonly availabilityNote?: string;
  readonly socialLinks: readonly SocialLinkPlaceholder[];
}

export interface SectionFoundationConfig {
  readonly id: "about" | "skills" | "projects" | "journey" | "contact";
  readonly indexLabel: string;
  readonly title: string;
  readonly architecturalNote: string;
}

export interface PortfolioContentConfig {
  readonly personal: PersonalInfo;
  readonly hero: HeroContent;
  readonly about: AboutContent;
  readonly navigation: readonly NavigationItem[];
  readonly sectionFoundations: readonly SectionFoundationConfig[];
  readonly skills: readonly SkillGroupPlaceholder[];
  readonly projects: readonly ProjectItemPlaceholder[];
  readonly education: readonly EducationEntryPlaceholder[];
  readonly experience: readonly ExperienceEntryPlaceholder[];
  readonly achievements: readonly AchievementEntryPlaceholder[];
  readonly contact: ContactConfig;
}

export const PORTFOLIO_CONTENT: PortfolioContentConfig = {
  personal: {
    fullName: "Vaddepally Saicharan",
    displayName: "VADDEPALLY SAICHARAN",
    projectMark: "SAICHARAN",
    roleSummary: "Developer. Creator. Technology Enthusiast.",
  },
  hero: {
    eyebrow: "Developer Portfolio",
    name: "VADDEPALLY SAICHARAN",
    identity: "Developer. Creator. Technology Enthusiast.",
    statement: "Exploring technology, connecting ideas, and building what comes next.",
    primaryAction: {
      label: "Explore My Work",
      href: "#projects",
    },
    secondaryAction: {
      label: "Get in Touch",
      href: "#contact",
    },
  },
  navigation: [
    { id: "home", label: "Home", href: "#home" },
    { id: "about", label: "About", href: "#about" },
    { id: "skills", label: "Skills", href: "#skills" },
    { id: "projects", label: "Projects", href: "#projects" },
    { id: "journey", label: "Journey", href: "#journey" },
    { id: "contact", label: "Contact", href: "#contact" },
  ],
  about: {
    id: "about",
    identifier: "01 / ABOUT ME",
    headline: "Curiosity is where it all begins.",
    introduction:
      "I'm Saicharan, someone who enjoys exploring technology, understanding how things work, and turning ideas into meaningful creations.",
    supportingParagraph:
      "I'm fascinated by software development, artificial intelligence, emerging technologies, and the possibilities that emerge when different ideas come together. For me, building something is not just about reaching the final result. It's also about discovering, experimenting, learning, and improving along the way.",
    philosophyWords: ["Explore.", "Learn.", "Experiment.", "Create."],
  },
  sectionFoundations: [
    {
      id: "skills",
      indexLabel: "02",
      title: "Technical Expertise",
      architecturalNote: "Section layout foundation ready for verified technical capabilities.",
    },
    {
      id: "projects",
      indexLabel: "03",
      title: "Selected Projects",
      architecturalNote: "Section layout foundation ready for real project work.",
    },
    {
      id: "journey",
      indexLabel: "04",
      title: "My Journey",
      architecturalNote: "Section layout foundation ready for education and milestones.",
    },
    {
      id: "contact",
      indexLabel: "05",
      title: "Contact",
      architecturalNote: "Section layout foundation ready for direct communication links.",
    },
  ],
  skills: [],
  projects: [],
  education: [],
  experience: [],
  achievements: [],
  contact: {
    socialLinks: [],
  },
};
