import { ProjectRow } from "@/components/projects/ProjectRow";
import { ProjectRowSkeleton } from "@/components/projects/ProjectRowSkeleton";
import type { ProjectSummary } from "@/types/projects";

const projects: ProjectSummary[] = [
  {
    slug: "core-platform",
    title:
      "CoRE Platform: A Long Project Title That Wraps Without Pushing Controls Offscreen",
    summary:
      "A collaborative platform for discovering projects and connecting the CoRE community.",
    coverUrl:
      "https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=600&q=80",
    domain: "Web Engineering",
    status: "in_progress",
    technologies: [
      "Next.js",
      "TypeScript",
      "React",
      "Tailwind CSS",
      "PostgreSQL",
      "Prisma",
      "Vitest",
      "Vercel",
    ],
    lead: { name: "Aarav Kulkarni" },
    liveUrl: "https://corevcet.ac.in",
    repoUrl: "https://github.com/core-vcet/Core-Web",
    hasSpecs: true,
  },
  {
    slug: "lab-notes",
    title: "Lab Notes",
    summary: "A small project without a cover or external links.",
    domain: "Developer Tools",
    status: "archived",
    technologies: ["Python"],
  },
];

function openSpecs(slug: string) {
  console.info(`Open project specs: ${slug}`);
}

export function ProjectRowSection() {
  return (
    <section className="space-y-6" id="project-row">
      <div>
        <h2 className="text-xl font-semibold text-fg">ProjectRow</h2>
        <p className="mt-1 text-sm text-fg3">
          Compact divided project rows with a responsive thumbnail, status,
          technology chips, optional links, and loading state.
        </p>
      </div>

      <div className="space-y-5 rounded-xl border border-line-strong bg-card p-5">
        <div>
          <h3 className="mb-2 text-lg font-medium text-fg">
            Cover, links, long title, and 8 technologies
          </h3>
          <ProjectRow project={projects[0]} onOpenSpecs={openSpecs} />
        </div>

        <div>
          <h3 className="mb-2 text-lg font-medium text-fg">
            No cover or optional links/specs
          </h3>
          <ProjectRow project={projects[1]} onOpenSpecs={openSpecs} />
        </div>

        <div>
          <h3 className="mb-2 text-lg font-medium text-fg">Loading skeleton</h3>
          <ProjectRowSkeleton />
        </div>
      </div>
    </section>
  );
}

export default ProjectRowSection;
