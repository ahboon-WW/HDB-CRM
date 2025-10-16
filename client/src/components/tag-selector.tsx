import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { type Tag } from "@shared/schema";
import { Plus, X, Tags as TagsIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface TagSelectorProps {
  ownerId: string;
  selectedTags: Tag[];
  className?: string;
}

export function TagSelector({ ownerId, selectedTags, className }: TagSelectorProps) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const { data: allTags = [] } = useQuery<Tag[]>({
    queryKey: ["/api/tags"],
  });

  const addTagMutation = useMutation({
    mutationFn: (tagId: string) =>
      apiRequest("POST", `/api/owners/${ownerId}/tags`, { tagId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/owners"] });
      queryClient.invalidateQueries({ queryKey: ["/api/owners", ownerId] });
      toast({ title: "Tag added successfully" });
    },
    onError: () => {
      toast({ title: "Failed to add tag", variant: "destructive" });
    },
  });

  const removeTagMutation = useMutation({
    mutationFn: (tagId: string) =>
      apiRequest("DELETE", `/api/owners/${ownerId}/tags/${tagId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/owners"] });
      queryClient.invalidateQueries({ queryKey: ["/api/owners", ownerId] });
      toast({ title: "Tag removed successfully" });
    },
    onError: () => {
      toast({ title: "Failed to remove tag", variant: "destructive" });
    },
  });

  const selectedTagIds = selectedTags.map((t) => t.id);
  const availableTags = allTags.filter((tag) => !selectedTagIds.includes(tag.id));

  return (
    <div className={cn("flex flex-wrap gap-2 items-center", className)}>
      {selectedTags.map((tag) => (
        <Badge
          key={tag.id}
          style={{
            backgroundColor: tag.color,
            color: "#FFFFFF",
          }}
          className="flex items-center gap-1"
          data-testid={`badge-tag-${tag.id}`}
        >
          {tag.name}
          <button
            onClick={(e) => {
              e.stopPropagation();
              removeTagMutation.mutate(tag.id);
            }}
            className="hover-elevate rounded-sm"
            data-testid={`button-remove-tag-${tag.id}`}
          >
            <X className="w-3 h-3" />
          </button>
        </Badge>
      ))}
      
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="h-6"
            data-testid="button-add-tag"
          >
            <Plus className="w-3 h-3 mr-1" />
            Add Tag
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-64" data-testid="popover-tag-selector">
          <div className="space-y-2">
            <h4 className="text-sm font-medium">Select a tag</h4>
            {availableTags.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No more tags available. Create new tags in Tag Management.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {availableTags.map((tag) => (
                  <button
                    key={tag.id}
                    onClick={() => {
                      addTagMutation.mutate(tag.id);
                      setOpen(false);
                    }}
                    data-testid={`option-tag-${tag.id}`}
                  >
                    <Badge
                      style={{
                        backgroundColor: tag.color,
                        color: "#FFFFFF",
                      }}
                      className="cursor-pointer hover-elevate"
                    >
                      {tag.name}
                    </Badge>
                  </button>
                ))}
              </div>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
