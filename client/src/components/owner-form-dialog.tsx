import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { insertOwnerSchema, PipelineStage, type Owner, type InsertOwner } from "@shared/schema";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Loader2 } from "lucide-react";
import { autoPopulateDistrict } from "@shared/postalCodeMapping";

interface OwnerFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  owner?: Owner;
  mode: "create" | "edit";
}

export function OwnerFormDialog({ open, onOpenChange, owner, mode }: OwnerFormDialogProps) {
  const { toast } = useToast();

  const form = useForm<InsertOwner>({
    resolver: zodResolver(insertOwnerSchema),
    defaultValues: {
      name: owner?.name || "",
      phone: owner?.phone || "",
      email: owner?.email || "",
      propertyAddress: owner?.propertyAddress || "",
      postalCode: owner?.postalCode || "",
      district: owner?.district || "",
      leadSource: owner?.leadSource || "",
      referrerName: owner?.referrerName || "",
      pipelineStage: owner?.pipelineStage || PipelineStage.NEW_LEAD,
      isSeniorLivingCandidate: owner?.isSeniorLivingCandidate || false,
    },
  });

  // Watch lead source to conditionally show referrer name field
  const leadSource = form.watch("leadSource");

  // Auto-populate district when postal code changes
  const handlePostalCodeChange = (postalCode: string) => {
    const district = autoPopulateDistrict(postalCode);
    if (district) {
      form.setValue("district", district);
    }
  };

  const mutation = useMutation({
    mutationFn: async (data: InsertOwner) => {
      if (mode === "edit" && owner) {
        return await apiRequest("PUT", `/api/owners/${owner.id}`, data);
      } else {
        return await apiRequest("POST", "/api/owners", data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/owners"] });
      toast({
        title: mode === "create" ? "Owner created" : "Owner updated",
        description: `Successfully ${mode === "create" ? "created" : "updated"} ${form.getValues("name")}.`,
      });
      onOpenChange(false);
      form.reset();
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
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertOwner) => {
    mutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "Add New Owner" : "Edit Owner"}</DialogTitle>
          <DialogDescription>
            {mode === "create" 
              ? "Add a new HDB flat owner to your pipeline. Fill in the details below."
              : "Update the owner's information below."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name *</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="John Tan" 
                        data-testid="input-owner-name"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="+65 9123 4567" 
                        data-testid="input-owner-phone"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input 
                        type="email" 
                        placeholder="john.tan@example.com" 
                        data-testid="input-owner-email"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="leadSource"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Lead Source</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-lead-source">
                          <SelectValue placeholder="Select lead source" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Referral">Referral</SelectItem>
                        <SelectItem value="Cold Call">Cold Call</SelectItem>
                        <SelectItem value="Website">Website</SelectItem>
                        <SelectItem value="Social Media">Social Media</SelectItem>
                        <SelectItem value="Advertisement">Advertisement</SelectItem>
                        <SelectItem value="Walk-in">Walk-in</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {leadSource === "Referral" && (
              <FormField
                control={form.control}
                name="referrerName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Referrer Name *</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Who referred this lead?" 
                        data-testid="input-referrer-name"
                        {...field}
                        value={field.value || ""}
                      />
                    </FormControl>
                    <FormDescription>
                      Name of the person who referred this lead
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="propertyAddress"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Property Address *</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Blk 123 Example Street #12-345" 
                      className="resize-none"
                      rows={3}
                      data-testid="input-owner-address"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Enter street address without postal code
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="postalCode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Postal Code</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="123456" 
                        maxLength={6}
                        data-testid="input-owner-postal-code"
                        {...field}
                        value={field.value || ""}
                        onChange={(e) => {
                          field.onChange(e);
                          handlePostalCodeChange(e.target.value);
                        }}
                      />
                    </FormControl>
                    <FormDescription>
                      6-digit Singapore postal code (auto-fills district)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="district"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>District</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Auto-populated from postal code" 
                        data-testid="input-owner-district"
                        {...field}
                        value={field.value || ""}
                      />
                    </FormControl>
                    <FormDescription>
                      Automatically filled from postal code
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="pipelineStage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Pipeline Stage</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-owner-stage">
                          <SelectValue placeholder="Select a stage" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={PipelineStage.NEW_LEAD}>New Lead</SelectItem>
                        <SelectItem value={PipelineStage.CONTACTED}>Contacted</SelectItem>
                        <SelectItem value={PipelineStage.PROPOSAL_SENT}>Proposal Sent</SelectItem>
                        <SelectItem value={PipelineStage.NEGOTIATING}>Negotiating</SelectItem>
                        <SelectItem value={PipelineStage.WON}>Won</SelectItem>
                        <SelectItem value={PipelineStage.LOST}>Lost</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="isSeniorLivingCandidate"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="checkbox-senior-living"
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>
                        Senior Living Candidate
                      </FormLabel>
                      <FormDescription>
                        Mark if this owner is a potential senior living candidate
                      </FormDescription>
                    </div>
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={mutation.isPending}
                data-testid="button-cancel-owner"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={mutation.isPending}
                data-testid="button-save-owner"
              >
                {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {mode === "create" ? "Create Owner" : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
