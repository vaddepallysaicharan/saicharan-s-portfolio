/**
 * Centralized, strongly typed content configuration for the interactive portfolio.
 * Derived strictly from verified personal documents (Saicharan_Personal_Profile.pdf
 * and CV details). Keep academic year, CGPA, and project statuses editable over time.
 * Do not fabricate proficiency percentages, metrics, employers, or unverified awards.
 */

export interface PersonalInfo {
  readonly fullName: string;
  readonly displayName: string;
  readonly projectMark: string;
  readonly roleSummary: string;
  readonly location: string;
  readonly githubUrl: string;
  readonly linkedinUrl: string;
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
  readonly socialProfiles: readonly SocialLinkRecord[];
}

export interface AboutContent {
  readonly id: "about";
  readonly identifier: string;
  readonly headline: string;
  readonly introduction: string;
  readonly supportingParagraph: string;
  readonly approachParagraph: string;
  readonly philosophyWords: readonly string[];
}

export type TechCategoryId =
  | "all"
  | "languages"
  | "frontend"
  | "backend"
  | "databases"
  | "ai-apis"
  | "ai-dev"
  | "automation"
  | "tools";

export type TechBasis = "core-skill" | "project-usage" | "core-and-project";

export type TechShapeKind =
  | "python-helix"
  | "js-logic-arcs"
  | "java-architecture"
  | "html-strata"
  | "css-grid-layers"
  | "nextjs-bridge"
  | "ts-lattice"
  | "tailwind-clusters"
  | "node-hub"
  | "express-routing"
  | "mysql-discs"
  | "mongo-pods"
  | "supabase-tiers"
  | "turso-edge"
  | "gemini-neural"
  | "tavily-branches"
  | "codex-syntax-matrix"
  | "claude-reasoning-web"
  | "antigravity-triad"
  | "n8n-workflow-graph"
  | "github-tree";

export interface TechCategoryMeta {
  readonly id: TechCategoryId;
  readonly filterLabel: string;
  readonly groupCode: string;
  readonly title: string;
  readonly orbitRadius: number;
  readonly orbitSpeed: number;
}

export interface TechProjectRelation {
  readonly projectId: "propertyhub" | "ai-social-os";
  readonly projectName: string;
  readonly statusLabel: string;
  readonly description: string;
  readonly anchorHref: string;
}

export interface TechnologyItem {
  readonly id: string;
  readonly name: string;
  readonly categoryId: Exclude<TechCategoryId, "all">;
  readonly categoryLabel: string;
  readonly basis: TechBasis;
  readonly basisLabel: string;
  readonly shapeKind: TechShapeKind;
  readonly visualConcept: string;
  readonly explanation: string;
  readonly orbitIndex: number;
  readonly baseAzimuthRad: number;
  readonly orbitEccentricity: number;
  readonly tiltX: number;
  readonly tiltZ: number;
  readonly relatedProjectIds: readonly ("propertyhub" | "ai-social-os")[];
}

export interface TechConnectionGroup {
  readonly projectId: "propertyhub" | "ai-social-os";
  readonly projectName: string;
  readonly statusLabel: string;
  readonly description: string;
  readonly technologyIds: readonly string[];
}

export interface TechnologyUniverseContent {
  readonly id: "skills";
  readonly identifier: string;
  readonly heading: string;
  readonly supportingStatement: string;
  readonly overviewHint: string;
  readonly categories: readonly TechCategoryMeta[];
  readonly projectRelations: Record<
    "propertyhub" | "ai-social-os",
    TechProjectRelation
  >;
  readonly connections: readonly TechConnectionGroup[];
  readonly items: readonly TechnologyItem[];
}

export interface NavigationItem {
  readonly id: string;
  readonly label: string;
  readonly href: string;
}

export interface SkillGroupSummary {
  readonly category: string;
  readonly basis: TechBasis;
  readonly items: readonly string[];
}

export type ProjectBuildStatus =
  | "prototype"
  | "in-development"
  | "planned-research";

export type ProjectSculptureKind =
  | "collegiax-campus"
  | "ai-social-workflow"
  | "propertyhub-villa"
  | "renewable-solar-wind"
  | "gbm-mri-cortex";

export interface ProjectAssetBundle {
  readonly assetDirectory: string;
  readonly screenshots?: readonly { readonly src: string; readonly alt: string }[];
  readonly videos?: readonly { readonly src: string; readonly caption: string }[];
  readonly diagrams?: readonly { readonly src: string; readonly alt: string }[];
}

export interface ProjectLinksBundle {
  readonly repositoryUrl?: string;
  readonly liveUrl?: string;
}

export interface ProjectItemRecord {
  readonly indexLabel: string;
  readonly slug: string;
  readonly title: string;
  readonly navLabel: string;
  readonly category: string;
  readonly status: ProjectBuildStatus;
  readonly statusLabel: string;
  readonly achievement?: string;
  readonly sculptureKind: ProjectSculptureKind;
  readonly sculptureCaption: string;
  readonly summary: string;
  readonly problemAddressed: string;
  readonly featuresHeading?: string;
  readonly documentedFeatures: readonly string[];
  readonly documentedTechnologies: readonly string[];
  readonly developmentNote?: string;
  readonly representationNote?: string;
  readonly assets: ProjectAssetBundle;
  readonly links?: ProjectLinksBundle;
}

export interface ProjectExhibitionContent {
  readonly id: "projects";
  readonly identifier: string;
  readonly heading: string;
  readonly supportingStatement: string;
  readonly items: readonly ProjectItemRecord[];
}

