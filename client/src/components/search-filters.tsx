import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Filter, X } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { PipelineStage } from "@shared/schema";

interface SearchFiltersProps {
  onSearchChange: (search: string) => void;
  onFiltersChange: (filters: { stages?: string[]; leadSources?: string[] }) => void;
  activeFilters: { stages?: string[]; leadSources?: string[] };
}

const LEAD_SOURCES = ["Referral", "Cold Call", "Website", "Social Media", "Advertisement", "Walk-in"];

export function SearchFilters({ onSearchChange, onFiltersChange, activeFilters }: SearchFiltersProps) {
  const [search, setSearch] = useState("");
  const [selectedStages, setSelectedStages] = useState<string[]>(activeFilters.stages || []);
  const [selectedSources, setSelectedSources] = useState<string[]>(activeFilters.leadSources || []);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    onSearchChange(value);
  };

  const handleStageToggle = (stage: string) => {
    const newStages = selectedStages.includes(stage)
      ? selectedStages.filter(s => s !== stage)
      : [...selectedStages, stage];
    setSelectedStages(newStages);
    onFiltersChange({ ...activeFilters, stages: newStages.length > 0 ? newStages : undefined });
  };

  const handleSourceToggle = (source: string) => {
    const newSources = selectedSources.includes(source)
      ? selectedSources.filter(s => s !== source)
      : [...selectedSources, source];
    setSelectedSources(newSources);
    onFiltersChange({ ...activeFilters, leadSources: newSources.length > 0 ? newSources : undefined });
  };

  const clearAllFilters = () => {
    setSelectedStages([]);
    setSelectedSources([]);
    setSearch("");
    onSearchChange("");
    onFiltersChange({});
  };

  const hasActiveFilters = selectedStages.length > 0 || selectedSources.length > 0 || search.length > 0;
  const filterCount = selectedStages.length + selectedSources.length;

  return (
    <div className="flex items-center gap-2">
      <div className="relative flex-1 max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search owners by name, email, phone, or address..."
          value={search}
          onChange={(e) => handleSearchChange(e.target.value)}
          className="pl-9"
          data-testid="input-search"
        />
      </div>

      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" className="gap-2" data-testid="button-filters">
            <Filter className="h-4 w-4" />
            Filters
            {filterCount > 0 && (
              <span className="ml-1 rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">
                {filterCount}
              </span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-80" align="end">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-medium">Filters</h4>
              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearAllFilters}
                  className="h-auto p-1 text-xs"
                  data-testid="button-clear-filters"
                >
                  Clear all
                </Button>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <Label className="text-sm font-medium mb-2 block">Pipeline Stage</Label>
                <div className="space-y-2">
                  {Object.values(PipelineStage).map((stage) => (
                    <div key={stage} className="flex items-center space-x-2">
                      <Checkbox
                        id={`stage-${stage}`}
                        checked={selectedStages.includes(stage)}
                        onCheckedChange={() => handleStageToggle(stage)}
                        data-testid={`checkbox-stage-${stage.toLowerCase().replace(/\s+/g, '-')}`}
                      />
                      <label
                        htmlFor={`stage-${stage}`}
                        className="text-sm cursor-pointer"
                      >
                        {stage}
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium mb-2 block">Lead Source</Label>
                <div className="space-y-2">
                  {LEAD_SOURCES.map((source) => (
                    <div key={source} className="flex items-center space-x-2">
                      <Checkbox
                        id={`source-${source}`}
                        checked={selectedSources.includes(source)}
                        onCheckedChange={() => handleSourceToggle(source)}
                        data-testid={`checkbox-source-${source.toLowerCase().replace(/\s+/g, '-')}`}
                      />
                      <label
                        htmlFor={`source-${source}`}
                        className="text-sm cursor-pointer"
                      >
                        {source}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </PopoverContent>
      </Popover>

      {hasActiveFilters && (
        <Button
          variant="ghost"
          size="icon"
          onClick={clearAllFilters}
          className="h-9 w-9"
          data-testid="button-clear-all"
        >
          <X className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
