import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { type OwnerWithTasks, PipelineStage, type Task } from "@shared/schema";
import { isUnauthorizedError } from "@/lib/authUtils";
import {
  ArrowLeft,
  Phone,
  Mail,
  MapPin,
  User,
  Calendar,
  CheckCircle2,
  Clock,
  Plus,
  Edit,
  Building2,
} from "lucide-react";
import { format, isPast } from "date-fns";
import { OwnerFormDialog } from "@/components/owner-form-dialog";
import { TaskFormDialog } from "@/components/task-form-dialog";
import { NotesSection } from "@/components/notes-section";
import { TagSelector } from "@/components/tag-selector";

const stageConfig = {
  [PipelineStage.NEW_LEAD]: { color: "text-chart-1", bgColor: "bg-chart-1/10" },
  [PipelineStage.CONTACTED]: { color: "text-chart-5", bgColor: "bg-chart-5/10" },
  [PipelineStage.PROPOSAL_SENT]: { color: "text-chart-3", bgColor: "bg-chart-3/10" },
  [PipelineStage.NEGOTIATING]: { color: "text-primary", bgColor: "bg-primary/10" },
  [PipelineStage.WON]: { color: "text-chart-2", bgColor: "bg-chart-2/10" },
  [PipelineStage.LOST]: { color: "text-destructive", bgColor: "bg-destructive/10" },
};

