"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Award,
  Check,
  Clock,
  FolderOpen,
  Layers,
  Plus,
  Search,
  Users,
  X,
} from "lucide-react";

import ThemeToggleSection from "./sections/ThemeToggleSection";
import { Button } from "@/components/ui/button";
import { SocialLinks, type SocialLinkItem } from "@/components/ui/SocialLinks";
import { TechChip } from "@/components/ui/TechChip";
import { PhotoSlot } from "@/components/ui/PhotoSlot";
import { Badge } from "@/components/ui/badge";
import { Input, Textarea, Select, FormField } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { BackToTopButton } from "@/components/ui/BackToTopButton";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { StatCard } from "@/components/ui/StatCard";
import { useToast } from "@/components/ui/ToastProvider";
import { contactSchema } from "@/types/forms";
import { useZodForm } from "@/lib/forms/useZodForm";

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
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Modal } from "@/components/ui/Modal";
import { Wordmark } from "@/components/brand/Wordmark";
import { EventRow } from "@/components/events/EventRow";
import { EventPosterCard } from "@/components/events/EventPosterCard";
import { EventRowSkeleton } from "@/components/events/EventRowSkeleton";
import { EventPosterCardSkeleton } from "@/components/events/EventPosterCardSkeleton";
import { EventCardSection } from "@/components/events/EventCardSection";
import ScheduleTimelineSection from "./sections/ScheduleTimelineSection";
import EventRulesSection from "./sections/EventRulesSection";
import ScrollTypingSection from "./sections/ScrollTypingSection";
import { FeaturedProjectCardSection } from "./sections/FeaturedProjectCardSection";
import { ProjectRowSection } from "./sections/ProjectRowSection";

function ToastSection() {
  const { toast } = useToast();

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Toast Notifications</h2>

      <p className="text-sm text-fg3">
        Preview success, error, and informational notifications.
      </p>

      <div className="flex flex-wrap gap-3">
        <Button
          onClick={() =>
            toast({
              type: "success",
              title: "Success!",
              description: "Your changes have been saved successfully.",
            })
          }
        >
          Success Toast
        </Button>

        <Button
          variant="secondary"
          onClick={() =>
            toast({
              type: "error",
              title: "Something went wrong",
              description: "Unable to complete your request. Please try again.",
            })
          }
        >
          Error Toast
        </Button>

        <Button
          variant="secondary"
          onClick={() =>
            toast({
              type: "info",
              title: "Information",
              description: "This is an informational notification.",
            })
          }
        >
          Info Toast
        </Button>

        <Button
          variant="secondary"
          onClick={() => {
            [1, 2, 3, 4].forEach((number) => {
              toast({
                type: "info",
                title: `Stacking test ${number}`,
                description: "Testing the maximum of three visible toasts.",
                durationMs: 8000,
              });
            });
          }}
        >
          Test Four Toasts
        </Button>
      </div>
    </section>
  );
}

