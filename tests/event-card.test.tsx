import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { EventCard } from "@/components/events/EventCard";
import { eventFixtures } from "./fixtures/events";

function renderEvent(slug: string) {
  const event = eventFixtures.find((item) => item.slug === slug);

  if (!event) {
    throw new Error(`Fixture not found: ${slug}`);
  }

  return renderToStaticMarkup(createElement(EventCard, event));
}

describe("EventCard", () => {
  it.each([
    ["upcoming-workshop", "Upcoming"],
    ["registration-open", "Registration Open"],
    ["registration-closed", "Registration Closed"],
    ["ongoing-event", "Ongoing"],
    ["completed-event", "Completed"],
  ])("renders the correct status for %s", (slug, label) => {
    expect(renderEvent(slug)).toContain(label);
  });

  it("renders the event title, venue, and details link", () => {
    const html = renderEvent("upcoming-workshop");

    expect(html).toContain("Upcoming AI Workshop");
    expect(html).toContain("VCET Auditorium");
    expect(html).toContain('href="/events/upcoming-workshop"');
  });

  it("renders the flagship badge", () => {
    const html = renderEvent("ongoing-event");

    expect(html).toContain("Flagship");
    expect(html).toContain("border-brand-violet");
  });

  it("shows the capacity counter", () => {
    expect(renderEvent("registration-open")).toContain("42 / 60");
  });

  it("shows Full and View details when capacity is reached", () => {
    const html = renderEvent("full-capacity");

    expect(html).toContain("Full");
    expect(html).toContain("View details");
    expect(html).not.toContain(">Register<");
  });

  it("does not show a capacity counter when capacity is omitted", () => {
    const html = renderEvent("no-capacity");

    expect(html).not.toContain("0 /");
  });

  it("links Register to the event details page when no callback is provided", () => {
    const html = renderEvent("registration-open");

    expect(html).toContain("Register");
    expect(html).toContain('href="/events/registration-open"');
  });

  it("formats the event date in IST", () => {
    const html = renderEvent("upcoming-workshop");

    expect(html).toContain("DEC");
    expect(html).toContain("10");
    expect(html).toContain("IST");
  });
});
