import { useCreateConversation } from "@/hooks/use-chat";
import { Button } from "@/components/ui/button";
import { Sparkles, ArrowRight, Loader2 } from "lucide-react";
import { useLocation } from "wouter";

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
    <div className="flex flex-col items-center justify-center h-full max-w-2xl mx-auto px-4 text-center space-y-8 animate-in fade-in zoom-in-95 duration-500">
      <div className="space-y-4">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 text-primary mb-4 ring-1 ring-primary/20 shadow-lg shadow-primary/5">
          <Sparkles className="w-8 h-8" />
        </div>
        <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
          AI Assistant
        </h1>
        <p className="text-lg text-muted-foreground max-w-lg mx-auto leading-relaxed">
          Experience a new way of interaction. Capable of writing code, analyzing data, and creative writing.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-lg">
        {["Help me write a React component", "Explain quantum computing", "Debug this Python script", "Write a poem about rain"].map((prompt) => (
          <button
            key={prompt}
            onClick={handleStart} // In a real app, this would pre-fill the prompt
            className="p-4 text-sm text-left rounded-xl border border-border/50 bg-secondary/20 hover:bg-secondary/40 hover:border-primary/20 transition-all hover:-translate-y-0.5 shadow-sm"
          >
            "{prompt}"
          </button>
        ))}
      </div>

      <Button 
        size="lg" 
        onClick={handleStart}
        disabled={isPending}
        className="rounded-full px-8 h-12 text-base shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all"
      >
        {isPending ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Creating...
          </>
        ) : (
          <>
            Start chatting
            <ArrowRight className="w-4 h-4 ml-2" />
          </>
        )}
      </Button>
    </div>
  );
}
