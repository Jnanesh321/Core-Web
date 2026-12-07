"use client";

import Image from "next/image";
import { ExternalLink, GitBranch } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PhotoSlot } from "@/components/ui/PhotoSlot";
import { TechChip } from "@/components/ui/TechChip";
import type { ProjectCardProps } from "@/types/projects";

export function FeaturedProjectCard({
  project,
  onOpenSpecs,
}: ProjectCardProps) {
  const visibleTechnologies = project.technologies.slice(0, 4);
  const overflowCount = project.technologies.length - visibleTechnologies.length;
  const initials = project.lead?.name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <article className="grid overflow-hidden rounded-xl border border-line bg-card transition-colors hover:border-line-strong hover:bg-card-hover lg:grid-cols-2">
      <div className="p-4 pb-0 lg:p-5 lg:pr-0">
        <PhotoSlot
          aspect="16:9"
          src={project.coverUrl}
          alt={`${project.title} project cover`}
          placeholder="Project cover"
          className="rounded-lg"
        />
      </div>

      <div className="flex min-w-0 flex-col p-5 lg:p-6">
        <Badge variant="outline" className="w-fit">
          {project.domain}
        </Badge>

        <h2 className="mt-4 text-2xl font-semibold leading-tight text-fg">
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
        </h2>

        <p className="mt-3 text-sm leading-relaxed text-fg2">
          {project.summary}
        </p>

        {project.lead && (
          <div className="mt-4 flex items-center gap-3">
            {project.lead.avatarUrl ? (
              <Image
                src={project.lead.avatarUrl}
                alt=""
                width={40}
                height={40}
                unoptimized
                className="h-10 w-10 rounded-full border border-line object-cover"
              />
            ) : (
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-elev text-sm font-medium text-fg"
              >
                {initials || "?"}
              </span>
            )}
            <span className="text-sm text-fg2">
              Lead: <span className="font-medium text-fg">{project.lead.name}</span>
            </span>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {visibleTechnologies.map((technology) => (
            <TechChip key={technology} name={technology} size="sm" />
          ))}
          {overflowCount > 0 && (
            <span className="inline-flex items-center rounded-full border border-line bg-bg2 px-2 py-0.5 font-mono text-xs text-fg2">
              +{overflowCount}
            </span>
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          {project.liveUrl && (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-btn bg-btn px-4 text-sm font-medium text-btn-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg"
            >
              Open Live
              <ExternalLink size={16} aria-hidden="true" />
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
          {project.hasSpecs && (
            <Button
              variant="secondary"
              onClick={() => onOpenSpecs(project.slug)}
            >
              Specs
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
