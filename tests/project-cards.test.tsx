import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { FeaturedProjectCard } from "@/components/projects/FeaturedProjectCard";
import { FeaturedProjectCardSkeleton } from "@/components/projects/FeaturedProjectCardSkeleton";
import { ProjectRow } from "@/components/projects/ProjectRow";
import { ProjectRowSkeleton } from "@/components/projects/ProjectRowSkeleton";
import type { ProjectSummary } from "@/types/projects";

const project: ProjectSummary = {
  slug: "core-platform",
  title: "CoRE Platform",
  summary: "A community project platform.",
  domain: "Web Engineering",
  status: "in_progress",
  technologies: ["Next.js", "TypeScript", "React", "Tailwind", "PostgreSQL", "Prisma"],
  hasSpecs: true,
  liveUrl: "https://example.com",
  repoUrl: "https://github.com/core-vcet/Core-Web",
};

describe("project cards", () => {
  it("limits featured technologies and shows the overflow count", () => {
    const html = renderToStaticMarkup(
      createElement(FeaturedProjectCard, {
        project,
        onOpenSpecs: () => undefined,
      }),
    );

    expect(html).toContain("+2");
    expect(html).toContain('aria-label="View CoRE Platform on GitHub"');
    expect(html).toContain("Open Live");
    expect(html).toContain("Specs");
  });

  it("renders a project with optional content omitted", () => {
    const minimalProject: ProjectSummary = {
      slug: "minimal",
      title: "Minimal Project",
      summary: "No optional content.",
      domain: "Tools",
      status: "archived",
      technologies: [],
    };

    const html = renderToStaticMarkup(
      createElement(FeaturedProjectCard, {
        project: minimalProject,
        onOpenSpecs: () => undefined,
      }),
    );

    expect(html).toContain("[Project cover]");
    expect(html).not.toContain("Open Live");
    expect(html).not.toContain("GitHub");
    expect(html).not.toContain(">Specs<");
  });

  it("limits row technologies and includes its status", () => {
    const html = renderToStaticMarkup(
      createElement(ProjectRow, {
        project,
        onOpenSpecs: () => undefined,
      }),
    );

    expect(html).toContain("In progress");
    expect(html).toContain("CoRE Platform");
    expect(html).not.toContain("PostgreSQL");
    expect(html).not.toContain("+");
  });

  it("renders matching skeleton structures", () => {
    expect(
      renderToStaticMarkup(createElement(FeaturedProjectCardSkeleton)),
    ).toContain("aspect-video");
    expect(renderToStaticMarkup(createElement(ProjectRowSkeleton))).toContain(
      "border-b",
    );
  });
});
