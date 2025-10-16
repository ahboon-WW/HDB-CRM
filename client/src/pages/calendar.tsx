import { useQuery, useMutation } from "@tanstack/react-query";
import { Calendar, momentLocalizer, View } from "react-big-calendar";
import withDragAndDrop from "react-big-calendar/lib/addons/dragAndDrop";
import moment from "moment";
import "react-big-calendar/lib/css/react-big-calendar.css";
import "react-big-calendar/lib/addons/dragAndDrop/styles.css";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Plus, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Task, OwnerWithTasks, InsertTask } from "@shared/schema";
import { insertTaskSchema } from "@shared/schema";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";

const localizer = momentLocalizer(moment);
const DnDCalendar = withDragAndDrop(Calendar);

interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  resource: Task;
  ownerName?: string;
}

export default function CalendarPage() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [view, setView] = useState<View>("month");
  const [date, setDate] = useState(new Date());
  const [quickTaskDialogOpen, setQuickTaskDialogOpen] = useState(false);

  // Form for quick task creation
  const form = useForm<InsertTask>({
    resolver: zodResolver(insertTaskSchema),
    defaultValues: {
      ownerId: "",
      description: "",
      dueDate: new Date(),
      isCompleted: false,
    },
  });

  // Fetch all owners with tasks
  const { data: owners = [], isLoading } = useQuery<OwnerWithTasks[]>({
    queryKey: ["/api/owners"],
  });

  // Convert tasks to calendar events
  const events: CalendarEvent[] = owners.flatMap(owner => 
    (owner.tasks || [])
      .filter((task: Task) => task.dueDate)
      .map((task: Task) => ({
        id: task.id,
        title: task.description,
        start: new Date(task.dueDate!),
        end: new Date(task.dueDate!),
        resource: task,
        ownerName: owner.name,
      }))
  );

  // Get event style based on task status
  const eventStyleGetter = (event: CalendarEvent) => {
    const task: Task = event.resource;
    const isOverdue = !task.isCompleted && task.dueDate && new Date(task.dueDate) < new Date();
    
    let backgroundColor = "hsl(var(--primary))";
    
    if (task.isCompleted) {
      backgroundColor = "hsl(var(--muted))";
    } else if (isOverdue) {
      backgroundColor = "hsl(var(--destructive))";
    }

    return {
      style: {
        backgroundColor,
        borderRadius: "4px",
        opacity: task.isCompleted ? 0.6 : 1,
        color: "hsl(var(--primary-foreground))",
        border: "0px",
        display: "block",
      },
    };
  };

  // Handle event selection - navigate to owner detail page
  const handleSelectEvent = (event: CalendarEvent) => {
    const ownerId = event.resource.ownerId;
    setLocation(`/owner/${ownerId}`);
  };

  // Handle slot selection for quick task creation
  const handleSelectSlot = ({ start, end }: { start: Date; end: Date }) => {
    form.reset({
      ownerId: "",
      description: "",
      dueDate: start,
      isCompleted: false,
    });
    setQuickTaskDialogOpen(true);
  };

  // Mutation to create task
  const createTaskMutation = useMutation({
    mutationFn: async (data: { ownerId: string; description: string; dueDate: Date }) => {
      return await apiRequest("POST", "/api/tasks", {
        ownerId: data.ownerId,
        description: data.description,
        dueDate: data.dueDate.toISOString(),
        isCompleted: false,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/owners"] });
      toast({
        title: "Task created",
        description: "Follow-up task has been added successfully.",
      });
      setQuickTaskDialogOpen(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create task",
        variant: "destructive",
      });
    },
  });

  // Mutation to update task due date (drag and drop)
  const updateTaskMutation = useMutation({
    mutationFn: async ({ taskId, dueDate }: { taskId: string; dueDate: Date }) => {
      return await apiRequest("PUT", `/api/tasks/${taskId}`, { dueDate: dueDate.toISOString() });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/owners"] });
      toast({
        title: "Task rescheduled",
        description: "Task due date has been updated.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to reschedule task",
        variant: "destructive",
      });
    },
  });

  // Handle event drag and drop
  const handleEventDrop = ({ event, start }: any) => {
    updateTaskMutation.mutate({
      taskId: event.id,
      dueDate: start,
    });
  };

  // Handle quick task submission
  const handleQuickTaskSubmit = (data: InsertTask) => {
    createTaskMutation.mutate({
      ownerId: data.ownerId,
      description: data.description,
      dueDate: data.dueDate,
    });
  };

  // Navigate calendar
  const onNavigate = (newDate: Date) => {
    setDate(newDate);
  };

  const onView = (newView: View) => {
    setView(newView);
  };

  // Navigate to today
  const goToToday = () => {
    setDate(new Date());
  };

  // Navigate previous/next
  const goToPrevious = () => {
    if (view === "month") {
      setDate(moment(date).subtract(1, "month").toDate());
    } else if (view === "week") {
      setDate(moment(date).subtract(1, "week").toDate());
    } else {
      setDate(moment(date).subtract(1, "day").toDate());
    }
  };

  const goToNext = () => {
    if (view === "month") {
      setDate(moment(date).add(1, "month").toDate());
    } else if (view === "week") {
      setDate(moment(date).add(1, "week").toDate());
    } else {
      setDate(moment(date).add(1, "day").toDate());
    }
  };

  return (
    <div className="h-full flex flex-col p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <h1 className="text-3xl font-bold">Calendar</h1>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={goToPrevious}
              data-testid="button-calendar-prev"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              onClick={goToToday}
              data-testid="button-calendar-today"
            >
              Today
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={goToNext}
              data-testid="button-calendar-next"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <div className="flex gap-1">
          <Button
            variant={view === "month" ? "default" : "outline"}
            size="sm"
            onClick={() => onView("month")}
            data-testid="button-view-month"
          >
            Month
          </Button>
          <Button
            variant={view === "week" ? "default" : "outline"}
            size="sm"
            onClick={() => onView("week")}
            data-testid="button-view-week"
          >
            Week
          </Button>
          <Button
            variant={view === "day" ? "default" : "outline"}
            size="sm"
            onClick={() => onView("day")}
            data-testid="button-view-day"
          >
            Day
          </Button>
        </div>
      </div>

      <Card className="flex-1 p-4">
        {isLoading ? (
          <div className="h-full flex items-center justify-center">
            <p className="text-muted-foreground">Loading calendar...</p>
          </div>
        ) : (
          <DnDCalendar
            localizer={localizer}
            events={events}
            startAccessor={"start" as any}
            endAccessor={"end" as any}
            style={{ height: "100%" }}
            view={view}
            date={date}
            onNavigate={onNavigate}
            onView={onView}
            onSelectEvent={handleSelectEvent as any}
            onSelectSlot={handleSelectSlot as any}
            onEventDrop={handleEventDrop}
            eventPropGetter={eventStyleGetter as any}
            views={["month", "week", "day"]}
            toolbar={false}
            selectable
            resizable={false}
            draggableAccessor={() => true}
          />
        )}
      </Card>

      <Dialog open={quickTaskDialogOpen} onOpenChange={setQuickTaskDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Quick Task Creation</DialogTitle>
            <DialogDescription>
              Create a new task for a specific owner
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleQuickTaskSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="ownerId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Owner *</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger data-testid="select-quick-task-owner">
                          <SelectValue placeholder="Select an owner" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {owners.map((owner) => (
                          <SelectItem key={owner.id} value={owner.id}>
                            {owner.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Task Description *</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Follow up on proposal discussion..."
                        className="resize-none"
                        rows={3}
                        data-testid="input-quick-task-description"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="dueDate"
                render={({ field }) => {
                  const getDateValue = () => {
                    if (!field.value) return "";
                    if (field.value instanceof Date && !isNaN(field.value.getTime())) {
                      return field.value.toISOString().slice(0, 16);
                    }
                    return "";
                  };

                  return (
                    <FormItem>
                      <FormLabel>Due Date *</FormLabel>
                      <FormControl>
                        <Input
                          type="datetime-local"
                          data-testid="input-quick-task-date"
                          value={getDateValue()}
                          onChange={(e) => field.onChange(new Date(e.target.value))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  );
                }}
              />

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setQuickTaskDialogOpen(false)}
                  disabled={createTaskMutation.isPending}
                  data-testid="button-cancel-quick-task"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createTaskMutation.isPending}
                  data-testid="button-create-quick-task"
                >
                  {createTaskMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Create Task
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