function FormFieldSection() {
  const [submitted, setSubmitted] = useState(false);

  const {
    values,
    errors,
    submitting,
    handleChange,
    handleBlur,
    handleSubmit,
    reset,
  } = useZodForm(contactSchema, async (formValues) => {
    console.log("Validated contact form:", formValues);
    setSubmitted(true);
  });

  return (
    <section className="max-w-xl space-y-5">
      <div>
        <h2 className="text-xl font-semibold">Form Validation Demo</h2>
        <p className="mt-1 text-sm text-fg3">
          Uses the shared contact Zod schema and useZodForm hook.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4 rounded-xl border border-line-strong bg-card p-5"
      >
        <FormField
          label="Full Name"
          htmlFor="demo-name"
          required
          hint="Enter at least 2 characters."
          error={errors.name}
        >
          <Input
            id="demo-name"
            name="name"
            placeholder="Your name"
            value={String(values.name ?? "")}
            onChange={handleChange}
            onBlur={handleBlur}
            invalid={Boolean(errors.name)}
          />
        </FormField>

        <FormField
          label="Email Address"
          htmlFor="demo-email"
          required
          hint="Use a valid email address."
          error={errors.email}
        >
          <Input
            id="demo-email"
            name="email"
            type="email"
            placeholder="you@example.com"
            value={String(values.email ?? "")}
            onChange={handleChange}
            onBlur={handleBlur}
            invalid={Boolean(errors.email)}
          />
        </FormField>

        <FormField
          label="Subject"
          htmlFor="demo-subject"
          required
          error={errors.subject}
        >
          <Input
            id="demo-subject"
            name="subject"
            placeholder="Message subject"
            value={String(values.subject ?? "")}
            onChange={handleChange}
            onBlur={handleBlur}
            invalid={Boolean(errors.subject)}
          />
        </FormField>

        <FormField
          label="Message"
          htmlFor="demo-message"
          required
          hint="Enter at least 10 characters."
          error={errors.message}
        >
          <Textarea
            id="demo-message"
            name="message"
            rows={4}
            placeholder="Write your message..."
            value={String(values.message ?? "")}
            onChange={handleChange}
            onBlur={handleBlur}
            invalid={Boolean(errors.message)}
          />
        </FormField>

        <div className="flex flex-wrap gap-3">
          <Button type="submit" loading={submitting}>
            Validate Form
          </Button>

          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              reset();
              setSubmitted(false);
            }}
          >
            Reset
          </Button>
        </div>

        {submitted && (
          <p className="text-sm text-fg" role="status">
            Form validated successfully. Check the browser console for the
            submitted values.
          </p>
        )}
      </form>
    </section>
  );
}

function BackToTopButtonSection() {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold">BackToTopButton</h2>
        <p className="mt-1 text-sm text-fg3">
          Appears after scrolling 400px, scrolls smoothly to the top (or
          instantly when reduced motion is enabled), and moves focus to the
          skip-link target.
        </p>
      </div>

      <div className="space-y-3 rounded-xl border border-line-strong bg-card p-5">
        <p className="text-sm font-medium text-fg">
          Forced Visible Preview (44×44px, rounded-full, bg-card)
        </p>
        <div className="flex items-center gap-4">
          <BackToTopButton forceVisible className="!static" />
          <span className="text-sm text-fg3">
            Hover or focus via Tab to inspect border, hover background, and
            focus ring.
          </span>
        </div>
      </div>

      <div className="flex h-[500px] items-center justify-center rounded-xl border border-dashed border-line-strong bg-card/50 p-5 text-center text-sm text-fg3">
        Tall scroll spacer — scroll down past 400px to test the fixed
        bottom-right BackToTopButton in action.
      </div>
    </section>
  );
}

