import { useState } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListHabits, useDeleteHabit, useUpdateHabit, useCreateHabit,
  getListHabitsQueryKey
} from "@workspace/api-client-react";
import {
  Plus, Trash2, Edit2, Flame, Target, CheckCircle, Circle,
  Filter, Search, MoreVertical, X, Loader2
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const CATEGORIES = ["All", "Fitness", "Study", "Health", "Mindset", "Finance", "Custom"];
const CATEGORY_COLORS: Record<string, string> = {
  Fitness: "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300",
  Study: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  Health: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
  Mindset: "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
  Finance: "bg-yellow-100 text-yellow-700 dark:bg-yellow-950 dark:text-yellow-300",
  Custom: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
};

interface EditDialogProps {
  habit: { id: number; name: string; description?: string | null; isActive: boolean };
  open: boolean;
  onClose: () => void;
}

function EditDialog({ habit, open, onClose }: EditDialogProps) {
  const qc = useQueryClient();
  const [name, setName] = useState(habit.name);
  const [description, setDescription] = useState(habit.description ?? "");
  const [isActive, setIsActive] = useState(habit.isActive);

  const update = useUpdateHabit({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListHabitsQueryKey() });
        onClose();
      },
    },
  });

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Habit</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="edit-name">Habit Name</Label>
            <Input id="edit-name" value={name} onChange={(e) => setName(e.target.value)} data-testid="input-edit-name" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-desc">Description</Label>
            <Input id="edit-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional description" data-testid="input-edit-description" />
          </div>
          <div className="flex items-center gap-3">
            <Switch checked={isActive} onCheckedChange={setIsActive} id="edit-active" data-testid="switch-edit-active" />
            <Label htmlFor="edit-active">Active</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            onClick={() => update.mutate({ id: habit.id, data: { name, description, isActive } })}
            disabled={update.isPending || !name.trim()}
            data-testid="btn-save-habit"
          >
            {update.isPending ? <Loader2 size={14} className="animate-spin mr-1" /> : null}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function Habits() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [editHabit, setEditHabit] = useState<{ id: number; name: string; description?: string | null; isActive: boolean } | null>(null);

  const { data: habits, isLoading } = useListHabits();
  const deleteHabit = useDeleteHabit({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListHabitsQueryKey() });
        setDeleteId(null);
      },
    },
  });

  const filtered = (habits ?? []).filter((h) => {
    const matchCat = category === "All" || h.category === category;
    const matchSearch = h.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const active = filtered.filter((h) => h.isActive);
  const inactive = filtered.filter((h) => !h.isActive);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">My Habits</h1>
          <p className="text-muted-foreground text-sm">{habits?.length ?? 0} total habits</p>
        </div>
        <Link href="/habits/new">
          <Button className="gap-1.5 shrink-0" data-testid="btn-add-habit">
            <Plus size={16} />
            <span className="hidden xs:inline sm:inline">Add Habit</span>
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        <div className="relative flex-1 min-w-0">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search habits..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            data-testid="input-search-habits"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <X size={14} />
            </button>
          )}
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-28 sm:w-40 shrink-0" data-testid="select-category-filter">
            <Filter size={13} className="mr-1 text-muted-foreground shrink-0" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>{c}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <Target size={40} className="text-muted-foreground mx-auto mb-3 opacity-40" />
          <p className="text-muted-foreground font-medium mb-4">
            {habits?.length === 0 ? "No habits yet. Start building." : "No habits match your filter."}
          </p>
          {habits?.length === 0 && (
            <Link href="/habits/new">
              <Button className="gap-2" data-testid="btn-first-habit-empty">
                <Plus size={14} /> Create your first habit
              </Button>
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {active.length > 0 && (
            <div>
              <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">Active ({active.length})</h2>
              <div className="space-y-2">
                <AnimatePresence>
                  {active.map((habit, i) => (
                    <motion.div
                      key={habit.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ delay: i * 0.04, duration: 0.3 }}
                      data-testid={`habit-item-${habit.id}`}
                    >
                      <Card className="border-card-border hover:border-primary/30 transition-colors">
                        <CardContent className="p-4">
                          <div className="flex items-center gap-4">
                            <div
                              className="w-10 h-10 rounded-full flex items-center justify-center text-base flex-shrink-0"
                              style={{ backgroundColor: habit.color + "22", color: habit.color }}
                            >
                              <CheckCircle size={18} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="font-semibold text-sm">{habit.name}</p>
                                <Badge variant="secondary" className={cn("text-xs font-normal", CATEGORY_COLORS[habit.category])}>
                                  {habit.category}
                                </Badge>
                              </div>
                              <p className="text-xs text-muted-foreground mt-0.5 capitalize">
                                {habit.frequency.replace("_", " ")} · Target: {habit.targetCount}x
                                {habit.reminderTime && ` · Reminder: ${habit.reminderTime}`}
                              </p>
                              {habit.description && (
                                <p className="text-xs text-muted-foreground mt-1 truncate">{habit.description}</p>
                              )}
                            </div>
                            <div className="flex items-center gap-1 flex-shrink-0">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setEditHabit({ id: habit.id, name: habit.name, description: habit.description, isActive: habit.isActive })}
                                data-testid={`btn-edit-habit-${habit.id}`}
                              >
                                <Edit2 size={14} />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                onClick={() => setDeleteId(habit.id)}
                                data-testid={`btn-delete-habit-${habit.id}`}
                              >
                                <Trash2 size={14} />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          )}

          {inactive.length > 0 && (
            <div>
              <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">Paused ({inactive.length})</h2>
              <div className="space-y-2">
                {inactive.map((habit) => (
                  <motion.div key={habit.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} data-testid={`habit-item-inactive-${habit.id}`}>
                    <Card className="border-card-border opacity-60">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-full flex items-center justify-center bg-muted flex-shrink-0">
                            <Circle size={18} className="text-muted-foreground" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-sm line-through text-muted-foreground">{habit.name}</p>
                            <p className="text-xs text-muted-foreground">{habit.category}</p>
                          </div>
                          <div className="flex items-center gap-1 flex-shrink-0">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setEditHabit({ id: habit.id, name: habit.name, description: habit.description, isActive: habit.isActive })}
                              data-testid={`btn-edit-habit-inactive-${habit.id}`}
                            >
                              <Edit2 size={14} />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive hover:text-destructive hover:bg-destructive/10"
                              onClick={() => setDeleteId(habit.id)}
                              data-testid={`btn-delete-habit-inactive-${habit.id}`}
                            >
                              <Trash2 size={14} />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Delete Confirmation */}
      <AlertDialog open={deleteId !== null} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this habit?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the habit and all its completion history. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="btn-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
              onClick={() => deleteId && deleteHabit.mutate({ id: deleteId })}
              data-testid="btn-confirm-delete"
            >
              {deleteHabit.isPending ? <Loader2 size={14} className="animate-spin mr-1" /> : null}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Edit Dialog */}
      {editHabit && (
        <EditDialog habit={editHabit} open={true} onClose={() => setEditHabit(null)} />
      )}
    </div>
  );
}
