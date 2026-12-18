import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { useCreateHabit, getListHabitsQueryKey, getGetDashboardStatsQueryKey } from "@workspace/api-client-react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

const ICONS = ["Target", "Dumbbell", "Book", "Heart", "Brain", "Leaf", "Zap", "Sun", "Moon", "Coffee", "Droplets", "Star", "Flame", "Activity", "Music"];
const COLORS = ["#f97316", "#22c55e", "#3b82f6", "#a855f7", "#ec4899", "#14b8a6", "#eab308", "#ef4444", "#06b6d4", "#6366f1"];
const CATEGORIES = ["Fitness", "Study", "Health", "Mindset", "Finance", "Custom"];
const FREQUENCIES = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "specific_days", label: "Specific Days" },
  { value: "custom", label: "Custom Interval" },
];

const schema = z.object({
  name: z.string().min(1, "Habit name is required").max(100),
  description: z.string().optional(),
  category: z.enum(["Fitness", "Study", "Health", "Mindset", "Finance", "Custom"]),
  icon: z.string(),
  color: z.string(),
  frequency: z.enum(["daily", "weekly", "specific_days", "custom"]),
  targetCount: z.coerce.number().int().min(1).max(100),
  reminderTime: z.string().optional(),
  notes: z.string().optional(),
  startDate: z.string(),
});

type FormValues = z.infer<typeof schema>;

export default function HabitNew() {
  const [, setLocation] = useLocation();
  const qc = useQueryClient();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      description: "",
      category: "Custom",
      icon: "Target",
      color: "#f97316",
      frequency: "daily",
      targetCount: 1,
      reminderTime: "",
      notes: "",
      startDate: format(new Date(), "yyyy-MM-dd"),
    },
  });

  const createHabit = useCreateHabit({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListHabitsQueryKey() });
        qc.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
        setLocation("/habits");
      },
    },
  });

  const selectedColor = form.watch("color");
  const selectedIcon = form.watch("icon");

  const onSubmit = (values: FormValues) => {
    createHabit.mutate({
      data: {
        name: values.name,
        description: values.description || undefined,
        category: values.category,
        icon: values.icon,
        color: values.color,
        frequency: values.frequency,
        targetCount: values.targetCount,
        reminderTime: values.reminderTime || undefined,
        notes: values.notes || undefined,
        startDate: values.startDate,
      },
    });
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => setLocation("/habits")} className="gap-1.5" data-testid="btn-back-habits">
          <ArrowLeft size={14} /> Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold">New Habit</h1>
          <p className="text-sm text-muted-foreground">Define what you want to build</p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Preview */}
          <Card className="border-card-border">
            <CardContent className="pt-5 pb-5">
              <div className="flex items-center gap-4">
                <div
                  className="w-14 h-14 rounded-full flex items-center justify-center text-2xl"
                  style={{ backgroundColor: selectedColor + "22", color: selectedColor }}
                >
                  ●
                </div>
                <div>
                  <p className="font-bold text-lg">{form.watch("name") || "Habit Name"}</p>
                  <p className="text-sm text-muted-foreground">{form.watch("category")} · {form.watch("frequency").replace("_", " ")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Basic Info */}
          <Card className="border-card-border">
            <CardHeader><CardTitle className="text-base">Basic Information</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem>
                  <FormLabel>Habit Name *</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Morning Run, Read 30 minutes" {...field} data-testid="input-habit-name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="description" render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Input placeholder="Optional — what's the goal?" {...field} data-testid="input-habit-description" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="category" render={({ field }) => (
                <FormItem>
                  <FormLabel>Category</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-habit-category">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
            </CardContent>
          </Card>

          {/* Color */}
          <Card className="border-card-border">
            <CardHeader><CardTitle className="text-base">Color Theme</CardTitle></CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-3">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => form.setValue("color", c)}
                    className={cn(
                      "w-8 h-8 rounded-full transition-all border-2",
                      selectedColor === c ? "border-foreground scale-110" : "border-transparent scale-100"
                    )}
                    style={{ backgroundColor: c }}
                    data-testid={`color-${c.replace("#", "")}`}
                  />
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Schedule */}
          <Card className="border-card-border">
            <CardHeader><CardTitle className="text-base">Schedule</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <FormField control={form.control} name="frequency" render={({ field }) => (
                <FormItem>
                  <FormLabel>Frequency</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-habit-frequency">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {FREQUENCIES.map((f) => <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />

              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="targetCount" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Target Count</FormLabel>
                    <FormControl>
                      <Input type="number" min={1} max={100} {...field} data-testid="input-target-count" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={form.control} name="startDate" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Start Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} data-testid="input-start-date" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              <FormField control={form.control} name="reminderTime" render={({ field }) => (
                <FormItem>
                  <FormLabel>Reminder Time (optional)</FormLabel>
                  <FormControl>
                    <Input type="time" {...field} data-testid="input-reminder-time" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </CardContent>
          </Card>

          {/* Notes */}
          <Card className="border-card-border">
            <CardHeader><CardTitle className="text-base">Notes</CardTitle></CardHeader>
            <CardContent>
              <FormField control={form.control} name="notes" render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Textarea placeholder="Why is this habit important to you?" rows={3} {...field} data-testid="textarea-habit-notes" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </CardContent>
          </Card>

          <div className="flex gap-3 pb-8">
            <Button type="button" variant="outline" onClick={() => setLocation("/habits")} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" disabled={createHabit.isPending} className="flex-1" data-testid="btn-create-habit">
              {createHabit.isPending ? <Loader2 size={14} className="animate-spin mr-2" /> : null}
              Create Habit
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
