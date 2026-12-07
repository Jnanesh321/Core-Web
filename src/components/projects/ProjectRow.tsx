"use client";

import { ExternalLink, GitBranch } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { PhotoSlot } from "@/components/ui/PhotoSlot";
import { TechChip } from "@/components/ui/TechChip";
import type { ProjectCardProps } from "@/types/projects";

const STATUS_LABELS = {
  in_progress: "In progress",
  completed: "Completed",
  archived: "Archived",
} as const;

export function ProjectRow({ project, onOpenSpecs }: ProjectCardProps) {
  return (
    <article className="grid grid-cols-[96px_minmax(0,1fr)] items-center gap-x-4 gap-y-3 border-b border-div py-4 transition-colors hover:bg-card-hover sm:grid-cols-[112px_minmax(0,1fr)_auto] sm:gap-x-5">
      <PhotoSlot
        aspect="16:9"
        src={project.coverUrl}
        alt={`${project.title} project thumbnail`}
        placeholder="Project cover"
        className="rounded-sm"
      />

      <div className="min-w-0">
        <h3 className="font-semibold leading-snug text-fg">
          {project.hasSpecs ? (
            <button
              type="button"
              onClick={() => onOpenSpecs(project.slug)}
              className="text-left hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg"
            >
              {project.title}
            </button>
          ) : (
            project.title
          )}
        </h3>
        <p className="mt-1 truncate text-sm text-fg2">{project.summary}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {project.technologies.slice(0, 3).map((technology) => (
            <TechChip key={technology} name={technology} size="sm" />
          ))}
        </div>
      </div>

      <div className="col-start-2 flex min-w-0 flex-wrap items-center justify-between gap-2 sm:col-start-3 sm:flex-col sm:items-end">
        <Badge
          variant={project.status === "in_progress" ? "filled" : "outline"}
          mono
        >
          {STATUS_LABELS[project.status]}
        </Badge>
        <div className="flex flex-wrap items-center gap-2">
          {project.liveUrl && (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line-strong px-3 text-sm text-fg transition-colors hover:bg-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg"
            >
              Live
              <ExternalLink size={15} aria-hidden="true" />
            </a>
          )}
          {project.repoUrl && (
            <a
              href={project.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`View ${project.title} on GitHub`}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-line-strong text-fg transition-colors hover:bg-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg"
            >
              <GitBranch size={18} aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