function TaskItem({ task, ownerId }: { task: Task; ownerId: string }) {
  const { toast } = useToast();
  const isOverdue = !task.isCompleted && isPast(new Date(task.dueDate));

  const mutation = useMutation({
    mutationFn: async (isCompleted: boolean) => {
      return await apiRequest("PUT", `/api/tasks/${task.id}`, { isCompleted });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/owners", ownerId] });
      toast({
        title: "Task updated",
        description: task.isCompleted ? "Task marked as incomplete" : "Task completed!",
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
        description: "Failed to update task. Please try again.",
        variant: "destructive",
      });
    },
  });

  return (
    <div
      className={`flex items-start gap-3 p-3 rounded-md border ${
        task.isCompleted ? "bg-muted/30" : "bg-card"
      }`}
      data-testid={`task-item-${task.id}`}
    >
      <Checkbox
        checked={task.isCompleted}
        onCheckedChange={(checked) => mutation.mutate(checked as boolean)}
        disabled={mutation.isPending}
        className="mt-1"
        data-testid={`checkbox-task-${task.id}`}
      />
      <div className="flex-1 space-y-1">
        <p
          className={`text-sm ${
            task.isCompleted ? "line-through text-muted-foreground" : "text-card-foreground"
          }`}
        >
          {task.description}
        </p>
        <div className="flex items-center gap-2 text-xs">
          <div
            className={`flex items-center gap-1 ${
              isOverdue ? "text-destructive" : "text-muted-foreground"
            }`}
          >
            <Clock className="h-3 w-3" />
            <span data-testid={`text-task-due-${task.id}`}>
              {format(new Date(task.dueDate), "MMM d, yyyy h:mm a")}
            </span>
            {isOverdue && <Badge variant="destructive" className="text-xs ml-1">Overdue</Badge>}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OwnerDetail() {
  const params = useParams();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const ownerId = params.id as string;

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);

  const { data: owner, isLoading, error } = useQuery<OwnerWithTasks>({
    queryKey: ["/api/owners", ownerId],
  });

  useEffect(() => {
    if (error && isUnauthorizedError(error as Error)) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [error, toast]);

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <Skeleton className="h-8 w-32 mb-6" />
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-1">
            <Skeleton className="h-96 rounded-lg" />
          </div>
          <div className="md:col-span-2">
            <Skeleton className="h-96 rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  if (!owner) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <div className="text-center space-y-4">
          <Building2 className="h-16 w-16 text-muted-foreground mx-auto" />
          <h2 className="text-2xl font-semibold">Owner not found</h2>
          <Button onClick={() => navigate("/")} data-testid="button-back-home">
            Go back to dashboard
          </Button>
        </div>
      </div>
    );
  }

  const config = stageConfig[owner.pipelineStage as keyof typeof stageConfig];
  const completedTasks = owner.tasks?.filter((t) => t.isCompleted) || [];
  const pendingTasks = owner.tasks?.filter((t) => !t.isCompleted) || [];

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      <Button
        variant="ghost"
        onClick={() => navigate("/")}
        className="mb-6"
        data-testid="button-back"
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Pipeline
      </Button>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-1 space-y-6">
          <Card className="p-6 space-y-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h1 className="text-2xl font-semibold mb-2" data-testid="text-owner-name">
                  {owner.name}
                </h1>
                <Badge className={`${config.bgColor} ${config.color} border-0`}>
                  {owner.pipelineStage}
                </Badge>
                
                {owner.tags && owner.tags.length > 0 && (
                  <div className="mt-3">
                    <TagSelector ownerId={owner.id} selectedTags={owner.tags} />
                  </div>
                )}
                {(!owner.tags || owner.tags.length === 0) && (
                  <div className="mt-3">
                    <TagSelector ownerId={owner.id} selectedTags={[]} />
                  </div>
                )}
              </div>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setEditDialogOpen(true)}
                data-testid="button-edit-owner"
              >
                <Edit className="h-4 w-4" />
              </Button>
            </div>

            <div className="space-y-4 text-sm">
              {owner.phone && (
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-md bg-muted flex items-center justify-center shrink-0">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Phone</p>
                    <p className="font-medium" data-testid="text-owner-phone">{owner.phone}</p>
                  </div>
                </div>
              )}

              {owner.email && (
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-md bg-muted flex items-center justify-center shrink-0">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Email</p>
                    <p className="font-medium break-all" data-testid="text-owner-email">{owner.email}</p>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-md bg-muted flex items-center justify-center shrink-0">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Property Address</p>
                  <p className="font-medium" data-testid="text-owner-address">{owner.propertyAddress}</p>
                </div>
              </div>

              {owner.leadSource && (
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-md bg-muted flex items-center justify-center shrink-0">
                    <User className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Lead Source</p>
                    <p className="font-medium">{owner.leadSource}</p>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-md bg-muted flex items-center justify-center shrink-0">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Added</p>
                  <p className="font-medium">
                    {format(new Date(owner.createdAt!), "MMMM d, yyyy")}
                  </p>
                </div>
              </div>

              {owner.isSeniorLivingCandidate && (
                <Badge variant="outline" className="w-full justify-center">
                  Senior Living Candidate
                </Badge>
              )}
            </div>
          </Card>
        </div>

        <div className="md:col-span-2 space-y-6">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-medium">Follow-Up Tasks</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  {pendingTasks.length} pending, {completedTasks.length} completed
                </p>
              </div>
              <Button onClick={() => setTaskDialogOpen(true)} data-testid="button-add-task">
                <Plus className="h-4 w-4 mr-2" />
                Add Task
              </Button>
            </div>

            <div className="space-y-4">
              {pendingTasks.length === 0 && completedTasks.length === 0 ? (
                <div className="text-center py-12">
                  <CheckCircle2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-sm text-muted-foreground">
                    No tasks yet. Create your first follow-up task to stay organized.
                  </p>
                </div>
              ) : (
                <>
                  {pendingTasks.length > 0 && (
                    <div>
                      <h3 className="text-sm font-medium text-muted-foreground mb-3">
                        Pending Tasks
                      </h3>
                      <div className="space-y-2">
                        {pendingTasks.map((task) => (
                          <TaskItem key={task.id} task={task} ownerId={ownerId} />
                        ))}
                      </div>
                    </div>
                  )}

                  {completedTasks.length > 0 && (
                    <div>
                      <h3 className="text-sm font-medium text-muted-foreground mb-3">
                        Completed Tasks
                      </h3>
                      <div className="space-y-2">
                        {completedTasks.map((task) => (
                          <TaskItem key={task.id} task={task} ownerId={ownerId} />
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </Card>

          <NotesSection ownerId={ownerId} />
        </div>
      </div>

      <OwnerFormDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        owner={owner}
        mode="edit"
      />

      <TaskFormDialog
        open={taskDialogOpen}
        onOpenChange={setTaskDialogOpen}
        ownerId={ownerId}
        ownerName={owner.name}
      />
    </div>
  );
}
