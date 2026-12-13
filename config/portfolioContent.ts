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
  | "tools";

export type TechBasis = "core-skill" | "project-usage" | "core-and-project";

export type TechShapeKind =
  | "python-helix"
  | "js-logic-arcs"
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
  | "github-tree"
  | "antigravity-triad";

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
  | "prototype-in-progress"
  | "campus-management-prototype"
  | "planned-research-build";

export interface ProjectItemRecord {
  readonly slug: string;
  readonly title: string;
  readonly status: ProjectBuildStatus;
  readonly statusLabel: string;
  readonly summary: string;
  readonly documentedTechnologies: readonly string[];
  readonly note?: string;
  readonly link?: string;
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

export const PORTFOLIO_CONTENT: PortfolioContentConfig = {
  personal: {
    fullName: "Vaddepally Saicharan",
    displayName: "VADDEPALLY SAICHARAN",
    projectMark: "SAICHARAN",
    roleSummary:
      "Computer Science & Design Student | Aspiring Software Developer | AI & Web Project Builder",
    location: "Hyderabad, Telangana, India",
    githubUrl: "https://github.com/vaddepallysaicharan",
  },
  hero: {
    eyebrow: "Developer Portfolio",
    name: "VADDEPALLY SAICHARAN",
    identity:
      "Computer Science & Design Student | Aspiring Software Developer | AI & Web Project Builder",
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
      "I'm Saicharan, a Computer Science and Design student interested in software development, artificial intelligence, and turning ideas into useful digital products.",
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
        orbitRadius: 0.94,
        orbitSpeed: 0.044,
      },
      {
        id: "frontend",
        filterLabel: "Frontend",
        groupCode: "B",
        title: "Frontend and Web Development",
        orbitRadius: 1.42,
        orbitSpeed: 0.034,
      },
      {
        id: "backend",
        filterLabel: "Backend",
        groupCode: "C",
        title: "Backend Development",
        orbitRadius: 1.88,
        orbitSpeed: 0.027,
      },
      {
        id: "databases",
        filterLabel: "Databases",
        groupCode: "D",
        title: "Databases and Data Platforms",
        orbitRadius: 2.32,
        orbitSpeed: 0.022,
      },
      {
        id: "ai-apis",
        filterLabel: "AI & APIs",
        groupCode: "E",
        title: "Artificial Intelligence and APIs",
        orbitRadius: 2.72,
        orbitSpeed: 0.018,
      },
      {
        id: "tools",
        filterLabel: "Tools",
        groupCode: "F",
        title: "Development Tools",
        orbitRadius: 3.10,
        orbitSpeed: 0.014,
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
        baseAzimuthRad: 0.55,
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
        baseAzimuthRad: 3.69,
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
      // Group F — Development Tools (Orbit 5)
      {
        id: "github",
        name: "GitHub",
        categoryId: "tools",
        categoryLabel: "Development Tools",
        basis: "core-skill",
        basisLabel: "Core Technical Skill",
        shapeKind: "github-tree",
        visualConcept: "Interconnected version-history branches",
        explanation:
          "Version control hosting and repository collaboration platform used to track code iterations and share open experiments.",
        orbitIndex: 5,
        baseAzimuthRad: 0.94,
        orbitEccentricity: 0.06,
        tiltX: -0.08,
        tiltZ: 0.08,
        relatedProjectIds: [],
      },
      {
        id: "antigravity",
        name: "Antigravity",
        categoryId: "tools",
        categoryLabel: "Development Tools",
        basis: "core-skill",
        basisLabel: "Core Technical Skill",
        shapeKind: "antigravity-triad",
        visualConcept: "Coordinated development workflow structures",
        explanation:
          "AI-assisted development environment used step by step while keeping direct focus on architecture, code clarity, and decisions.",
        orbitIndex: 5,
        baseAzimuthRad: 4.08,
        orbitEccentricity: 0.06,
        tiltX: -0.08,
        tiltZ: 0.08,
        relatedProjectIds: [],
      },
    ],
  },
  sectionFoundations: [
    {
      id: "projects",
      indexLabel: "03",
      title: "Selected Projects",
      architecturalNote:
        "Section layout foundation ready for verified prototypes and in-progress builds.",
    },
    {
      id: "journey",
      indexLabel: "04",
      title: "My Journey",
      architecturalNote:
        "Section layout foundation ready for education, coursework, and campus milestones.",
    },
    {
      id: "contact",
      indexLabel: "05",
      title: "Contact",
      architecturalNote:
        "Section layout foundation ready for direct communication links.",
    },
  ],
  skills: [
    {
      category: "Programming Languages",
      basis: "core-skill",
      items: ["Python", "JavaScript"],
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
      category: "Development Tools",
      basis: "core-skill",
      items: ["GitHub", "Antigravity"],
    },
  ],
  projects: [
    {
      slug: "propertyhub",
      title: "PropertyHub",
      status: "prototype",
      statusLabel: "Prototype",
      summary: PROPERTY_HUB_RELATION.description,
      documentedTechnologies: ["Next.js", "TypeScript", "Tailwind CSS", "Turso"],
    },
    {
      slug: "ai-social-os",
      title: "AI Social OS",
      status: "prototype-in-progress",
      statusLabel: "Prototype under development",
      summary: AI_SOCIAL_OS_RELATION.description,
      documentedTechnologies: ["Gemini API", "Tavily", "Supabase"],
      note: "Third-party app integrations and connectivity are currently in progress.",
    },
    {
      slug: "collegiax",
      title: "Collegiax",
      status: "campus-management-prototype",
      statusLabel: "Campus-management prototype",
      summary:
        "A campus-management prototype focused on student and club workflows, events, notices, schedules, collaboration, and campus services.",
      documentedTechnologies: [],
    },
    {
      slug: "renewable-energy-potential-calculator",
      title: "Renewable Energy Potential Calculator",
      status: "prototype",
      statusLabel: "Prototype",
      summary: "A project designed to calculate renewable-energy potential.",
      documentedTechnologies: [],
    },
    {
      slug: "gbm-mri-classification-mini-project",
      title: "GBM MRI Classification Mini-Project",
      status: "planned-research-build",
      statusLabel: "Planned research build",
      summary:
        "A planned Python research build exploring multi-parametric MRI feature fusion and molecular-signature correlations, beginning with dataset auditing and a baseline.",
      documentedTechnologies: ["Python"],
    },
  ],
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
  contact: {
    location: "Hyderabad, Telangana, India",
    socialLinks: [
      {
        platform: "GitHub",
        label: "github.com/vaddepallysaicharan",
        href: "https://github.com/vaddepallysaicharan",
      },
    ],
  },
};
