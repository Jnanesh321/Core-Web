
import ScrollTyping from "@/components/ui/ScrollTyping";

export default function HomePage() {
  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-fg">
        CoRE Web Platform
      </h1>

      <ScrollTyping
        text="Built by CoRE, for CoRE."
        as="p"
        reservedHeightClass="min-h-[2.5rem]"
        className="mt-4 text-fg2"
      />

      <p className="mt-4 text-fg2">
        Center of Research and Excellence - VCET Puttur
      </p>
    </section>
  );
}