export default function UIShowcasePage() {
  const [demoMessage, setDemoMessage] = useState("");
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const demoAnnouncements: Announcement[] = [
    {
      id: "demo-info",
      message: "Registration is now open for the upcoming CoRE event!",
      href: "/events",
    },
    {
      id: "demo-deadline",
      message:
        "Project submission deadline is approaching. Submit your project soon!",
      href: "/projects",
    },
    {
      id: "demo-success",
      message:
        "Congratulations! The event registration has been completed successfully.",
    },
  ];

  const longDemoAnnouncement: Announcement[] = [
    {
      id: "demo-long",
      message:
        "Important announcement: Registration for the upcoming technical event is open now. Please read all the event guidelines carefully, complete your registration before the deadline, and contact the organizing team if you have any questions.",
      href: "/events",
    },
  ];

  const singleDemoAnnouncement: Announcement[] = [demoAnnouncements[0]];

  const allSevenSocialLinks: SocialLinkItem[] = [
    { type: "github", url: "https://github.com/core-vcet" },
    { type: "linkedin", url: "https://linkedin.com/company/core-vcet" },
    { type: "instagram", url: "https://instagram.com/core.vcet" },
    { type: "twitter", url: "https://x.com/core_vcet" },
    { type: "youtube", url: "https://youtube.com/@core-vcet" },
    { type: "website", url: "https://corevcet.wixsite.com/core" },
    { type: "email", url: "core.vcet+vcet+queriesfromweb@gmail.com" },
  ];

  const socialLinksWithInvalid: SocialLinkItem[] = [
    {
      type: "github",
      url: "https://github.com/core-vcet",
      label: "CoRE GitHub",
    },
    { type: "website", url: "" },
    { type: "twitter", url: "not-a-valid-url" },
    { type: "website", url: "javascript:alert(1)" },
    { type: "email", url: "core@vcetputtur.ac.in" },
  ];

  return (
    <div className="min-h-screen space-y-12 bg-bg p-8 text-fg">
      <header>
        <h1 className="text-3xl font-bold">CoRE UI Components</h1>
        <p className="mt-2 text-fg3">
          Preview of reusable UI primitives.
        </p>
      </header>

      {/* Theme Toggle */}
      <ThemeToggleSection />

      {/* StatCard */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">StatCard</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard label="Active Projects" value={0} icon={Layers} />
          <StatCard label="Events Hosted" value={42} icon={Award} suffix="+" />
          <StatCard label="Community Reach" value={12450} icon={Users} />
          <StatCard label="Loading Metric" value={0} icon={Activity} loading />
        </div>
      </section>

      <ToastSection />

      <FormFieldSection />

      {/* Button variants */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Button Variants</h2>
        <div className="flex flex-wrap items-center gap-4">
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="secondary">Secondary state</Button>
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
          <Badge variant="outline">Draft</Badge>
          <Badge variant="filled">New</Badge>
          <Badge variant="filled">Featured</Badge>
          <Badge variant="filled" icon={<Check size={14} />}>
            Approved
          </Badge>
          <Badge variant="outline" icon={<Clock size={14} />}>
            Pending
          </Badge>
          <Badge variant="outline" icon={<X size={14} />}>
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
        <div className="space-y-3 rounded-xl border border-line-strong bg-card p-5">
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
        {(["project", "event", "member", "album"] as const).map((variant) => (
          <div key={variant} className="space-y-3">
            <h3 className="text-lg font-medium capitalize">
              {variant} Cards
            </h3>
            <div className="rounded-xl border border-line-strong bg-card p-5">
              <CardGridSkeleton variant={variant} count={3} columns={3} />
            </div>
          </div>
        ))}
      </section>

      {/* Page Header Skeleton */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Page Header Skeleton</h2>
        <div className="rounded-xl border border-line-strong bg-card p-5">
          <PageHeaderSkeleton />
        </div>
      </section>

      {/* Detail Page Skeleton */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Detail Page Skeleton</h2>
        <div className="rounded-xl border border-line-strong bg-card p-5">
          <DetailPageSkeleton />
        </div>
      </section>

      {/* List Skeleton */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">List Skeleton</h2>
        <div className="rounded-xl border border-line-strong bg-card p-5">
          <ListSkeleton rows={4} />
        </div>
      </section>

      {/* Existing EmptyState */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">EmptyState</h2>
        <div className="rounded-xl border border-line-strong bg-card">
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
        <h2 className="text-xl font-semibold text-fg">SectionHeading</h2>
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
          <div className="rounded-xl border border-line-strong bg-card">
            <NoUpcomingEvents
              onBrowsePastEvents={() =>
                setDemoMessage("Browse past events action clicked.")
              }
            />
          </div>
          <div className="rounded-xl border border-line-strong bg-card">
            <NoProjects
              onExploreProjects={() =>
                setDemoMessage("Explore projects action clicked.")
              }
            />
          </div>
          <div className="rounded-xl border border-line-strong bg-card">
            <NoPeople
              onBrowseMembers={() =>
                setDemoMessage("Browse members action clicked.")
              }
            />
          </div>
          <div className="rounded-xl border border-line-strong bg-card">
            <NoAchievements
              onViewAchievements={() =>
                setDemoMessage("View achievements action clicked.")
              }
            />
          </div>
          <div className="rounded-xl border border-line-strong bg-card">
            <NoPhotos
              onViewGallery={() =>
                setDemoMessage("View gallery action clicked.")
              }
            />
          </div>
          <div className="rounded-xl border border-line-strong bg-card">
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
        <div className="rounded-xl border border-line-strong bg-card">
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
        <div className="rounded-xl border border-line-strong bg-card p-5">
          <Button
            variant="secondary"
            onClick={() => setShowSearchResults(true)}
          >
            Show search results state
          </Button>

          {showSearchResults && (
            <p className="mt-3 text-sm text-fg3">
              Search results state is active. Use the NoResults Clear button
              above to reset it.
            </p>
          )}

          {demoMessage && (
            <p className="mt-3 text-sm text-fg3" role="status">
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
          <div className="rounded-xl border border-line-strong bg-card p-5">
            <AnnouncementBanner announcements={[]} />
            <p className="text-sm text-fg3">
              No announcements are displayed when the list is empty.
            </p>
          </div>
        </div>

        {/* Single announcement */}
        <div className="space-y-3">
          <h3 className="text-lg font-medium">Single Announcement</h3>
          <div className="overflow-hidden rounded-xl border border-line-strong">
            <AnnouncementBanner announcements={singleDemoAnnouncement} />
          </div>
        </div>

        {/* Three announcements */}
        <div className="space-y-3">
          <h3 className="text-lg font-medium">
            Multiple Announcements
          </h3>
          <div className="overflow-hidden rounded-xl border border-line-strong">
            <AnnouncementBanner
              announcements={demoAnnouncements}
              autoRotateMs={6000}
            />
          </div>
          <p className="text-sm text-fg3">
            Includes info, deadline, and success announcements. Use the arrows
            to navigate and the pause button to stop rotation.
          </p>
        </div>

        {/* Long announcement */}
        <div className="space-y-3">
          <h3 className="text-lg font-medium">Long Announcement</h3>
          <div className="overflow-hidden rounded-xl border border-line-strong">
            <AnnouncementBanner announcements={longDemoAnnouncement} />
          </div>
          <p className="text-sm text-fg3">
            Check that long messages wrap properly on smaller screens,
            including at 360px width.
          </p>
        </div>

        {/* Skeleton */}
        <div className="space-y-3">
          <h3 className="text-lg font-medium">
            Announcement Banner Skeleton
          </h3>
          <div className="overflow-hidden rounded-xl border border-line-strong">
            <AnnouncementBannerSkeleton />
          </div>
        </div>

        <p className="text-sm text-fg3">
          Auto-rotation pauses on hover and keyboard focus. It is disabled when
          reduced motion is enabled.
        </p>
      </section>

      {/* SocialLinks */}
      <section className="space-y-6">
        <h2 className="text-xl font-semibold">SocialLinks</h2>

        <div className="space-y-3">
          <h3 className="text-lg font-medium">
            All 7 Links (360px Wrap Check)
          </h3>
          <div className="w-[360px] max-w-full rounded-xl border border-dashed border-line-strong bg-card p-3">
            <SocialLinks links={allSevenSocialLinks} />
          </div>
          <p className="text-sm text-fg3">
            Verify all 7 icons wrap onto a second row within 360px without
            horizontal overflow, and each has an accessible label.
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-lg font-medium">
            Invalid / Empty URLs Ignored
          </h3>
          <div className="rounded-xl border border-line-strong bg-card p-5">
            <SocialLinks links={socialLinksWithInvalid} />
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-lg font-medium">
            Empty List (Renders Nothing)
          </h3>
          <div className="min-h-8 rounded-xl border border-dashed border-line-strong bg-card p-3">
            <SocialLinks links={[]} />
          </div>
        </div>
      </section>

      {/* TechChip */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">TechChip</h2>
        <div className="rounded-xl border border-line-strong bg-card p-5">
          <div className="flex flex-wrap items-center gap-2">
            <TechChip name="TypeScript" />
            <TechChip name="React" slug="react" href="/projects?tech=react" />
            <TechChip name="Next.js" href="/projects?tech=nextjs" size="sm" />
            <TechChip name="PostgreSQL" size="sm" />
          </div>
        </div>
      </section>

      {/* PhotoSlot */}
      <section className="space-y-6" id="photo-slot">
        <h2 className="text-xl font-semibold">PhotoSlot</h2>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-fg3">16:9 Aspect</h3>
            <PhotoSlot
              aspect="16:9"
              src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&q=80"
              alt="Team collaborating on laptops"
            />
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-medium text-fg3">4:3 Aspect</h3>
            <PhotoSlot
              aspect="4:3"
              src="https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=800&q=80"
              alt="Workshop session in progress"
            />
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-medium text-fg3">4:5 Aspect</h3>
            <PhotoSlot
              aspect="4:5"
              src="https://images.unsplash.com/photo-1531482615713-2afd69097998?w=800&q=80"
              alt="Portrait workspace view"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-fg3">Without Photo</h3>
            <PhotoSlot
              aspect="16:9"
              alt="Team at work"
              placeholder="Photo here: team at work"
            />
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-medium text-fg3">Very Tall Image</h3>
            <PhotoSlot
              aspect="16:9"
              src="https://images.unsplash.com/photo-1518770660439-4636190af475?w=600&h=1600&fit=crop"
              alt="Tall circuit board close-up"
            />
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-medium text-fg3">Broken URL</h3>
            <PhotoSlot
              aspect="16:9"
              src="https://images.unsplash.com/photo-non-existent-404-test"
              alt="Event recap"
              placeholder="Photo here: event recap"
            />
          </div>
        </div>

        <div className="max-w-sm space-y-2">
          <h3 className="text-sm font-medium text-fg3">
            Clickable Parent (Tab to test focus-within)
          </h3>
          <a
            href="#photo-slot-focus-demo"
            className="block rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-fg"
          >
            <PhotoSlot
              aspect="16:9"
              src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&q=80"
              alt="Focusable card photo"
            />
          </a>
        </div>
      </section>

      {/* Wordmark */}
      <section className="space-y-6" id="wordmark">
        <h2 className="text-xl font-semibold">Wordmark</h2>
        <div className="flex flex-wrap items-center gap-8 rounded-xl border border-line-strong bg-card p-5">
          <Wordmark />
          <Wordmark size="hero" />
        </div>
      </section>

      {/* SectionHeader */}
      <section className="space-y-6" id="section-header">
        <h2 className="text-xl font-semibold">SectionHeader</h2>
        <SectionHeader
          keyword="PROJECTS"
          descriptor="what we're building"
          description="A selection of community work."
          action={{ label: "All projects →", href: "/projects" }}
        />
      </section>

      {/* Modal */}
      <section className="space-y-6" id="modal">
        <h2 className="text-xl font-semibold">Modal</h2>
        <div className="rounded-xl border border-line-strong bg-card p-5">
          <Button onClick={() => setModalOpen(true)}>Open modal</Button>
        </div>
        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title="Example modal"
          description="Accessible center modal demonstration"
          footer={<Button onClick={() => setModalOpen(false)}>Close</Button>}
        >
          <p className="text-fg2">
            Modal content remains monochrome and keyboard accessible.
          </p>
        </Modal>
      </section>

      {/* Event layouts */}
      <section className="space-y-6" id="event-layouts">
        <h2 className="text-xl font-semibold">
          EventRow and EventPosterCard
        </h2>
        <EventRow
          event={{
            slug: "open-demo",
            title: "Open engineering workshop",
            series: "Workshop",
            audience: "open_to_all",
            startsAt: "2026-12-15T10:30:00+05:30",
            venue: "Main Seminar Hall",
            team: "CoRE Systems",
            capacity: 80,
            registeredCount: 24,
            status: "open",
          }}
          onOpen={() => setDemoMessage("Event opened")}
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <EventPosterCard
            event={{
              slug: "closed-demo",
              title: "Completed community project showcase",
              series: "Showcase",
              audience: "vcet_only",
              startsAt: "2026-11-10T09:00:00+05:30",
              venue: "Innovation Lab",
              capacity: 60,
              registeredCount: 60,
              status: "completed",
            }}
            onOpen={() => setDemoMessage("Event opened")}
          />
          <EventPosterCardSkeleton />
        </div>
        <EventRowSkeleton />
      </section>

      <BackToTopButtonSection />
      <ScheduleTimelineSection />
      <EventRulesSection />
      <ScrollTypingSection />

      <EventCardSection />
      <FeaturedProjectCardSection />
      <ProjectRowSection />
    </div>
  );
}