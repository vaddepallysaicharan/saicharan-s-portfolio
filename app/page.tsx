import { CinematicStage } from "../components/CinematicStage";
import { PORTFOLIO_CONTENT } from "../config/portfolioContent";

export default function Page() {
  const { personal, about, technologyUniverse, projects, education, achievements, contactSection } =
    PORTFOLIO_CONTENT;

  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: personal.fullName,
    description: personal.roleSummary,
    url: process.env.NEXT_PUBLIC_SITE_URL?.trim() || undefined,
    email: `mailto:${contactSection.email}`,
    homeLocation: {
      "@type": "Place",
      name: personal.location,
    },
    alumniOf: {
      "@type": "CollegeOrUniversity",
      name: education[0]?.institution,
    },
    sameAs: [personal.githubUrl, personal.linkedinUrl],
    knowsAbout: technologyUniverse.items.map((item) => item.name),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
      />

      <CinematicStage
        portraitSrc={process.env.PORTRAIT_SRC ?? "/portrait.webp"}
        mindRefSrc={
          process.env.MIND_REF_SRC ?? "/028dc0d8a715ce7272ea22074220b40f.jpg"
        }
        narrationSrc={process.env.NARRATION_SRC ?? "/audio/intro-voiceover.wav"}
      />

      {/* Semantic SSR portfolio summary accessible to search engines before intro completion */}
      <article
        className="seo-ssr-fallback sr-only"
        aria-label="Vaddepally Saicharan Developer Portfolio Overview"
      >
        <h1>{personal.fullName}</h1>
        <p>{personal.roleSummary}</p>
        <p>{about.introduction}</p>
        <p>{about.supportingParagraph}</p>
        <p>{about.approachParagraph}</p>

        <section aria-label="Technologies">
          <h2>{technologyUniverse.heading}</h2>
          <ul>
            {technologyUniverse.items.map((tech) => (
              <li key={tech.id}>
                {tech.name} ({tech.categoryLabel} — {tech.basisLabel}): {tech.explanation}
              </li>
            ))}
          </ul>
        </section>

        <section aria-label="Selected Projects">
          <h2>Selected Projects</h2>
          <ul>
            {projects.map((proj) => (
              <li key={proj.slug}>
                <h3>
                  {proj.title} ({proj.statusLabel})
                </h3>
                <p>{proj.summary}</p>
                {proj.achievement && <p>Achievement: {proj.achievement}</p>}
              </li>
            ))}
          </ul>
        </section>

        <section aria-label="Education and Achievements">
          <h2>Education and Journey</h2>
          {education.map((edu) => (
            <p key={edu.institution}>
              {edu.degree}, {edu.institution} ({edu.currentYear}, expected graduation{" "}
              {edu.expectedGraduation}, reported CGPA {edu.reportedCgpa}, {edu.location}).
            </p>
          ))}
          <ul>
            {achievements.map((ach) => (
              <li key={ach.id}>
                {ach.title} — {ach.context}
                {ach.timeline ? ` (${ach.timeline})` : ""}
                {ach.details ? ` · ${ach.details}` : ""}
              </li>
            ))}
          </ul>
        </section>

        <section aria-label="Contact">
          <h2>Contact</h2>
          <p>
            Email:{" "}
            <a href={`mailto:${contactSection.email}`}>{contactSection.email}</a>
          </p>
          <p>
            LinkedIn: <a href={personal.linkedinUrl}>{personal.linkedinUrl}</a>
          </p>
          <p>
            GitHub: <a href={personal.githubUrl}>{personal.githubUrl}</a>
          </p>
          <p>Location: {personal.location}</p>
        </section>
      </article>
    </>
  );
}
