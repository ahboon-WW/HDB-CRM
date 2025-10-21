import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";
import { KanbanBoard } from "@/components/kanban-board";
import { OwnerFormDialog } from "@/components/owner-form-dialog";
import { SearchFilters } from "@/components/search-filters";
import { TagManagementDialog } from "@/components/tag-management-dialog";
import { type Owner, type Task, PipelineStage } from "@shared/schema";
import { Plus, TrendingUp, Users, Clock, Trophy, LogOut, User as UserIcon, BarChart3, Tags as TagsIcon, Calendar as CalendarIcon, UserCheck } from "lucide-react";
import { Link } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function Dashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [ownerDialogOpen, setOwnerDialogOpen] = useState(false);
  const [tagDialogOpen, setTagDialogOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<{ 
    stages?: string[]; 
    leadSources?: string[];
    tags?: string[];
    districts?: string[];
    seniorLiving?: boolean;
  }>({});

  // Debounce search to avoid too many API calls
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Build query string
  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (filters.stages && filters.stages.length > 0) {
      filters.stages.forEach(stage => params.append("stages", stage));
    }
    if (filters.leadSources && filters.leadSources.length > 0) {
      filters.leadSources.forEach(source => params.append("leadSources", source));
    }
    if (filters.tags && filters.tags.length > 0) {
      filters.tags.forEach(tag => params.append("tags", tag));
    }
    if (filters.districts && filters.districts.length > 0) {
      filters.districts.forEach(district => params.append("districts", district));
    }
    if (filters.seniorLiving) {
      params.set("seniorLiving", "true");
    }
    const qs = params.toString();
    return qs ? `?${qs}` : "";
  }, [debouncedSearch, filters]);

  const { data: owners, error: ownersError } = useQuery<Owner[]>({
    queryKey: ["/api/owners", queryString],
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/auth/logout", {});
    },
    onSuccess: () => {
      queryClient.clear();
      window.location.reload();
    },
  });

  useEffect(() => {
    if (ownersError && isUnauthorizedError(ownersError as Error)) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Please login again.",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.reload();
      }, 500);
    }
  }, [ownersError, toast]);

  const totalOwners = owners?.length || 0;
  const wonDeals = owners?.filter((o) => o.pipelineStage === PipelineStage.WON).length || 0;
  const activeLeads = owners?.filter(
    (o) =>
      o.pipelineStage !== PipelineStage.WON && o.pipelineStage !== PipelineStage.LOST
  ).length || 0;

  const winRate = totalOwners > 0 ? Math.round((wonDeals / totalOwners) * 100) : 0;

  const getInitials = (name?: string | null) => {
    if (!name) return "U";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const displayName =
    user?.firstName && user?.lastName
      ? `${user.firstName} ${user.lastName}`
      : user?.email || "User";

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-primary-foreground" />
              </div>
              <h1 className="text-xl font-semibold">HDB Owner CRM</h1>
            </div>

            <div className="flex items-center gap-3">
              <Link href="/analytics">
                <Button variant="outline" data-testid="button-analytics">
                  <BarChart3 className="h-4 w-4 mr-2" />
                  Analytics
                </Button>
              </Link>
              
              <Link href="/referrals">
                <Button variant="outline" data-testid="button-referrals">
                  <UserCheck className="h-4 w-4 mr-2" />
                  Referrals
                </Button>
              </Link>
              
              <Link href="/calendar">
                <Button variant="outline" data-testid="button-calendar">
                  <CalendarIcon className="h-4 w-4 mr-2" />
                  Calendar
                </Button>
              </Link>
              
              {user?.role === 'admin' && (
                <Link href="/teams">
                  <Button variant="outline" data-testid="button-teams">
                    <Users className="h-4 w-4 mr-2" />
                    Teams
                  </Button>
                </Link>
              )}
              
              <Button variant="outline" onClick={() => setTagDialogOpen(true)} data-testid="button-manage-tags">
                <TagsIcon className="h-4 w-4 mr-2" />
                Manage Tags
              </Button>
              
              <Button onClick={() => setOwnerDialogOpen(true)} data-testid="button-add-owner">
                <Plus className="h-4 w-4 mr-2" />
                Add Owner
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="rounded-full" data-testid="button-user-menu">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={user?.profileImageUrl || undefined} />
                      <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                        {getInitials(displayName)}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium" data-testid="text-user-name">{displayName}</p>
                      {user?.email && (
                        <p className="text-xs text-muted-foreground truncate" data-testid="text-user-email">
                          {user.email}
                        </p>
                      )}
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    onClick={() => logoutMutation.mutate()} 
                    className="cursor-pointer"
                    data-testid="button-logout"
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Owners</p>
                <p className="text-3xl font-semibold mt-2" data-testid="stat-total-owners">{totalOwners}</p>
              </div>
              <div className="w-12 h-12 rounded-md bg-chart-1/10 flex items-center justify-center">
                <Users className="h-6 w-6 text-chart-1" />
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Leads</p>
                <p className="text-3xl font-semibold mt-2" data-testid="stat-active-leads">{activeLeads}</p>
              </div>
              <div className="w-12 h-12 rounded-md bg-primary/10 flex items-center justify-center">
                <Clock className="h-6 w-6 text-primary" />
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Won Deals</p>
                <p className="text-3xl font-semibold mt-2" data-testid="stat-won-deals">{wonDeals}</p>
              </div>
              <div className="w-12 h-12 rounded-md bg-chart-2/10 flex items-center justify-center">
                <Trophy className="h-6 w-6 text-chart-2" />
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Win Rate</p>
                <p className="text-3xl font-semibold mt-2" data-testid="stat-win-rate">{winRate}%</p>
              </div>
              <div className="w-12 h-12 rounded-md bg-chart-3/10 flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-chart-3" />
              </div>
            </div>
          </Card>
        </div>

        <div className="mb-6">
          <SearchFilters 
            onSearchChange={setSearch}
            onFiltersChange={setFilters}
            activeFilters={filters}
          />
        </div>

        <div className="mb-6">
          <h2 className="text-2xl font-semibold mb-2">Sales Pipeline</h2>
          <p className="text-muted-foreground">
            Drag and drop owners between stages to track their progress
          </p>
        </div>

        <KanbanBoard queryString={queryString} />
      </main>

      <OwnerFormDialog
        open={ownerDialogOpen}
        onOpenChange={setOwnerDialogOpen}
        mode="create"
      />
      
      <TagManagementDialog
        open={tagDialogOpen}
        onOpenChange={setTagDialogOpen}
      />
    </div>
  );
}
