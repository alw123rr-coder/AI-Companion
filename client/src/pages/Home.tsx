import { useCreateConversation } from "@/hooks/use-chat";
import { Button } from "@/components/ui/button";
import { ArrowRight, Loader2, Code2, Lightbulb, Bug, PenLine } from "lucide-react";
import { useLocation } from "wouter";

const PROMPTS = [
  { label: "Help me write a React component", icon: Code2 },
  { label: "Explain quantum computing", icon: Lightbulb },
  { label: "Debug this Python script", icon: Bug },
  { label: "Write a poem about rain", icon: PenLine },
];

export default function Home() {
  const [_, setLocation] = useLocation();
  const { mutateAsync: createConversation, isPending } = useCreateConversation();

  const handleStart = async () => {
    try {
      const chat = await createConversation("New Chat");
      setLocation(`/c/${chat.id}`);
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center h-full max-w-2xl mx-auto px-6 text-center">
      {/* Background glow */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none" aria-hidden>
        <div className="w-[600px] h-[400px] rounded-full bg-primary/6 blur-[120px] opacity-60" />
      </div>

      <div className="relative z-10 flex flex-col items-center gap-8 w-full">
        {/* Icon */}
        <div className="flex flex-col items-center gap-5">
          <div className="relative">
            <div className="absolute inset-0 rounded-2xl bg-primary/30 blur-xl scale-110" />
            <div className="relative flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/80 to-primary shadow-lg shadow-primary/20">
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
                <path d="M16 4C16 4 10 8 10 16C10 20.4 12.6 24.2 16 26C19.4 24.2 22 20.4 22 16C22 8 16 4 16 4Z" fill="white" fillOpacity="0.9"/>
                <path d="M8 12C8 12 4 14 4 18C4 21.3 6.7 23.3 10 24C10.7 22 11.8 20.2 13.2 18.8C11 17.2 9.2 14.8 8 12Z" fill="white" fillOpacity="0.5"/>
                <path d="M24 12C24 12 28 14 28 18C28 21.3 25.3 23.3 22 24C21.3 22 20.2 20.2 18.8 18.8C21 17.2 22.8 14.8 24 12Z" fill="white" fillOpacity="0.5"/>
              </svg>
            </div>
          </div>

          <div className="space-y-2">
            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              AI Assistant
            </h1>
            <p className="text-base text-muted-foreground max-w-md mx-auto leading-relaxed">
              Ask anything — coding help, analysis, writing, explanations, and more.
            </p>
          </div>
        </div>

        {/* Prompt suggestions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-lg">
          {PROMPTS.map(({ label, icon: Icon }) => (
            <button
              key={label}
              data-testid={`prompt-${label.slice(0, 10).replace(/\s/g, "-").toLowerCase()}`}
              onClick={handleStart}
              className="group flex items-start gap-3 p-4 text-sm text-left rounded-xl border border-border/60 bg-card/60 hover:bg-card hover:border-primary/30 hover:shadow-md hover:shadow-primary/5 transition-all duration-200 backdrop-blur-sm"
            >
              <div className="mt-0.5 flex items-center justify-center w-7 h-7 rounded-lg bg-primary/10 text-primary shrink-0 group-hover:bg-primary/20 transition-colors">
                <Icon className="w-3.5 h-3.5" />
              </div>
              <span className="text-foreground/80 group-hover:text-foreground transition-colors leading-snug">
                {label}
              </span>
            </button>
          ))}
        </div>

        {/* CTA button */}
        <Button
          size="lg"
          onClick={handleStart}
          disabled={isPending}
          data-testid="button-start-chat"
          className="rounded-full px-8 h-12 text-base font-semibold bg-primary text-primary-foreground shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/35 hover:brightness-110 transition-all duration-200"
        >
          {isPending ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Creating chat...
            </>
          ) : (
            <>
              Start chatting
              <ArrowRight className="w-4 h-4 ml-2" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
