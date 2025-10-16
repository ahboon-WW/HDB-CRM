import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Building2, Users, CheckCircle2, TrendingUp } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-16 max-w-7xl">
        <div className="text-center space-y-6 mb-16">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Building2 className="h-10 w-10 text-primary" />
            <h1 className="text-4xl md:text-5xl font-semibold text-foreground tracking-tight">
              HDB Owner Outreach CRM
            </h1>
          </div>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Streamline your HDB flat owner outreach. Track leads, manage follow-ups, and close more deals with confidence.
          </p>
          <div className="pt-4">
            <Button 
              size="lg" 
              onClick={() => window.location.href = "/api/login"}
              className="text-base px-8"
              data-testid="button-login"
            >
              Get Started
            </Button>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-16">
          <Card className="p-6 space-y-4">
            <div className="w-12 h-12 rounded-md bg-primary/10 flex items-center justify-center">
              <Users className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-lg font-medium text-card-foreground">Lead Management</h3>
            <p className="text-sm text-muted-foreground">
              Capture and organize HDB owner profiles with comprehensive contact details, property information, and lead sources.
            </p>
          </Card>

          <Card className="p-6 space-y-4">
            <div className="w-12 h-12 rounded-md bg-chart-2/10 flex items-center justify-center">
              <TrendingUp className="h-6 w-6 text-chart-2" />
            </div>
            <h3 className="text-lg font-medium text-card-foreground">Visual Pipeline</h3>
            <p className="text-sm text-muted-foreground">
              Track deals through customizable stages with an intuitive Kanban board. Drag and drop to update progress instantly.
            </p>
          </Card>

          <Card className="p-6 space-y-4">
            <div className="w-12 h-12 rounded-md bg-chart-3/10 flex items-center justify-center">
              <CheckCircle2 className="h-6 w-6 text-chart-3" />
            </div>
            <h3 className="text-lg font-medium text-card-foreground">Task Reminders</h3>
            <p className="text-sm text-muted-foreground">
              Never miss a follow-up. Set due dates for tasks and keep your outreach organized and timely.
            </p>
          </Card>
        </div>

        <div className="text-center">
          <p className="text-sm text-muted-foreground mb-4">
            Secure authentication powered by Replit
          </p>
          <div className="flex flex-wrap justify-center gap-8 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-chart-2" />
              <span>Track up to 1000+ owners</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-chart-2" />
              <span>Real-time updates</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-chart-2" />
              <span>Secure data storage</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
