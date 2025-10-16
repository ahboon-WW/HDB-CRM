import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { type NoteWithUser } from "@shared/schema";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Plus, MessageSquare, Pin, Trash2, Edit, X, Check } from "lucide-react";
import { format } from "date-fns";

interface NoteItemProps {
  note: NoteWithUser;
  ownerId: string;
}

function NoteItem({ note, ownerId }: NoteItemProps) {
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(note.content);

  const updateMutation = useMutation({
    mutationFn: async (data: { content?: string; isPinned?: boolean }) => {
      return await apiRequest("PUT", `/api/notes/${note.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/owners", ownerId, "notes"] });
      setIsEditing(false);
      toast({
        title: "Note updated",
        description: "Your note has been updated successfully.",
      });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to update note. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("DELETE", `/api/notes/${note.id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/owners", ownerId, "notes"] });
      toast({
        title: "Note deleted",
        description: "Your note has been deleted.",
      });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to delete note. Please try again.",
        variant: "destructive",
      });
    },
  });

  const authorName =
    note.user.firstName && note.user.lastName
      ? `${note.user.firstName} ${note.user.lastName}`
      : note.user.email;

  return (
    <div
      className={`p-4 rounded-md border ${note.isPinned ? "border-primary bg-primary/5" : "bg-card"}`}
      data-testid={`note-item-${note.id}`}
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium">{authorName}</p>
            {note.isPinned && <Pin className="h-3 w-3 text-primary" />}
          </div>
          <p className="text-xs text-muted-foreground">
            {format(new Date(note.createdAt!), "MMM d, yyyy 'at' h:mm a")}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            onClick={() => updateMutation.mutate({ isPinned: !note.isPinned })}
            disabled={updateMutation.isPending}
            data-testid={`button-pin-note-${note.id}`}
          >
            <Pin className={`h-3 w-3 ${note.isPinned ? "fill-current" : ""}`} />
          </Button>
          {!isEditing && (
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7"
              onClick={() => setIsEditing(true)}
              data-testid={`button-edit-note-${note.id}`}
            >
              <Edit className="h-3 w-3" />
            </Button>
          )}
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-destructive"
            onClick={() => {
              if (confirm("Are you sure you want to delete this note?")) {
                deleteMutation.mutate();
              }
            }}
            disabled={deleteMutation.isPending}
            data-testid={`button-delete-note-${note.id}`}
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      </div>

      {isEditing ? (
        <div className="space-y-2">
          <Textarea
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            rows={3}
            data-testid={`textarea-edit-note-${note.id}`}
          />
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => updateMutation.mutate({ content: editContent })}
              disabled={updateMutation.isPending || !editContent.trim()}
              data-testid={`button-save-note-${note.id}`}
            >
              <Check className="h-3 w-3 mr-1" />
              Save
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setIsEditing(false);
                setEditContent(note.content);
              }}
              data-testid={`button-cancel-edit-note-${note.id}`}
            >
              <X className="h-3 w-3 mr-1" />
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-sm whitespace-pre-wrap" data-testid={`text-note-content-${note.id}`}>
          {note.content}
        </p>
      )}
    </div>
  );
}

interface NotesSectionProps {
  ownerId: string;
}

export function NotesSection({ ownerId }: NotesSectionProps) {
  const { toast } = useToast();
  const [newNote, setNewNote] = useState("");

  const { data: notes, isLoading } = useQuery<NoteWithUser[]>({
    queryKey: ["/api/owners", ownerId, "notes"],
  });

  const createMutation = useMutation({
    mutationFn: async (content: string) => {
      return await apiRequest("POST", `/api/owners/${ownerId}/notes`, { content });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/owners", ownerId, "notes"] });
      setNewNote("");
      toast({
        title: "Note added",
        description: "Your note has been added successfully.",
      });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to add note. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleAddNote = () => {
    if (!newNote.trim()) return;
    createMutation.mutate(newNote);
  };

  const pinnedNotes = notes?.filter((n) => n.isPinned) || [];
  const regularNotes = notes?.filter((n) => !n.isPinned) || [];

  return (
    <Card className="p-6">
      <div className="mb-6">
        <h2 className="text-lg font-medium mb-1">Notes & Comments</h2>
        <p className="text-sm text-muted-foreground">
          {notes?.length || 0} {notes?.length === 1 ? "note" : "notes"}
        </p>
      </div>

      <div className="space-y-4 mb-6">
        <Textarea
          placeholder="Add a note..."
          value={newNote}
          onChange={(e) => setNewNote(e.target.value)}
          rows={3}
          data-testid="textarea-new-note"
        />
        <Button
          onClick={handleAddNote}
          disabled={createMutation.isPending || !newNote.trim()}
          data-testid="button-add-note"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Note
        </Button>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          <div className="text-center py-8">
            <p className="text-sm text-muted-foreground">Loading notes...</p>
          </div>
        ) : notes && notes.length > 0 ? (
          <>
            {pinnedNotes.length > 0 && (
              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-3">Pinned Notes</h3>
                <div className="space-y-3">
                  {pinnedNotes.map((note) => (
                    <NoteItem key={note.id} note={note} ownerId={ownerId} />
                  ))}
                </div>
              </div>
            )}

            {regularNotes.length > 0 && (
              <div>
                {pinnedNotes.length > 0 && (
                  <h3 className="text-sm font-medium text-muted-foreground mb-3">All Notes</h3>
                )}
                <div className="space-y-3">
                  {regularNotes.map((note) => (
                    <NoteItem key={note.id} note={note} ownerId={ownerId} />
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12">
            <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-sm text-muted-foreground">
              No notes yet. Add your first note to track important information.
            </p>
          </div>
        )}
      </div>
    </Card>
  );
}