export interface EducationEntryRecord {
  readonly institution: string;
  readonly degree: string;
  readonly currentYear: string;
  readonly expectedGraduation: string;
  readonly reportedCgpa: string;
  readonly location: string;
}

export interface ExperienceEntryPlaceholder {
  readonly organization: string;
  readonly role: string;
  readonly period: string;
  readonly highlights: readonly string[];
}

export interface AchievementEntryRecord {
  readonly id: string;
  readonly title: string;
  readonly context: string;
  readonly timeline?: string;
  readonly details?: string;
}

export interface SocialLinkRecord {
  readonly platform: string;
  readonly label: string;
  readonly href: string;
}

export interface ContactConfig {
  readonly location: string;
  readonly email?: string;
  readonly availabilityNote?: string;
  readonly socialLinks: readonly SocialLinkRecord[];
}

export type JourneyFormationKind =
  | "journey-education"
  | "journey-projects"
  | "journey-achievement"
  | "journey-hackathons"
  | "journey-certification"
  | "journey-learning"
  | "journey-future";

export interface JourneyFactItem {
  readonly label: string;
  readonly value: string;
}

export interface JourneyLinkAction {
  readonly label: string;
  readonly href: string;
  readonly projectSlug?: string;
}

export interface JourneyMilestoneRecord {
  readonly indexLabel: string;
  readonly slug: string;
  readonly navLabel: string;
  readonly categoryLabel: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly dateLabel: string;
  readonly isDated: boolean;
  readonly formationKind: JourneyFormationKind;
  readonly sculptureCaption: string;
  readonly paragraphs: readonly string[];
  readonly facts?: readonly JourneyFactItem[];
  readonly referencedProjects?: readonly {
    readonly title: string;
    readonly statusLabel: string;
    readonly slug: string;
  }[];
  readonly actionLink?: JourneyLinkAction;
  readonly certificateAssetDir?: string;
  readonly certificateAssetSrc?: string;
}

export interface JourneySectionContent {
  readonly id: "journey";
  readonly identifier: string;
  readonly heading: string;
  readonly supportingStatement: string;
  readonly chronologyNote: string;
  readonly milestones: readonly JourneyMilestoneRecord[];
}

export interface ContactSectionContent {
  readonly id: "contact";
  readonly identifier: string;
  readonly heading: string;
  readonly supportingStatement: string;
  readonly fullName: string;
  readonly email: string;
  readonly location: string;
  readonly githubUrl: string;
  readonly githubLabel: string;
  readonly linkedinUrl: string;
  readonly linkedinLabel: string;
  readonly optionalSocials: readonly SocialLinkRecord[];
  readonly closingStatement: string;
  readonly copyrightName: string;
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
  readonly technologyUniverse: TechnologyUniverseContent;
  readonly projectExhibition: ProjectExhibitionContent;
  readonly journeySection: JourneySectionContent;
  readonly contactSection: ContactSectionContent;
  readonly navigation: readonly NavigationItem[];
  readonly sectionFoundations: readonly SectionFoundationConfig[];
  readonly skills: readonly SkillGroupSummary[];
  readonly projects: readonly ProjectItemRecord[];
  readonly education: readonly EducationEntryRecord[];
  readonly experience: readonly ExperienceEntryPlaceholder[];
  readonly achievements: readonly AchievementEntryRecord[];
  readonly contact: ContactConfig;
}

const PROPERTY_HUB_RELATION: TechProjectRelation = {
  projectId: "propertyhub",
  projectName: "PropertyHub",
  statusLabel: "Prototype",
  description:
    "A property-listing portal prototype featuring property discovery, filtering, owner-side listing management, enquiry workflows and a photo-based property showcase video feature.",
  anchorHref: "#projects",
};

const AI_SOCIAL_OS_RELATION: TechProjectRelation = {
  projectId: "ai-social-os",
  projectName: "AI Social OS",
  statusLabel: "Prototype under development (third-party integrations in progress)",
  description:
    "An AI-assisted social media workflow prototype that researches topics, supports content generation and uses an approval-based publishing process. Third-party app integrations and connectivity are currently in progress.",
  anchorHref: "#projects",
};

