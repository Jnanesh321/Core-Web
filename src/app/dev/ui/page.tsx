
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Clock,
  Plus,
  X,
  Search,
  FolderOpen,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Textarea, Select, FormField } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeading } from "@/components/ui/SectionHeading";

import {
  CardGridSkeleton,
  PageHeaderSkeleton,
  DetailPageSkeleton,
  ListSkeleton,
} from "@/components/ui/LoadingSkeleton";

import {
  AnnouncementBanner,
  type Announcement,
} from "@/components/ui/AnnouncementBanner";
import { AnnouncementBannerSkeleton } from "@/components/ui/AnnouncementBannerSkeleton";

import {
  NoUpcomingEvents,
  NoProjects,
  NoPeople,
  NoAchievements,
  NoPhotos,
  NoResults,
} from "@/components/ui/EmptyStates";

import { ErrorState } from "@/components/ui/ErrorState";
export default function UIShowcasePage() {
  const [demoMessage, setDemoMessage] = useState("");
  const [showSearchResults, setShowSearchResults] = useState(false);
  const demoAnnouncements: Announcement[] = [
  {
    id: "demo-info",
    message: "Registration is now open for the upcoming CoRE event!",
    href: "/events",
    type: "info",
    publishedAt: new Date().toISOString(),
  },
  {
    id: "demo-deadline",
    message: "Project submission deadline is approaching. Submit your project soon!",
    href: "/projects",
    type: "deadline",
    publishedAt: new Date().toISOString(),
  },
  {
    id: "demo-success",
    message: "Congratulations! The event registration has been completed successfully.",
    type: "success",
    publishedAt: new Date().toISOString(),
  },
];

const longDemoAnnouncement: Announcement[] = [
  {
    id: "demo-long",
    message:
      "Important announcement: Registration for the upcoming technical event is open now. Please read all the event guidelines carefully, complete your registration before the deadline, and contact the organizing team if you have any questions.",
    href: "/events",
    type: "deadline",
    publishedAt: new Date().toISOString(),
  },
];

const singleDemoAnnouncement: Announcement[] = [
  demoAnnouncements[0],
];



  return (
    <main className="min-h-screen space-y-12 bg-canvas p-8 text-text-high">
      <header>
        <h1 className="text-3xl font-bold">CoRE UI Components</h1>
        <p className="mt-2 text-text-muted">
          Preview of reusable UI primitives.
        </p>
      </header>

      {/* Button variants */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Button Variants</h2>

        <div className="flex flex-wrap items-center gap-4">
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
        </div>
      </section>

      {/* Button sizes */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Button Sizes</h2>

        <div className="flex flex-wrap items-center gap-4">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">Large</Button>
        </div>
      </section>

      {/* Button states */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Button States</h2>

        <div className="flex flex-wrap items-center gap-4">
          <Button loading>Loading</Button>
          <Button disabled>Disabled</Button>
          <Button leftIcon={<Plus size={16} />}>Add Project</Button>
          <Button rightIcon={<ArrowRight size={16} />}>
            Continue
          </Button>
        </div>
      </section>

      {/* Button as Link */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Button as Link</h2>

        <Button asChild variant="secondary">
          <Link href="/">Go to Homepage</Link>
        </Button>
      </section>

      {/* Badge variants */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Badge Variants</h2>

        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="neutral">Draft</Badge>
          <Badge variant="info">New</Badge>
          <Badge variant="violet">Featured</Badge>
          <Badge variant="success" icon={<Check size={14} />}>
            Approved
          </Badge>
          <Badge variant="warning" icon={<Clock size={14} />}>
            Pending
          </Badge>
          <Badge variant="danger" icon={<X size={14} />}>
            Rejected
          </Badge>
        </div>
      </section>

      {/* Input */}
      <section className="max-w-xl space-y-4">
        <h2 className="text-xl font-semibold">Input</h2>

        <Input placeholder="Enter your name" />

        <Input
          placeholder="Search projects..."
          leftIcon={<Search size={16} />}
        />

        <Input
          placeholder="Invalid input"
          invalid
          defaultValue="Invalid value"
        />
      </section>

      {/* FormField */}
      <section className="max-w-xl space-y-4">
        <h2 className="text-xl font-semibold">FormField</h2>

        <FormField
          label="Project Name"
          htmlFor="project-name"
          required
          hint="Enter a descriptive project name."
        >
          <Input id="project-name" placeholder="e.g. Campus Connect" />
        </FormField>

        <FormField
          label="Email Address"
          htmlFor="email"
          required
          error="Please enter a valid email address."
        >
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            invalid
          />
        </FormField>
      </section>

      {/* Textarea */}
      <section className="max-w-xl space-y-4">
        <h2 className="text-xl font-semibold">Textarea</h2>

        <Textarea placeholder="Describe your project..." rows={4} />
      </section>

      {/* Select */}
      <section className="max-w-xl space-y-4">
        <h2 className="text-xl font-semibold">Select</h2>

        <Select defaultValue="">
          <option value="" disabled>
            Select project category
          </option>
          <option value="web">Web Development</option>
          <option value="ai">Artificial Intelligence</option>
          <option value="mobile">Mobile Development</option>
        </Select>
      </section>

      {/* Existing Skeleton */}
      <section className="max-w-xl space-y-4">
        <h2 className="text-xl font-semibold">Skeleton</h2>

        <div className="space-y-3 rounded-xl border border-border-strong bg-surface p-5">
          <div className="flex items-center gap-3">
            <Skeleton className="h-12 w-12" rounded="full" />

            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>

          <Skeleton className="h-32 w-full" rounded="lg" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      </section>

      {/* Card Grid Skeleton presets */}
      <section className="space-y-6">
        <h2 className="text-xl font-semibold">Card Grid Skeletons</h2>

        <div className="space-y-3">
          <h3 className="text-lg font-medium">Project Cards</h3>
          <div className="rounded-xl border border-border-strong bg-surface p-5">
            <CardGridSkeleton
              variant="project"
              count={3}
              columns={3}
            />
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-lg font-medium">Event Cards</h3>
          <div className="rounded-xl border border-border-strong bg-surface p-5">
            <CardGridSkeleton
              variant="event"
              count={3}
              columns={3}
            />
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-lg font-medium">Member Cards</h3>
          <div className="rounded-xl border border-border-strong bg-surface p-5">
            <CardGridSkeleton
              variant="member"
              count={3}
              columns={3}
            />
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-lg font-medium">Album Cards</h3>
          <div className="rounded-xl border border-border-strong bg-surface p-5">
            <CardGridSkeleton
              variant="album"
              count={3}
              columns={3}
            />
          </div>
        </div>
      </section>

      {/* Page Header Skeleton */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Page Header Skeleton</h2>

        <div className="rounded-xl border border-border-strong bg-surface p-5">
          <PageHeaderSkeleton />
        </div>
      </section>

      {/* Detail Page Skeleton */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Detail Page Skeleton</h2>

        <div className="rounded-xl border border-border-strong bg-surface p-5">
          <DetailPageSkeleton />
        </div>
      </section>

      {/* List Skeleton */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">List Skeleton</h2>

        <div className="rounded-xl border border-border-strong bg-surface p-5">
          <ListSkeleton rows={4} />
        </div>
      </section>

      {/* Existing EmptyState */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">EmptyState</h2>

        <div className="rounded-xl border border-border-strong bg-surface">
          <EmptyState
            icon={FolderOpen}
            title="No projects yet"
            description="You haven't created any projects. Start by exploring the CoRE platform."
            action={{
              label: "Explore CoRE",
              href: "/",
            }}
          />
        </div>
      </section>
      {/* SectionHeading */}
      <section className="space-y-8">
        <h2 className="text-xl font-semibold text-high">SectionHeading</h2>

        <SectionHeading title="Title Only" />

        <SectionHeading
          eyebrow="Featured"
          title="With Eyebrow and Description"
          description="Consistent section heading block used across pages."
        />

        <SectionHeading
          eyebrow="Projects"
          title="With Action Link"
          description="Action link sits on the right on desktop and below on mobile."
          action={{ label: "View all", href: "/projects" }}
        />

        <SectionHeading
          align="center"
          as="h3"
          eyebrow="Centered H3"
          title="Centered Section Heading"
          description="Centered layout using h3 sizing."
        />
      </section>

      {/* Empty State Presets */}
      <section className="space-y-6">
        <h2 className="text-xl font-semibold">Empty State Presets</h2>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-border-strong bg-surface">
            <NoUpcomingEvents
              onBrowsePastEvents={() =>
                setDemoMessage("Browse past events action clicked.")
              }
            />
          </div>

          <div className="rounded-xl border border-border-strong bg-surface">
            <NoProjects
              onExploreProjects={() =>
                setDemoMessage("Explore projects action clicked.")
              }
            />
          </div>

          <div className="rounded-xl border border-border-strong bg-surface">
            <NoPeople
              onBrowseMembers={() =>
                setDemoMessage("Browse members action clicked.")
              }
            />
          </div>

          <div className="rounded-xl border border-border-strong bg-surface">
            <NoAchievements
              onViewAchievements={() =>
                setDemoMessage("View achievements action clicked.")
              }
            />
          </div>

          <div className="rounded-xl border border-border-strong bg-surface">
            <NoPhotos
              onViewGallery={() =>
                setDemoMessage("View gallery action clicked.")
              }
            />
          </div>

          <div className="rounded-xl border border-border-strong bg-surface">
            <NoResults
              onClear={() => {
                setShowSearchResults(false);
                setDemoMessage("Filters cleared.");
              }}
            />
          </div>
        </div>
      </section>

      {/* Error State */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Error State</h2>

        <div className="rounded-xl border border-border-strong bg-surface">
          <ErrorState
            title="Unable to load projects"
            description="Something went wrong while loading projects. Please try again."
            onRetry={() => setDemoMessage("Retry action clicked.")}
          />
        </div>
      </section>

      {/* Action Demo */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Preset Action Demo</h2>

        <div className="rounded-xl border border-border-strong bg-surface p-5">
          <Button
            variant="secondary"
            onClick={() => setShowSearchResults(true)}
          >
            Show search results state
          </Button>

          {showSearchResults && (
            <p className="mt-3 text-sm text-text-muted">
              Search results state is active. Use the NoResults Clear
              button above to reset it.
            </p>
          )}

          {demoMessage && (
            <p className="mt-3 text-sm text-text-muted" role="status">
              {demoMessage}
            </p>
          )}
        </div>
      </section>

    {/* Announcement Banner */}
<section className="space-y-6">
  <h2 className="text-xl font-semibold">Announcement Banner</h2>

  {/* Empty state */}
  <div className="space-y-3">
    <h3 className="text-lg font-medium">Empty State</h3>

    <div className="rounded-xl border border-border-strong bg-surface p-5">
      <AnnouncementBanner announcements={[]} />

      <p className="text-sm text-text-muted">
        No announcements are displayed when the list is empty.
      </p>
    </div>
  </div>

  {/* Single announcement */}
  <div className="space-y-3">
    <h3 className="text-lg font-medium">Single Announcement</h3>

    <div className="overflow-hidden rounded-xl border border-border-strong">
      <AnnouncementBanner
        announcements={singleDemoAnnouncement}
      />
    </div>
  </div>

  {/* Three announcements */}
  <div className="space-y-3">
    <h3 className="text-lg font-medium">
      Multiple Announcements
    </h3>

    <div className="overflow-hidden rounded-xl border border-border-strong">
      <AnnouncementBanner
        announcements={demoAnnouncements}
        autoRotateMs={6000}
      />
    </div>

    <p className="text-sm text-text-muted">
      Includes info, deadline, and success announcements.
      Use the arrows to navigate and the pause button to stop rotation.
    </p>
  </div>

  {/* Long announcement */}
  <div className="space-y-3">
    <h3 className="text-lg font-medium">
      Long Announcement
    </h3>

    <div className="overflow-hidden rounded-xl border border-border-strong">
      <AnnouncementBanner
        announcements={longDemoAnnouncement}
      />
    </div>

    <p className="text-sm text-text-muted">
      Check that long messages wrap properly on smaller screens,
      including at 360px width.
    </p>
  </div>

  {/* Skeleton */}
  <div className="space-y-3">
    <h3 className="text-lg font-medium">
      Announcement Banner Skeleton
    </h3>

    <div className="overflow-hidden rounded-xl border border-border-strong">
      <AnnouncementBannerSkeleton />
    </div>
  </div>

  {/* Accessibility note */}
  <p className="text-sm text-text-muted">
    Auto-rotation pauses on hover and keyboard focus.
    It is disabled when reduced motion is enabled.
  </p>
</section>




    </main>
  );
}
