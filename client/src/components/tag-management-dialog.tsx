import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { type Tag } from "@shared/schema";
import { Plus, Trash2, Edit2 } from "lucide-react";

interface TagManagementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const PRESET_COLORS = [
  { name: "Blue", value: "#3B82F6" },
  { name: "Green", value: "#10B981" },
  { name: "Red", value: "#EF4444" },
  { name: "Yellow", value: "#F59E0B" },
  { name: "Purple", value: "#8B5CF6" },
  { name: "Pink", value: "#EC4899" },
  { name: "Indigo", value: "#6366F1" },
  { name: "Teal", value: "#14B8A6" },
];

export function TagManagementDialog({ open, onOpenChange }: TagManagementDialogProps) {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [color, setColor] = useState(PRESET_COLORS[0].value);
  const [editingTag, setEditingTag] = useState<Tag | null>(null);

  const { data: tags = [], isLoading } = useQuery<Tag[]>({
    queryKey: ["/api/tags"],
    enabled: open,
  });

  const createMutation = useMutation({
    mutationFn: (data: { name: string; color: string }) =>
      apiRequest("POST", "/api/tags", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tags"] });
      setName("");
      setColor(PRESET_COLORS[0].value);
      toast({ title: "Tag created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create tag", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { name: string; color: string } }) =>
      apiRequest("PUT", `/api/tags/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tags"] });
      setEditingTag(null);
      setName("");
      setColor(PRESET_COLORS[0].value);
      toast({ title: "Tag updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update tag", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/tags/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tags"] });
      toast({ title: "Tag deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete tag", variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (editingTag) {
      updateMutation.mutate({ id: editingTag.id, data: { name, color } });
    } else {
      createMutation.mutate({ name, color });
    }
  };

  const handleEdit = (tag: Tag) => {
    setEditingTag(tag);
    setName(tag.name);
    setColor(tag.color);
  };

  const handleCancel = () => {
    setEditingTag(null);
    setName("");
    setColor(PRESET_COLORS[0].value);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl" data-testid="dialog-tag-management">
        <DialogHeader>
          <DialogTitle>Manage Tags</DialogTitle>
          <DialogDescription>
            Create and manage tags to organize your owners
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="tag-name">Tag Name</Label>
              <Input
                id="tag-name"
                data-testid="input-tag-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter tag name"
              />
            </div>
            <div className="space-y-2">
              <Label>Tag Color</Label>
              <div className="flex gap-2 flex-wrap">
                {PRESET_COLORS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    data-testid={`button-color-${preset.name.toLowerCase()}`}
                    className={`w-8 h-8 rounded-md border-2 transition-all ${
                      color === preset.value ? "border-primary scale-110" : "border-transparent"
                    }`}
                    style={{ backgroundColor: preset.value }}
                    onClick={() => setColor(preset.value)}
                    title={preset.name}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              type="submit"
              data-testid="button-submit-tag"
              disabled={!name.trim() || createMutation.isPending || updateMutation.isPending}
            >
              <Plus className="w-4 h-4 mr-2" />
              {editingTag ? "Update Tag" : "Add Tag"}
            </Button>
            {editingTag && (
              <Button
                type="button"
                variant="outline"
                onClick={handleCancel}
                data-testid="button-cancel-edit"
              >
                Cancel
              </Button>
            )}
          </div>
        </form>

        <div className="space-y-2">
          <h4 className="text-sm font-medium">Your Tags</h4>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading tags...</p>
          ) : tags.length === 0 ? (
            <p className="text-sm text-muted-foreground">No tags yet. Create your first tag above.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <div key={tag.id} className="flex items-center gap-1" data-testid={`tag-item-${tag.id}`}>
                  <Badge
                    style={{
                      backgroundColor: tag.color,
                      color: "#FFFFFF",
                    }}
                  >
                    {tag.name}
                  </Badge>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-6 w-6"
                    onClick={() => handleEdit(tag)}
                    data-testid={`button-edit-tag-${tag.id}`}
                  >
                    <Edit2 className="w-3 h-3" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-6 w-6"
                    onClick={() => deleteMutation.mutate(tag.id)}
                    data-testid={`button-delete-tag-${tag.id}`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
