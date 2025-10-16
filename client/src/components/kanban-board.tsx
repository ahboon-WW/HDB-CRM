import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { PipelineStage, type Owner, type PipelineStageType } from "@shared/schema";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Phone, Mail, MapPin, Calendar, User, Plus } from "lucide-react";
import { Link } from "wouter";
import { TaskFormDialog } from "./task-form-dialog";
import { format } from "date-fns";

const stageConfig: Record<PipelineStageType, { color: string; bgColor: string }> = {
  [PipelineStage.NEW_LEAD]: { color: "text-chart-1", bgColor: "bg-chart-1/10" },
  [PipelineStage.CONTACTED]: { color: "text-chart-5", bgColor: "bg-chart-5/10" },
  [PipelineStage.PROPOSAL_SENT]: { color: "text-chart-3", bgColor: "bg-chart-3/10" },
  [PipelineStage.NEGOTIATING]: { color: "text-primary", bgColor: "bg-primary/10" },
  [PipelineStage.WON]: { color: "text-chart-2", bgColor: "bg-chart-2/10" },
  [PipelineStage.LOST]: { color: "text-destructive", bgColor: "bg-destructive/10" },
};

interface OwnerCardProps {
  owner: Owner;
}

function OwnerCard({ owner }: OwnerCardProps) {
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("ownerId", owner.id);
    e.dataTransfer.setData("currentStage", owner.pipelineStage);
    setIsDragging(true);
  };

  const handleDragEnd = () => {
    setIsDragging(false);
  };

  const config = stageConfig[owner.pipelineStage as PipelineStageType];

  return (
    <>
      <Card
        draggable
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        className={`p-4 cursor-grab active:cursor-grabbing hover-elevate transition-all ${
          isDragging ? "opacity-50" : ""
        }`}
        data-testid={`card-owner-${owner.id}`}
      >
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-2">
            <Link href={`/owner/${owner.id}`}>
              <h4 className="font-medium text-card-foreground hover:text-primary transition-colors line-clamp-1" data-testid={`text-owner-name-${owner.id}`}>
                {owner.name}
              </h4>
            </Link>
            <Badge className={`${config.bgColor} ${config.color} border-0 text-xs shrink-0`}>
              {owner.pipelineStage}
            </Badge>
          </div>

          <div className="space-y-2 text-sm text-muted-foreground">
            {owner.phone && (
              <div className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate" data-testid={`text-owner-phone-${owner.id}`}>{owner.phone}</span>
              </div>
            )}
            {owner.email && (
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate" data-testid={`text-owner-email-${owner.id}`}>{owner.email}</span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="line-clamp-2 text-xs">{owner.propertyAddress}</span>
            </div>
            {owner.leadSource && (
              <div className="flex items-center gap-2">
                <User className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate text-xs">Source: {owner.leadSource}</span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-2 border-t">
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {format(new Date(owner.createdAt!), "MMM d, yyyy")}
            </span>
            <Button
              size="sm"
              variant="ghost"
              onClick={(e) => {
                e.preventDefault();
                setTaskDialogOpen(true);
              }}
              className="h-7 text-xs"
              data-testid={`button-add-task-${owner.id}`}
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Task
            </Button>
          </div>

          {owner.isSeniorLivingCandidate && (
            <Badge variant="outline" className="text-xs">
              Senior Living Candidate
            </Badge>
          )}
        </div>
      </Card>

      <TaskFormDialog
        open={taskDialogOpen}
        onOpenChange={setTaskDialogOpen}
        ownerId={owner.id}
        ownerName={owner.name}
      />
    </>
  );
}

interface PipelineColumnProps {
  stage: PipelineStageType;
  owners: Owner[];
}

function PipelineColumn({ stage, owners }: PipelineColumnProps) {
  const { toast } = useToast();
  const [isDragOver, setIsDragOver] = useState(false);

  const mutation = useMutation({
    mutationFn: async ({ ownerId, newStage }: { ownerId: string; newStage: string }) => {
      return await apiRequest("PUT", `/api/owners/${ownerId}`, { pipelineStage: newStage });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/owners"] });
      toast({
        title: "Stage updated",
        description: "Owner moved to new pipeline stage.",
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
        description: "Failed to update stage. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = "move";
    }
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    const ownerId = e.dataTransfer.getData("ownerId");
    const currentStage = e.dataTransfer.getData("currentStage");

    if (ownerId && currentStage !== stage) {
      mutation.mutate({ ownerId, newStage: stage });
    }
  };

  const config = stageConfig[stage];
  const stageOwners = owners.filter((o) => o.pipelineStage === stage);

  return (
    <div
      className="flex flex-col min-w-[320px] flex-1"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      data-testid={`column-${stage}`}
    >
      <div className={`sticky top-0 z-10 rounded-lg p-4 mb-4 ${config.bgColor}`}>
        <div className="flex items-center justify-between">
          <h3 className={`font-medium ${config.color}`}>{stage}</h3>
          <Badge variant="secondary" className="ml-2">
            {stageOwners.length}
          </Badge>
        </div>
      </div>

      <div
        className={`space-y-3 flex-1 rounded-lg p-2 min-h-[200px] transition-colors ${
          isDragOver ? "bg-muted/50 border-2 border-dashed border-primary" : ""
        }`}
      >
        {stageOwners.length === 0 ? (
          <div className="flex items-center justify-center h-40 text-sm text-muted-foreground">
            No owners in this stage
          </div>
        ) : (
          stageOwners.map((owner) => <OwnerCard key={owner.id} owner={owner} />)
        )}
      </div>
    </div>
  );
}

interface KanbanBoardProps {
  queryString?: string;
}

export function KanbanBoard({ queryString = "" }: KanbanBoardProps) {
  const { toast } = useToast();

  const { data: owners, isLoading, error } = useQuery<Owner[]>({
    queryKey: ["/api/owners", queryString],
  });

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

  if (isLoading) {
    return (
      <div className="flex gap-4 overflow-x-auto pb-4">
        {Object.keys(PipelineStage).map((key) => (
          <div key={key} className="min-w-[320px] flex-1">
            <Skeleton className="h-16 mb-4 rounded-lg" />
            <div className="space-y-3">
              <Skeleton className="h-40 rounded-lg" />
              <Skeleton className="h-40 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const stages = Object.values(PipelineStage);

  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {stages.map((stage) => (
        <PipelineColumn key={stage} stage={stage} owners={owners || []} />
      ))}
    </div>
  );
}