const VERIFIED_PROJECTS: readonly ProjectItemRecord[] = [
  {
    indexLabel: "01",
    slug: "collegiax",
    title: "Collegiax",
    navLabel: "Collegiax",
    category: "Campus Technology",
    status: "prototype",
    statusLabel: "Prototype",
    achievement: "First Place — Campus Project Expo",
    sculptureKind: "collegiax-campus",
    sculptureCaption: "Connected digital campus ecosystem",
    summary:
      "A campus-management platform prototype designed to improve student and club-lead workflows, campus communication, and event-related activities.",
    problemAddressed:
      "Fragmented communication between student profiles, club leads, campus notices, schedules, and event registrations across college activities.",
    featuresHeading: "Documented Features",
    documentedFeatures: [
      "Student profiles",
      "Club management",
      "Event management",
      "Event registrations",
      "Campus communication",
      "Notices and schedules",
      "Collaboration and campus services",
    ],
    documentedTechnologies: [],
    assets: {
      assetDirectory: "/projects/collegiax",
    },
  },
  {
    indexLabel: "02",
    slug: "ai-social-os",
    title: "AI Social OS",
    navLabel: "AI Social OS",
    category: "Artificial Intelligence / Workflow Automation",
    status: "in-development",
    statusLabel: "In Development",
    sculptureKind: "ai-social-workflow",
    sculptureCaption: "Research-to-approval AI publishing pipeline",
    summary:
      "An AI-assisted social media workflow prototype designed to research topics, prepare content and support an approval-based publishing process.",
    problemAddressed:
      "Connecting grounded topic research, content drafting, visual preparation, and explicit human review before content is approved for publishing.",
    featuresHeading: "Documented Capabilities",
    documentedFeatures: [
      "Topic research",
      "AI-assisted social content generation",
      "Visual content preparation",
      "Approval-based publishing workflow",
    ],
    documentedTechnologies: ["Gemini API", "Tavily", "Supabase"],
    developmentNote:
      "Third-party app integrations and connectivity are currently in progress.",
    assets: {
      assetDirectory: "/projects/ai-social-os",
    },
  },
  {
    indexLabel: "03",
    slug: "propertyhub",
    title: "PropertyHub",
    navLabel: "PropertyHub",
    category: "Web Development / Property Technology",
    status: "prototype",
    statusLabel: "Prototype",
    sculptureKind: "propertyhub-villa",
    sculptureCaption: "Architectural residential point-cloud visualization",
    summary:
      "A property-listing portal prototype designed to connect property owners and seekers through discovery, filtering, listing management and enquiry workflows.",
    problemAddressed:
      "Connecting property seekers and owners cleanly through filtered listing discovery, owner listing management, and structured property enquiry flows.",
    featuresHeading: "Documented Features",
    documentedFeatures: [
      "Property discovery",
      "Property filtering",
      "Owner-side listing management",
      "Property enquiries",
      "Photo-based property showcase video feature",
    ],
    documentedTechnologies: ["Next.js", "TypeScript", "Tailwind CSS", "Turso"],
    assets: {
      assetDirectory: "/projects/propertyhub",
    },
  },
  {
    indexLabel: "04",
    slug: "renewable-energy-potential-calculator",
    title: "Renewable Energy Potential Calculator",
    navLabel: "Renewable Energy Calculator",
    category: "Sustainability / Practical Computing",
    status: "prototype",
    statusLabel: "Prototype",
    sculptureKind: "renewable-solar-wind",
    sculptureCaption: "Artistic solar & wind domain installation",
    summary: "A project designed to calculate renewable-energy potential.",
    problemAddressed:
      "Providing a practical software approach to estimating renewable-energy potential.",
    documentedFeatures: [],
    documentedTechnologies: [],
    representationNote:
      "Visual sculpture represents the renewable-energy domain artistically and does not assert unconfirmed calculation methodologies or energy sources.",
    assets: {
      assetDirectory: "/projects/renewable-energy-potential-calculator",
    },
  },
  {
    indexLabel: "05",
    slug: "gbm-mri-classification-mini-project",
    title: "GBM MRI Classification Mini-Project",
    navLabel: "GBM MRI Classification",
    category: "Artificial Intelligence / Medical Imaging Research",
    status: "planned-research",
    statusLabel: "Planned Research",
    sculptureKind: "gbm-mri-cortex",
    sculptureCaption: "Abstract multi-slice cerebral imaging formation",
    summary:
      "A planned Python research project exploring multi-parametric MRI feature fusion and molecular-signature correlations, beginning with dataset auditing and baseline development.",
    problemAddressed:
      "Planning disciplined dataset auditing and a reproducible baseline to study multi-parametric MRI feature fusion and molecular-signature correlations.",
    featuresHeading: "Research Direction",
    documentedFeatures: [
      "Dataset auditing",
      "Multi-parametric MRI exploration",
      "Feature fusion",
      "Baseline classification development",
      "Exploration of molecular-signature correlations",
    ],
    documentedTechnologies: ["Python"],
    representationNote:
      "Planned research build only — no trained model, clinical validation, or research findings exist yet. Abstract visual representation only.",
    assets: {
      assetDirectory: "/projects/gbm-mri-classification-mini-project",
    },
  },
];

