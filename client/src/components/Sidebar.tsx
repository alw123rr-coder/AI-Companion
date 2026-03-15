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
    e.preventDefault(); // Prevent navigation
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

  // Extract ID from /c/:id to highlight active
  const currentId = location.startsWith("/c/") 
    ? parseInt(location.split("/")[2]) 
    : null;

  return (
    <div className={cn("flex flex-col h-full bg-card/50 border-r border-border/50", className)}>
      <div className="p-4 border-b border-border/50">
        <Button 
          onClick={handleNewChat} 
          disabled={isCreating}
          className="w-full justify-start gap-2 h-12 text-base font-medium shadow-sm hover:shadow-md transition-all"
        >
          {isCreating ? <Loader2 className="w-5 h-5 animate-spin" /> : <MessageSquarePlus className="w-5 h-5" />}
          New Chat
        </Button>
      </div>

      <ScrollArea className="flex-1 px-2 py-4">
        {isLoading ? (
          <div className="flex flex-col gap-2 p-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 w-full bg-secondary/50 animate-pulse rounded-lg" />
            ))}
          </div>
        ) : conversations?.length === 0 ? (
          <div className="text-center text-muted-foreground p-4 text-sm">
            No conversations yet
          </div>
        ) : (
          <div className="space-y-1">
            {conversations?.map((chat: any) => (
              <div key={chat.id} className="group relative">
                <Link 
                  href={`/c/${chat.id}`}
                  className={cn(
                    "flex flex-col items-start gap-1 p-3 rounded-lg text-sm transition-all hover:bg-secondary/50",
                    currentId === chat.id ? "bg-secondary text-primary" : "text-muted-foreground"
                  )}
                >
                  <div className="flex items-center gap-2 w-full overflow-hidden">
                    <MessageSquare className="w-4 h-4 shrink-0" />
                    <span className="truncate font-medium flex-1">
                      {chat.title || "New Chat"}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground/50 pl-6">
                    {format(new Date(chat.createdAt), "MMM d, h:mm a")}
                  </span>
                </Link>

                <div className="absolute right-2 top-3 opacity-0 group-hover:opacity-100 transition-opacity">
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete conversation?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This cannot be undone. All messages in this chat will be lost.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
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
            ))}
          </div>
        )}
      </ScrollArea>
      
      <div className="p-4 border-t border-border/50 space-y-3">
        {usage && (
          <div className="space-y-1.5" data-testid="usage-counter">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-muted-foreground font-medium">
                <Zap className="w-3.5 h-3.5" />
                Daily prompts
              </span>
              <span className={cn(
                "font-semibold tabular-nums",
                usage.remaining === 0
                  ? "text-destructive"
                  : usage.remaining <= 5
                  ? "text-orange-500"
                  : "text-foreground"
              )} data-testid="text-usage-count">
                {usage.count} / {usage.limit}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-500",
                  usage.remaining === 0
                    ? "bg-destructive"
                    : usage.remaining <= 5
                    ? "bg-orange-500"
                    : "bg-primary"
                )}
                style={{ width: `${Math.min(100, (usage.count / usage.limit) * 100)}%` }}
              />
            </div>
            {usage.remaining === 0 && (
              <p className="text-xs text-destructive font-medium">
                Limit reached — resets tomorrow
              </p>
            )}
            {usage.remaining > 0 && usage.remaining <= 5 && (
              <p className="text-xs text-orange-500">
                {usage.remaining} prompt{usage.remaining !== 1 ? "s" : ""} left today
              </p>
            )}
          </div>
        )}

        <div className="flex items-center gap-3 p-2 rounded-lg bg-secondary/30">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
            <div className="w-4 h-4 rounded-full bg-green-500 animate-pulse" />
          </div>
          <div className="text-xs text-muted-foreground">
            <p className="font-medium text-foreground">AI System Online</p>
            <p>Ready to assist</p>
          </div>
        </div>
      </div>
    </div>
  );
}
