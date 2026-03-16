import { Link, useLocation } from "wouter";
import { useConversations, useCreateConversation, useDeleteConversation, useUsage } from "@/hooks/use-chat";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageSquarePlus, Trash2, MessageSquare, Loader2, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export function Sidebar({ className }: { className?: string }) {
  const [location, setLocation] = useLocation();
  const { data: conversations, isLoading } = useConversations();
  const { mutateAsync: createConversation, isPending: isCreating } = useCreateConversation();
  const { mutateAsync: deleteConversation } = useDeleteConversation();
  const { data: usage } = useUsage();

  const handleNewChat = async () => {
    try {
      const newChat = await createConversation("New Chat");
      setLocation(`/c/${newChat.id}`);
    } catch (error) {
      console.error("Failed to create chat", error);
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: number) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await deleteConversation(id);
      if (location === `/c/${id}`) {
        setLocation("/");
      }
    } catch (error) {
      console.error("Failed to delete chat", error);
    }
  };

  const currentId = location.startsWith("/c/")
    ? parseInt(location.split("/")[2])
    : null;

  return (
    <div className={cn("flex flex-col h-full bg-[hsl(226,16%,5%)] border-r border-border/60", className)}>
      {/* Header */}
      <div className="p-3 border-b border-border/50">
        <Button
          onClick={handleNewChat}
          disabled={isCreating}
          data-testid="button-new-chat"
          className="w-full justify-start gap-2.5 h-10 text-sm font-medium bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 hover:border-primary/35 shadow-none transition-all duration-200"
          variant="ghost"
        >
          {isCreating
            ? <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            : <MessageSquarePlus className="w-4 h-4 shrink-0" />}
          New Chat
        </Button>
      </div>

      {/* Conversation list */}
      <ScrollArea className="flex-1 px-2 py-3">
        {isLoading ? (
          <div className="flex flex-col gap-1.5 p-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-11 w-full bg-secondary/40 animate-pulse rounded-lg" />
            ))}
          </div>
        ) : !conversations?.length ? (
          <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-muted-foreground px-4">
            <MessageSquare className="w-8 h-8 opacity-20" />
            <p className="text-xs">No conversations yet</p>
          </div>
        ) : (
          <div className="space-y-0.5">
            {conversations?.map((chat: any) => {
              const isActive = currentId === chat.id;
              return (
                <div key={chat.id} className="group relative">
                  <Link
                    href={`/c/${chat.id}`}
                    data-testid={`link-conversation-${chat.id}`}
                    className={cn(
                      "flex flex-col items-start gap-0.5 px-3 py-2.5 rounded-lg text-sm transition-all duration-150",
                      isActive
                        ? "bg-primary/12 text-foreground"
                        : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
                    )}
                  >
                    {isActive && (
                      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-6 bg-primary rounded-r-full" />
                    )}
                    <div className="flex items-center gap-2 w-full overflow-hidden pr-6">
                      <MessageSquare className={cn("w-3.5 h-3.5 shrink-0", isActive ? "text-primary" : "opacity-50")} />
                      <span className="truncate font-medium text-[13px]">
                        {chat.title || "New Chat"}
                      </span>
                    </div>
                    <span className="text-[11px] text-muted-foreground/50 pl-5.5 pl-[22px]">
                      {format(new Date(chat.createdAt), "MMM d, h:mm a")}
                    </span>
                  </Link>

                  <div className="absolute right-1.5 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          data-testid={`button-delete-${chat.id}`}
                          className="h-7 w-7 hover:bg-destructive/15 hover:text-destructive text-muted-foreground/50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent className="bg-card border-border/80">
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete this conversation?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will permanently delete all messages in this chat. This cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel className="border-border/60">Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={(e) => handleDelete(e, chat.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </ScrollArea>

      {/* Footer */}
      <div className="p-3 border-t border-border/50 space-y-3">
        {usage && (
          <div className="space-y-2 px-1" data-testid="usage-counter">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <Zap className="w-3 h-3" />
                Daily prompts
              </span>
              <span
                className={cn(
                  "font-semibold tabular-nums text-[11px]",
                  usage.remaining === 0
                    ? "text-destructive"
                    : usage.remaining <= 5
                    ? "text-orange-400"
                    : "text-foreground/70"
                )}
                data-testid="text-usage-count"
              >
                {usage.count} / {usage.limit}
              </span>
            </div>
            <div className="h-1 w-full rounded-full bg-secondary overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-700",
                  usage.remaining === 0
                    ? "bg-destructive"
                    : usage.remaining <= 5
                    ? "bg-orange-400"
                    : "bg-primary"
                )}
                style={{ width: `${Math.min(100, (usage.count / usage.limit) * 100)}%` }}
              />
            </div>
            {usage.remaining === 0 && (
              <p className="text-[11px] text-destructive font-medium">Limit reached — resets tomorrow</p>
            )}
            {usage.remaining > 0 && usage.remaining <= 5 && (
              <p className="text-[11px] text-orange-400">
                {usage.remaining} prompt{usage.remaining !== 1 ? "s" : ""} remaining
              </p>
            )}
          </div>
        )}

        {/* Status indicator */}
        <div className="flex items-center gap-2.5 px-2 py-2 rounded-lg bg-secondary/30">
          <div className="relative flex-shrink-0">
            <div className="w-2 h-2 rounded-full bg-green-500" />
            <div className="absolute inset-0 rounded-full bg-green-500 animate-ping opacity-40" />
          </div>
          <div className="text-xs">
            <span className="font-medium text-foreground/80">AI Online</span>
            <span className="text-muted-foreground"> · Ready to assist</span>
          </div>
        </div>
      </div>
    </div>
  );
}
