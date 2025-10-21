import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Users, TrendingUp, Award, Calendar } from "lucide-react";
import type { Owner } from "@shared/schema";

interface ReferrerStats {
  referrerName: string;
  totalLeads: number;
  wonLeads: number;
  successRate: number;
  mostRecentDate: string;
  leads: Owner[];
}

export default function ReferralsPage() {
  const { data: owners, isLoading } = useQuery<Owner[]>({
    queryKey: ["/api/owners"],
  });

  // Calculate referrer statistics
  const referrerStats: ReferrerStats[] = [];
  
  if (owners) {
    const referrerMap = new Map<string, Owner[]>();
    
    // Group owners by referrer name
    owners.forEach(owner => {
      if (owner.leadSource === "Referral" && owner.referrerName) {
        if (!referrerMap.has(owner.referrerName)) {
          referrerMap.set(owner.referrerName, []);
        }
        referrerMap.get(owner.referrerName)!.push(owner);
      }
    });
    
    // Calculate stats for each referrer
    referrerMap.forEach((leads, referrerName) => {
      const wonLeads = leads.filter(lead => lead.pipelineStage === "Won").length;
      const totalLeads = leads.length;
      const successRate = totalLeads > 0 ? (wonLeads / totalLeads) * 100 : 0;
      const mostRecentDate = leads.reduce((latest, lead) => {
        const leadDate = new Date(lead.createdAt || 0);
        return leadDate > latest ? leadDate : latest;
      }, new Date(0));
      
      referrerStats.push({
        referrerName,
        totalLeads,
        wonLeads,
        successRate,
        mostRecentDate: mostRecentDate.toISOString(),
        leads,
      });
    });
    
    // Sort by total leads (most referrals first)
    referrerStats.sort((a, b) => b.totalLeads - a.totalLeads);
  }

  const totalReferrals = referrerStats.reduce((sum, stat) => sum + stat.totalLeads, 0);
  const totalWonReferrals = referrerStats.reduce((sum, stat) => sum + stat.wonLeads, 0);
  const averageSuccessRate = referrerStats.length > 0
    ? referrerStats.reduce((sum, stat) => sum + stat.successRate, 0) / referrerStats.length
    : 0;

  if (isLoading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div>
          <Skeleton className="h-8 w-64 mb-2" />
          <Skeleton className="h-4 w-96" />
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6" data-testid="page-referrals">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Referral Analytics</h1>
        <p className="text-muted-foreground mt-2">
          Track performance of referrers and identify your best sources
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Referrals</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-referrals">{totalReferrals}</div>
            <p className="text-xs text-muted-foreground mt-1">
              From {referrerStats.length} referrer{referrerStats.length !== 1 ? 's' : ''}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Successful Referrals</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-won-referrals">{totalWonReferrals}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Converted to Won status
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Success Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-avg-success-rate">
              {averageSuccessRate.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Across all referrers
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Referrer Performance Table */}
      <Card>
        <CardHeader>
          <CardTitle>Referrer Performance</CardTitle>
          <CardDescription>
            Track which referrers bring in the most successful leads
          </CardDescription>
        </CardHeader>
        <CardContent>
          {referrerStats.length === 0 ? (
            <div className="text-center py-12">
              <Users className="mx-auto h-12 w-12 text-muted-foreground opacity-50" />
              <h3 className="mt-4 text-lg font-semibold">No referrals yet</h3>
              <p className="text-sm text-muted-foreground mt-2">
                Referrals will appear here when you add owners with "Referral" as the lead source
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Referrer Name</TableHead>
                    <TableHead className="text-center">Total Leads</TableHead>
                    <TableHead className="text-center">Won Leads</TableHead>
                    <TableHead className="text-center">Success Rate</TableHead>
                    <TableHead>Most Recent</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {referrerStats.map((stat) => (
                    <TableRow key={stat.referrerName} data-testid={`row-referrer-${stat.referrerName}`}>
                      <TableCell className="font-medium">
                        {stat.referrerName}
                      </TableCell>
                      <TableCell className="text-center" data-testid={`text-total-${stat.referrerName}`}>
                        <Badge variant="secondary">{stat.totalLeads}</Badge>
                      </TableCell>
                      <TableCell className="text-center" data-testid={`text-won-${stat.referrerName}`}>
                        <Badge variant="default">{stat.wonLeads}</Badge>
                      </TableCell>
                      <TableCell className="text-center" data-testid={`text-rate-${stat.referrerName}`}>
                        <Badge 
                          variant={stat.successRate >= 50 ? "default" : "secondary"}
                          className={stat.successRate >= 50 ? "bg-green-600 hover:bg-green-700" : ""}
                        >
                          {stat.successRate.toFixed(1)}%
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Calendar className="h-3 w-3" />
                          {new Date(stat.mostRecentDate).toLocaleDateString()}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
