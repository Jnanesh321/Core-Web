import { FeaturedProjectCard } from "@/components/projects/FeaturedProjectCard";
import { FeaturedProjectCardSkeleton } from "@/components/projects/FeaturedProjectCardSkeleton";
import type { ProjectSummary } from "@/types/projects";

const featuredProject: ProjectSummary = {
  slug: "core-platform",
  title:
    "CoRE Platform: A Long Project Title That Wraps Naturally Across Different Viewport Sizes",
  summary:
    "A collaborative platform for discovering projects, sharing specifications, and connecting the CoRE community.",
  coverUrl:
    "https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=1200&q=80",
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
  lead: {
    name: "Aarav Kulkarni",
    avatarUrl:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=96&q=80",
  },
  liveUrl: "https://corevcet.ac.in",
  repoUrl: "https://github.com/core-vcet/Core-Web",
  hasSpecs: true,
};

const minimalProject: ProjectSummary = {
  slug: "lab-notes",
  title: "Lab Notes",
  summary: "A compact project with optional project details omitted.",
  domain: "Developer Tools",
  status: "completed",
  technologies: ["Python"],
};

function openSpecs(slug: string) {
  console.info(`Open project specs: ${slug}`);
}

function DemoPanel({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-4 rounded-xl border border-line-strong bg-card p-5">
      <h3 className="text-lg font-medium text-fg">{title}</h3>
      {children}
    </div>
  );
}

export function FeaturedProjectCardSection() {
  return (
    <section className="space-y-6" id="featured-project-card">
      <div>
        <h2 className="text-xl font-semibold text-fg">FeaturedProjectCard</h2>
        <p className="mt-1 text-sm text-fg3">
          Featured project layouts with optional media and actions, technology
          overflow, and loading state.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5">
        <DemoPanel title="Cover, lead, live/repository links, specs, long title, and 8 technologies">
          <FeaturedProjectCard project={featuredProject} onOpenSpecs={openSpecs} />
        </DemoPanel>

        <DemoPanel title="No cover or optional lead/link/spec fields">
          <FeaturedProjectCard project={minimalProject} onOpenSpecs={openSpecs} />
        </DemoPanel>

        <DemoPanel title="Loading skeleton">
          <FeaturedProjectCardSkeleton />
        </DemoPanel>
      </div>
    </section>
  );
}

export default FeaturedProjectCardSection;
