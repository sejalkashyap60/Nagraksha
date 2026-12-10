import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Bot, Send, User } from "lucide-react";
import { AppShell } from "@/components/nagraksha/AppShell";
import { Panel } from "@/components/nagraksha/primitives";
import { SosButton } from "@/components/nagraksha/SosButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { AREAS, ALERTS } from "@/lib/nagraksha/data";

export const Route = createFileRoute("/citizen/assistant")({
  head: () => ({
    meta: [
      { title: "AI Safety Assistant — NAGRAKSHA Nagpur" },
      {
        name: "description",
        content:
          "Ask the NAGRAKSHA safety assistant about Nagpur area risk, safe travel timings, emergency numbers and what to do during an incident.",
      },
      { property: "og:title", content: "AI Safety Assistant — NAGRAKSHA Nagpur" },
      {
        property: "og:description",
        content:
          "Conversational safety guidance for Nagpur residents, grounded in live area risk data.",
      },
    ],
  }),
  component: AssistantPage,
});

interface Msg {
  role: "user" | "bot";
  text: string;
}

const SUGGESTIONS = [
  "How risky is Sitabuldi right now?",
  "Is it safe to travel to Futala Lake at 10 PM?",
  "What should I do if someone follows me?",
  "Which emergency numbers should I save?",
];

function answer(q: string): string {
  const lower = q.toLowerCase();
  const area = AREAS.find((a) => lower.includes(a.name.toLowerCase()));
  if (area) {
    return `${area.name} currently scores ${area.riskScore}/100 (${area.riskLevel} risk). The dominant reported category here is ${area.dominantCrime.toLowerCase()}. There are ${area.cameras} AI cameras and ${area.patrolUnits} patrol units assigned. If you are travelling after 21:00, use the Safe Route planner with Women Safety weighting — it prefers lit and patrolled stretches even if slightly longer.`;
  }
  if (lower.includes("follow")) {
    return "Move toward a lit, crowded place such as a shop or petrol pump — do not go home directly. Open Women Safety Mode and start live tracking so your guardians see your position. If the person persists, press Emergency SOS: it shares your GPS with the Nagpur Control Room, creates an incident and alerts your contacts. You can also call 112 or the women helpline 1091.";
  }
  if (lower.includes("number") || lower.includes("helpline")) {
    return "Save these: 112 (all-emergency), 100 (police control room), 1091 (women helpline), 108 (ambulance) and Nagpur Police HQ 0712-2561222. They are also listed under Emergency Contacts on your dashboard for one-tap dialling.";
  }
  if (lower.includes("alert")) {
    return `There are ${ALERTS.length} active advisories city-wide. The most severe is "${ALERTS[0]!.title}" in ${ALERTS[0]!.area}, raised ${ALERTS[0]!.time} by ${ALERTS[0]!.source}. Avoid that corridor for the next hour if possible.`;
  }
  return 'I can help with area risk levels, safe travel timings, route planning, reporting suspicious activity and emergency procedures for Nagpur. Try naming an area — for example "How risky is Sadar tonight?". Note that I provide safety guidance only; I cannot predict crimes or identify individuals.';
}

function AssistantPage() {
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "bot",
      text: "Namaskar Ananya. I'm the NAGRAKSHA safety assistant. Ask me about area risk, safe timings or what to do in an emergency.",
    },
  ]);
  const [input, setInput] = useState("");

  const send = (text: string) => {
    const q = text.trim();
    if (!q) return;
    setMessages((m) => [...m, { role: "user", text: q }, { role: "bot", text: answer(q) }]);
    setInput("");
  };

  return (
    <AppShell
      role="citizen"
      title="AI safety assistant"
      subtitle="Grounded in live Nagpur area risk data · advisory only"
      headerAction={<SosButton />}
    >
      <div className="mx-auto max-w-3xl">
        <Panel
          title="Conversation"
          description="Responses use current risk scores and active alerts"
          contentClassName="p-0"
        >
          <div className="flex max-h-[52vh] min-h-[320px] flex-col gap-3 overflow-y-auto p-4">
            {messages.map((m, i) => (
              <div key={i} className={cn("flex gap-2.5", m.role === "user" && "flex-row-reverse")}>
                <span
                  className={cn(
                    "grid size-8 shrink-0 place-items-center rounded-md",
                    m.role === "bot"
                      ? "bg-primary/10 text-primary"
                      : "bg-secondary text-muted-foreground",
                  )}
                >
                  {m.role === "bot" ? <Bot className="size-4" /> : <User className="size-4" />}
                </span>
                <p
                  className={cn(
                    "max-w-[80%] rounded-lg px-3 py-2 text-sm leading-relaxed",
                    m.role === "bot" ? "bg-secondary" : "bg-primary text-primary-foreground",
                  )}
                >
                  {m.text}
                </p>
              </div>
            ))}
          </div>
          <div className="border-t border-border p-3">
            <div className="mb-2 flex flex-wrap gap-1.5">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground hover:bg-secondary"
                >
                  {s}
                </button>
              ))}
            </div>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
            >
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about an area, route or emergency step…"
              />
              <Button type="submit" size="icon" className="size-9 shrink-0">
                <Send className="size-4" />
              </Button>
            </form>
          </div>
        </Panel>
      </div>
    </AppShell>
  );
}