export const PORTFOLIO_CONTENT: PortfolioContentConfig = {
  personal: {
    fullName: "Vaddepally Saicharan",
    displayName: "VADDEPALLY SAICHARAN",
    projectMark: "SAICHARAN",
    roleSummary:
      "Computer Science & Data Science Student | Aspiring Software Developer | AI & Web Project Builder",
    location: "Hyderabad, Telangana, India",
    githubUrl: "https://github.com/vaddepallysaicharan",
    linkedinUrl: "https://www.linkedin.com/in/saicharan-vaddepally-1a0a0739a/",
  },
  hero: {
    eyebrow: "Developer Portfolio",
    name: "VADDEPALLY SAICHARAN",
    identity:
      "Computer Science & Data Science Student | Aspiring Software Developer | AI & Web Project Builder",
    statement:
      "Exploring technology, connecting ideas, and building practical digital products from Hyderabad, India.",
    primaryAction: {
      label: "Explore My Work",
      href: "#projects",
    },
    secondaryAction: {
      label: "Get in Touch",
      href: "#contact",
    },
    socialProfiles: [
      {
        platform: "LinkedIn",
        label: "LinkedIn",
        href: "https://www.linkedin.com/in/saicharan-vaddepally-1a0a0739a/",
      },
      {
        platform: "GitHub",
        label: "GitHub",
        href: "https://github.com/vaddepallysaicharan",
      },
    ],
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
      "I'm Saicharan, a Computer Science and Data Science student interested in software development, artificial intelligence, and turning ideas into useful digital products.",
    supportingParagraph:
      "I learn by building, experimenting, testing, and improving. My projects explore web applications, AI-assisted workflows, campus technology, and renewable-energy estimation.",
    approachParagraph:
      "I'm interested in understanding not just what technology can do, but how it works, why it works, and how it can be used to solve practical problems.",
    philosophyWords: ["Explore.", "Learn.", "Experiment.", "Create."],
  },
  technologyUniverse: {
    id: "skills",
    identifier: "02 / TECHNOLOGIES",
    heading: "My Technology Universe",
    supportingStatement: "The technologies I explore, learn, and build with.",
    overviewHint:
      "Select any orbital formation to examine its role, foundation, and documented project connections.",
    categories: [
      {
        id: "all",
        filterLabel: "All",
        groupCode: "ALL",
        title: "Complete Universe",
        orbitRadius: 0,
        orbitSpeed: 0,
      },
      {
        id: "languages",
        filterLabel: "Languages",
        groupCode: "A",
        title: "Programming Languages",
        orbitRadius: 0.86,
        orbitSpeed: 0.044,
      },
      {
        id: "frontend",
        filterLabel: "Frontend",
        groupCode: "B",
        title: "Frontend and Web Development",
        orbitRadius: 1.28,
        orbitSpeed: 0.034,
      },
      {
        id: "backend",
        filterLabel: "Backend",
        groupCode: "C",
        title: "Backend Development",
        orbitRadius: 1.66,
        orbitSpeed: 0.027,
      },
      {
        id: "databases",
        filterLabel: "Databases",
        groupCode: "D",
        title: "Databases and Data Platforms",
        orbitRadius: 2.04,
        orbitSpeed: 0.022,
      },
      {
        id: "ai-apis",
        filterLabel: "AI & APIs",
        groupCode: "E",
        title: "Artificial Intelligence and APIs",
        orbitRadius: 2.40,
        orbitSpeed: 0.018,
      },
      {
        id: "ai-dev",
        filterLabel: "AI Dev",
        groupCode: "F",
        title: "AI-Assisted Development",
        orbitRadius: 2.74,
        orbitSpeed: 0.015,
      },
      {
        id: "automation",
        filterLabel: "Automation",
        groupCode: "G",
        title: "Workflow Automation",
        orbitRadius: 3.05,
        orbitSpeed: 0.013,
      },
      {
        id: "tools",
        filterLabel: "Tools",
        groupCode: "H",
        title: "Development and Collaboration",
        orbitRadius: 3.34,
        orbitSpeed: 0.011,
      },
    ],
    projectRelations: {
      propertyhub: PROPERTY_HUB_RELATION,
      "ai-social-os": AI_SOCIAL_OS_RELATION,
    },
    connections: [
      {
        projectId: "propertyhub",
        projectName: "PropertyHub",
        statusLabel: PROPERTY_HUB_RELATION.statusLabel,
        description: PROPERTY_HUB_RELATION.description,
        technologyIds: ["nextjs", "typescript", "tailwind-css", "turso"],
      },
      {
        projectId: "ai-social-os",
        projectName: "AI Social OS",
        statusLabel: AI_SOCIAL_OS_RELATION.statusLabel,
        description: AI_SOCIAL_OS_RELATION.description,
        technologyIds: ["gemini-api", "tavily", "supabase"],
      },
    ],
    items: [
      // Group A — Programming Languages (Orbit 0)
      {
        id: "python",
        name: "Python",
        categoryId: "languages",
        categoryLabel: "Programming Languages",
        basis: "core-skill",
        basisLabel: "Core Technical Skill",
        shapeKind: "python-helix",
        visualConcept: "Interwoven dual particle streams",
        explanation:
          "General-purpose programming language in my core toolkit for problem solving, scripting, and planned machine learning research workflows.",
        orbitIndex: 0,
        baseAzimuthRad: 0.45,
        orbitEccentricity: 0.05,
        tiltX: 0.08,
        tiltZ: -0.05,
        relatedProjectIds: [],
      },
      {
        id: "javascript",
        name: "JavaScript",
        categoryId: "languages",
        categoryLabel: "Programming Languages",
        basis: "core-skill",
        basisLabel: "Core Technical Skill",
        shapeKind: "js-logic-arcs",
        visualConcept: "Interconnected dynamic logic pathways",
        explanation:
          "Primary language for interactive browser behavior, asynchronous workflows, and full-stack web application development.",
        orbitIndex: 0,
        baseAzimuthRad: 2.54,
        orbitEccentricity: 0.05,
        tiltX: 0.08,
        tiltZ: -0.05,
        relatedProjectIds: [],
      },
      {
        id: "java",
        name: "Java",
        categoryId: "languages",
        categoryLabel: "Programming Languages",
        basis: "core-skill",
        basisLabel: "Core Technical Skill",
        shapeKind: "java-architecture",
        visualConcept: "Layered object-oriented class hierarchies",
        explanation:
          "Object-oriented programming language explored as part of my structured software development and computer science fundamentals.",
        orbitIndex: 0,
        baseAzimuthRad: 4.64,
        orbitEccentricity: 0.05,
        tiltX: 0.08,
        tiltZ: -0.05,
        relatedProjectIds: [],
      },
      // Group B — Frontend and Web Development (Orbit 1)
      {
        id: "html",
        name: "HTML",
        categoryId: "frontend",
        categoryLabel: "Frontend and Web Development",
        basis: "core-skill",
        basisLabel: "Core Technical Skill",
        shapeKind: "html-strata",
        visualConcept: "Layered semantic document structure",
        explanation:
          "Semantic markup foundation used to structure web content cleanly for browsers, accessibility, and screen readers.",
        orbitIndex: 1,
        baseAzimuthRad: 0.28,
        orbitEccentricity: 0.07,
        tiltX: -0.09,
        tiltZ: 0.06,
        relatedProjectIds: [],
      },
      {
        id: "css",
        name: "CSS",
        categoryId: "frontend",
        categoryLabel: "Frontend and Web Development",
        basis: "core-skill",
        basisLabel: "Core Technical Skill",
        shapeKind: "css-grid-layers",
        visualConcept: "Refined spatial grids and styling layers",
        explanation:
          "Cascading layout and styling language used for responsive composition, typography hierarchy, and restrained motion.",
        orbitIndex: 1,
        baseAzimuthRad: 1.54,
        orbitEccentricity: 0.07,
        tiltX: -0.09,
        tiltZ: 0.06,
        relatedProjectIds: [],
      },
      {
        id: "nextjs",
        name: "Next.js",
        categoryId: "frontend",
        categoryLabel: "Frontend and Web Development",
        basis: "project-usage",
        basisLabel: "Documented Project Usage",
        shapeKind: "nextjs-bridge",
        visualConcept: "Interconnected application framework rings",
        explanation:
          "React full-stack web framework used in PropertyHub for structured routing, portal views, and interactive listing workflows.",
        orbitIndex: 1,
        baseAzimuthRad: 2.79,
        orbitEccentricity: 0.07,
        tiltX: -0.09,
        tiltZ: 0.06,
        relatedProjectIds: ["propertyhub"],
      },
      {
        id: "typescript",
        name: "TypeScript",
        categoryId: "frontend",
        categoryLabel: "Frontend and Web Development",
        basis: "project-usage",
        basisLabel: "Documented Project Usage",
        shapeKind: "ts-lattice",
        visualConcept: "Structured, precisely aligned particle pathways",
        explanation:
          "Statically typed superset of JavaScript applied in PropertyHub to define predictable data models across discovery and enquiry flows.",
        orbitIndex: 1,
        baseAzimuthRad: 4.05,
        orbitEccentricity: 0.07,
        tiltX: -0.09,
        tiltZ: 0.06,
        relatedProjectIds: ["propertyhub"],
      },
      {
        id: "tailwind-css",
        name: "Tailwind CSS",
        categoryId: "frontend",
        categoryLabel: "Frontend and Web Development",
        basis: "project-usage",
        basisLabel: "Documented Project Usage",
        shapeKind: "tailwind-clusters",
        visualConcept: "Modular visual composition clusters",
        explanation:
          "Utility-first CSS framework used in PropertyHub to compose responsive interface screens and filtering layouts consistently.",
        orbitIndex: 1,
        baseAzimuthRad: 5.31,
        orbitEccentricity: 0.07,
        tiltX: -0.09,
        tiltZ: 0.06,
        relatedProjectIds: ["propertyhub"],
      },
      // Group C — Backend Development (Orbit 2)
      {
        id: "node-js",
        name: "Node.js",
        categoryId: "backend",
        categoryLabel: "Backend Development",
        basis: "core-skill",
        basisLabel: "Core Technical Skill",
        shapeKind: "node-hub",
        visualConcept: "Distributed backend network hub",
        explanation:
          "Server-side JavaScript runtime in my core stack for executing backend application logic, APIs, and local development tooling.",
        orbitIndex: 2,
        baseAzimuthRad: 1.05,
        orbitEccentricity: 0.08,
        tiltX: 0.11,
        tiltZ: 0.04,
        relatedProjectIds: [],
      },
      {
        id: "express-js",
        name: "Express.js",
        categoryId: "backend",
        categoryLabel: "Backend Development",
        basis: "core-skill",
        basisLabel: "Core Technical Skill",
        shapeKind: "express-routing",
        visualConcept: "Streamlined request-routing pathways",
        explanation:
          "Lightweight Node.js web framework used in backend exploration for structuring HTTP routes, middleware, and REST endpoints.",
        orbitIndex: 2,
        baseAzimuthRad: 4.19,
        orbitEccentricity: 0.08,
        tiltX: 0.11,
        tiltZ: 0.04,
        relatedProjectIds: [],
      },
      // Group D — Databases and Data Platforms (Orbit 3)
      {
        id: "mysql",
        name: "MySQL",
        categoryId: "databases",
        categoryLabel: "Databases and Data Platforms",
        basis: "core-skill",
        basisLabel: "Core Technical Skill",
        shapeKind: "mysql-discs",
        visualConcept: "Organized relational data layers",
        explanation:
          "Structured relational database management system in my core skillset for tabular schemas, joins, and persistent queries.",
        orbitIndex: 3,
        baseAzimuthRad: 0.72,
        orbitEccentricity: 0.09,
        tiltX: -0.07,
        tiltZ: -0.09,
        relatedProjectIds: [],
      },
      {
        id: "mongodb",
        name: "MongoDB",
        categoryId: "databases",
        categoryLabel: "Databases and Data Platforms",
        basis: "core-skill",
        basisLabel: "Core Technical Skill",
        shapeKind: "mongo-pods",
        visualConcept: "Interconnected document clusters",
        explanation:
          "Document-oriented database in my core technical stack for storing flexible JSON-like application records.",
        orbitIndex: 3,
        baseAzimuthRad: 2.29,
        orbitEccentricity: 0.09,
        tiltX: -0.07,
        tiltZ: -0.09,
        relatedProjectIds: [],
      },
      {
        id: "supabase",
        name: "Supabase",
        categoryId: "databases",
        categoryLabel: "Databases and Data Platforms",
        basis: "project-usage",
        basisLabel: "Documented Project Usage",
        shapeKind: "supabase-tiers",
        visualConcept: "Layered backend data infrastructure",
        explanation:
          "Backend data and Postgres platform utilized in the AI Social OS prototype to store content workflows and approval states.",
        orbitIndex: 3,
        baseAzimuthRad: 3.86,
        orbitEccentricity: 0.09,
        tiltX: -0.07,
        tiltZ: -0.09,
        relatedProjectIds: ["ai-social-os"],
      },
      {
        id: "turso",
        name: "Turso",
        categoryId: "databases",
        categoryLabel: "Databases and Data Platforms",
        basis: "project-usage",
        basisLabel: "Documented Project Usage",
        shapeKind: "turso-edge",
        visualConcept: "Compact distributed database formation",
        explanation:
          "Lightweight edge-ready libSQL database used in the PropertyHub prototype for storing listings and enquiry data.",
        orbitIndex: 3,
        baseAzimuthRad: 5.43,
        orbitEccentricity: 0.09,
        tiltX: -0.07,
        tiltZ: -0.09,
        relatedProjectIds: ["propertyhub"],
      },
      // Group E — Artificial Intelligence and APIs (Orbit 4)
      {
        id: "gemini-api",
        name: "Gemini API",
        categoryId: "ai-apis",
        categoryLabel: "Artificial Intelligence and APIs",
        basis: "core-and-project",
        basisLabel: "Core Technical Skill & Documented Project Usage",
        shapeKind: "gemini-neural",
        visualConcept: "Neural intelligence formation",
        explanation:
          "Generative AI API used in AI Social OS to assist topic synthesis, draft preparation, and structured content workflows.",
        orbitIndex: 4,
        baseAzimuthRad: 2.02,
        orbitEccentricity: 0.08,
        tiltX: 0.09,
        tiltZ: 0.07,
        relatedProjectIds: ["ai-social-os"],
      },
      {
        id: "tavily",
        name: "Tavily",
        categoryId: "ai-apis",
        categoryLabel: "Artificial Intelligence and APIs",
        basis: "project-usage",
        basisLabel: "Documented Project Usage",
        shapeKind: "tavily-branches",
        visualConcept: "Branching information discovery network",
        explanation:
          "AI-oriented web search API explored inside AI Social OS to retrieve context and ground topic research before drafting posts.",
        orbitIndex: 4,
        baseAzimuthRad: 5.16,
        orbitEccentricity: 0.08,
        tiltX: 0.09,
        tiltZ: 0.07,
        relatedProjectIds: ["ai-social-os"],
      },
      // Group F — AI-Assisted Development (Orbit 5)
      {
        id: "openai-codex",
        name: "OpenAI Codex",
        categoryId: "ai-dev",
        categoryLabel: "AI-Assisted Development",
        basis: "core-skill",
        basisLabel: "AI-Assisted Development Toolset",
        shapeKind: "codex-syntax-matrix",
        visualConcept: "Synchronized code-generation syntax matrix",
        explanation:
          "AI-assisted coding environment explored to understand code generation, architectural decomposition, and interactive software iteration.",
        orbitIndex: 5,
        baseAzimuthRad: 0.68,
        orbitEccentricity: 0.06,
        tiltX: -0.08,
        tiltZ: 0.07,
        relatedProjectIds: [],
      },
      {
        id: "claude",
        name: "Claude",
        categoryId: "ai-dev",
        categoryLabel: "AI-Assisted Development",
        basis: "core-skill",
        basisLabel: "AI-Assisted Development Toolset",
        shapeKind: "claude-reasoning-web",
        visualConcept: "Interconnected reasoning and problem-solving web",
        explanation:
          "AI assistant explored for technical reasoning, problem breakdown, architectural reflection, and code comprehension workflows.",
        orbitIndex: 5,
        baseAzimuthRad: 2.77,
        orbitEccentricity: 0.06,
        tiltX: -0.08,
        tiltZ: 0.07,
        relatedProjectIds: [],
      },
      {
        id: "antigravity",
        name: "Antigravity",
        categoryId: "ai-dev",
        categoryLabel: "AI-Assisted Development",
        basis: "core-skill",
        basisLabel: "AI-Assisted Development Toolset",
        shapeKind: "antigravity-triad",
        visualConcept: "Coordinated development workflow structures",
        explanation:
          "AI-assisted development environment used step by step while keeping direct focus on architecture, code clarity, and decisions.",
        orbitIndex: 5,
        baseAzimuthRad: 4.86,
        orbitEccentricity: 0.06,
        tiltX: -0.08,
        tiltZ: 0.07,
        relatedProjectIds: [],
      },
      // Group G — Workflow Automation (Orbit 6)
      {
        id: "n8n",
        name: "n8n",
        categoryId: "automation",
        categoryLabel: "Workflow Automation",
        basis: "core-skill",
        basisLabel: "Workflow Automation Toolset",
        shapeKind: "n8n-workflow-graph",
        visualConcept: "Multi-node branching automation pipelines",
        explanation:
          "Visual workflow automation toolset explored to design multi-step triggers, API integrations, and branching event pipelines.",
        orbitIndex: 6,
        baseAzimuthRad: 1.92,
        orbitEccentricity: 0.05,
        tiltX: 0.06,
        tiltZ: -0.07,
        relatedProjectIds: [],
      },
      // Group H — Development and Collaboration (Orbit 7)
      {
        id: "github",
        name: "GitHub",
        categoryId: "tools",
        categoryLabel: "Development and Collaboration",
        basis: "core-skill",
        basisLabel: "Core Technical Skill",
        shapeKind: "github-tree",
        visualConcept: "Interconnected version-history branches",
        explanation:
          "Version control hosting and repository collaboration platform used to track code iterations and share open experiments.",
        orbitIndex: 7,
        baseAzimuthRad: 4.45,
        orbitEccentricity: 0.04,
        tiltX: -0.05,
        tiltZ: 0.06,
        relatedProjectIds: [],
      },
    ],
  },
  sectionFoundations: [],
  skills: [
    {
      category: "Programming Languages",
      basis: "core-skill",
      items: ["Python", "JavaScript", "Java"],
    },
    {
      category: "Frontend and Web Development",
      basis: "core-and-project",
      items: ["HTML", "CSS", "Next.js", "TypeScript", "Tailwind CSS"],
    },
    {
      category: "Backend Development",
      basis: "core-skill",
      items: ["Node.js", "Express.js"],
    },
    {
      category: "Databases and Data Platforms",
      basis: "core-and-project",
      items: ["MySQL", "MongoDB", "Supabase", "Turso"],
    },
    {
      category: "Artificial Intelligence and APIs",
      basis: "core-and-project",
      items: ["Gemini API", "Tavily"],
    },
    {
      category: "AI-Assisted Development",
      basis: "core-skill",
      items: ["OpenAI Codex", "Claude", "Antigravity"],
    },
    {
      category: "Workflow Automation",
      basis: "core-skill",
      items: ["n8n"],
    },
    {
      category: "Development and Collaboration",
      basis: "core-skill",
      items: ["GitHub"],
    },
  ],
  projectExhibition: {
    id: "projects",
    identifier: "03 / SELECTED PROJECTS",
    heading: "From Ideas to Reality.",
    supportingStatement:
      "A collection of experiments, ideas and projects that reflect my curiosity and approach to building with technology.",
    items: VERIFIED_PROJECTS,
  },
  journeySection: {
    id: "journey",
    identifier: "04 / MY JOURNEY",
    heading: "Always evolving.",
    supportingStatement:
      "Every experience is an opportunity to learn, experiment and become better at what I do.",
    chronologyNote:
      "Organized by learning and growth milestones; undated experiences intentionally omit unconfirmed dates.",
    milestones: [
      {
        indexLabel: "01",
        slug: "education",
        navLabel: "Education",
        categoryLabel: "Education",
        title: "Bachelor of Technology — Computer Science and Design",
        subtitle: "Malla Reddy Vishwavidyapeeth (Technical Campus)",
        dateLabel: "Expected graduation: 2029",
        isDated: true,
        formationKind: "journey-education",
        sculptureCaption: "Layered academic foundation & knowledge arches",
        paragraphs: [
          "Currently in my second year of undergraduate studies in Computer Science and Design, developing a structured foundation across software engineering, computational thinking, and human-centered design.",
        ],
        facts: [
          {
            label: "Institution",
            value: "Malla Reddy Vishwavidyapeeth (Technical Campus)",
          },
          {
            label: "Degree",
            value: "Bachelor of Technology — Computer Science and Design",
          },
          { label: "Academic Year", value: "Second Year (as reported)" },
          { label: "Expected Graduation", value: "2029" },
          { label: "Reported CGPA", value: "8.35 / 10" },
          { label: "Location", value: "Hyderabad, Telangana, India" },
        ],
      },
      {
        indexLabel: "02",
        slug: "practical-development",
        navLabel: "Learning by Building",
        categoryLabel: "Practical Project Development",
        title: "Learning by Building",
        dateLabel: "Date not specified (ongoing practice)",
        isDated: false,
        formationKind: "journey-projects",
        sculptureCaption: "Evolving technical prototype architecture",
        paragraphs: [
          "I learn by transforming ideas into experiments and practical project prototypes, exploring different technologies and improving through hands-on experience.",
        ],
        referencedProjects: [
          { title: "Collegiax", statusLabel: "Prototype", slug: "collegiax" },
          {
            title: "AI Social OS",
            statusLabel: "In Development",
            slug: "ai-social-os",
          },
          {
            title: "PropertyHub",
            statusLabel: "Prototype",
            slug: "propertyhub",
          },
          {
            title: "Renewable Energy Potential Calculator",
            statusLabel: "Prototype",
            slug: "renewable-energy-potential-calculator",
          },
          {
            title: "GBM MRI Classification Mini-Project",
            statusLabel: "Planned Research",
            slug: "gbm-mri-classification-mini-project",
          },
        ],
        actionLink: {
          label: "Explore Selected Projects →",
          href: "#projects",
        },
      },
      {
        indexLabel: "03",
        slug: "featured-achievement",
        navLabel: "Campus Expo Award",
        categoryLabel: "Featured Achievement",
        title: "First Place — Campus Project Expo",
        subtitle: "Collegiax — Campus Management Platform",
        dateLabel: "Date not documented in source profile",
        isDated: false,
        formationKind: "journey-achievement",
        sculptureCaption: "Ascending milestone achievement monument",
        paragraphs: [
          "Received first place at a campus project expo for the Collegiax project, as reported in the supplied personal documents.",
        ],
        facts: [
          { label: "Recognition", value: "First Place — Campus Project Expo" },
          { label: "Project", value: "Collegiax — Campus Management Platform" },
          { label: "Status", value: "Prototype" },
        ],
        actionLink: {
          label: "View Collegiax in Projects →",
          href: "#projects",
          projectSlug: "collegiax",
        },
      },
      {
        indexLabel: "04",
        slug: "hackathons",
        navLabel: "Hackathons",
        categoryLabel: "Hackathon Participation",
        title: "Hackathon Participation",
        dateLabel: "Dates not cataloged in source records",
        isDated: false,
        formationKind: "journey-hackathons",
        sculptureCaption: "Collaborative multi-cluster ideation network",
        paragraphs: [
          "Participated in multiple hackathons while exploring technology, practical problem-solving and project development.",
        ],
      },
      {
        indexLabel: "05",
        slug: "nptel-certification",
        navLabel: "NPTEL Certification",
        categoryLabel: "Certification",
        title: "Employment Communication — A Lab-based Course",
        subtitle: "NPTEL Certification",
        dateLabel: "January–March 2026",
        isDated: true,
        formationKind: "journey-certification",
        sculptureCaption: "Layered structured coursework & certification form",
        paragraphs: [
          "Completed an eight-week lab-based certification program through NPTEL focused on structured written and spoken workplace communication.",
        ],
        facts: [
          { label: "Course", value: "Employment Communication — A Lab-based Course" },
          { label: "Provider", value: "NPTEL" },
          { label: "Duration", value: "8 weeks" },
          { label: "Course Period", value: "January–March 2026" },
          { label: "Reported Score", value: "62%" },
        ],
        certificateAssetDir: "/certificates",
      },
      {
        indexLabel: "06",
        slug: "continuous-learning",
        navLabel: "Continuous Learning",
        categoryLabel: "Continuous Learning",
        title: "Step-by-Step Understanding",
        dateLabel: "Ongoing approach (undated)",
        isDated: false,
        formationKind: "journey-learning",
        sculptureCaption: "Expanding harmonic spiral of inquiry",
        paragraphs: [
          "I believe learning is a continuous process. I enjoy understanding technologies step by step, experimenting with new ideas, and applying what I learn through practical projects.",
          "I'm interested in understanding the architecture, code and decisions behind the tools I use, including AI-assisted development workflows.",
        ],
      },
      {
        indexLabel: "07",
        slug: "future-direction",
        navLabel: "Future Direction",
        categoryLabel: "Future Direction",
        title: "The journey continues.",
        dateLabel: "Expected graduation: 2029",
        isDated: true,
        formationKind: "journey-future",
        sculptureCaption: "Open forward-moving frontier pathway",
        paragraphs: [
          "Continuing to explore software development, artificial intelligence and meaningful digital products.",
        ],
        facts: [{ label: "Expected Graduation", value: "2029" }],
      },
    ],
  },
  projects: VERIFIED_PROJECTS,
  education: [
    {
      institution: "Malla Reddy Vishwavidyapeeth (Technical Campus)",
      degree: "B.Tech — Computer Science and Design",
      currentYear: "Second Year",
      expectedGraduation: "2029",
      reportedCgpa: "8.35 / 10",
      location: "Hyderabad, Telangana, India",
    },
  ],
  experience: [],
  achievements: [
    {
      id: "collegiax-expo",
      title: "Collegiax — First place at a campus project expo",
      context: "Reported campus project expo recognition for the Collegiax prototype.",
    },
    {
      id: "hackathons",
      title: "Participation in multiple hackathons",
      context: "Collaborative rapid prototyping and practical problem exploration.",
    },
    {
      id: "nptel-employment-communication",
      title: "NPTEL Employment Communication — A Lab-based Course",
      context: "Completed 8-week certification course",
      timeline: "January–March 2026",
      details: "Result: 62%",
    },
  ],
  contactSection: {
    id: "contact",
    identifier: "05 / LET'S CONNECT",
    heading: "Great things begin with a conversation.",
    supportingStatement:
      "Ideas, opportunities, collaborations, or simply a conversation about technology — I'd love to hear from you.",
    fullName: "Vaddepally Saicharan",
    email: "vaddepallysaicharan938@gmail.com",
    location: "Hyderabad, Telangana, India",
    githubUrl: "https://github.com/vaddepallysaicharan",
    githubLabel: "github.com/vaddepallysaicharan",
    linkedinUrl: "https://www.linkedin.com/in/saicharan-vaddepally-1a0a0739a/",
    linkedinLabel: "linkedin.com/in/saicharan-vaddepally-1a0a0739a",
    optionalSocials: [],
    closingStatement: "Always curious. Always creating.",
    copyrightName: "Vaddepally Saicharan",
  },
  contact: {
    location: "Hyderabad, Telangana, India",
    email: "vaddepallysaicharan938@gmail.com",
    socialLinks: [
      {
        platform: "LinkedIn",
        label: "linkedin.com/in/saicharan-vaddepally-1a0a0739a",
        href: "https://www.linkedin.com/in/saicharan-vaddepally-1a0a0739a/",
      },
      {
        platform: "GitHub",
        label: "github.com/vaddepallysaicharan",
        href: "https://github.com/vaddepallysaicharan",
      },
    ],
  },
};
