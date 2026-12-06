import { EventRules } from "@/components/events/EventRules";

const sampleRules = [
  "Participants must arrive at the venue before the event begins.",
  "Carry your college ID card and follow the instructions given by volunteers.",
  "Maintain decorum and respect fellow participants, speakers, and organisers.",
  "Use of prohibited devices or unauthorised assistance is not allowed.",
  "The organising team reserves the right to make decisions regarding event conduct.",
];

export function EventRulesSection() {
  return (
    <section className="space-y-6" id="event-rules">
      <div>
        <h2 className="text-xl font-semibold text-fg">EventRules</h2>
        <p className="mt-1 text-sm text-fg3">
          Numbered event guidelines with a clean empty state when no rules are
          provided.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="rounded-xl border border-line-strong bg-card p-5">
          <h3 className="mb-4 text-lg font-medium text-fg">
            Empty state (0 rules)
          </h3>
          <EventRules rules={[]} />
          <p className="text-sm text-fg3">
            Nothing is rendered when the rules array is empty.
          </p>
        </div>

        <div className="rounded-xl border border-line-strong bg-card p-5">
          <h3 className="mb-4 text-lg font-medium text-fg">
            Multiple rules
          </h3>
          <EventRules rules={sampleRules} />
        </div>
      </div>
    </section>
  );
}

export default EventRulesSection;
