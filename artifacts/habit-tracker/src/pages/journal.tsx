import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import { useListJournalEntries, useCreateJournalEntry, useUpdateJournalEntry, useDeleteJournalEntry, getListJournalEntriesQueryKey } from "@workspace/api-client-react";
import { Plus, BookOpen, Smile, Heart, Trophy, AlertCircle, Edit2, Trash2, Loader2, ChevronDown, ChevronUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

const MOODS = [
  { value: 1, label: "Rough", emoji: "😔" },
  { value: 2, label: "Low", emoji: "😕" },
  { value: 3, label: "Okay", emoji: "😐" },
  { value: 4, label: "Good", emoji: "😊" },
  { value: 5, label: "Great", emoji: "🔥" },
];

interface EntryFormProps {
  initialDate?: string;
  initialValues?: { mood?: number | null; reflection?: string | null; gratitude?: string | null; wins?: string | null; blockers?: string | null };
  onSubmit: (data: { date: string; mood?: number; reflection?: string; gratitude?: string; wins?: string; blockers?: string }) => void;
  isPending: boolean;
  onCancel: () => void;
}

function EntryForm({ initialDate, initialValues, onSubmit, isPending, onCancel }: EntryFormProps) {
  const [date, setDate] = useState(initialDate ?? format(new Date(), "yyyy-MM-dd"));
  const [mood, setMood] = useState<number | undefined>(initialValues?.mood ?? undefined);
  const [reflection, setReflection] = useState(initialValues?.reflection ?? "");
  const [gratitude, setGratitude] = useState(initialValues?.gratitude ?? "");
  const [wins, setWins] = useState(initialValues?.wins ?? "");
  const [blockers, setBlockers] = useState(initialValues?.blockers ?? "");

  return (
    <div className="space-y-5">
      <div>
        <Label>Date</Label>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
          className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          data-testid="input-journal-date" />
      </div>

      <div>
        <Label className="mb-2 block">Mood</Label>
        <div className="flex gap-2 flex-wrap">
          {MOODS.map((m) => (
            <button
              key={m.value}
              type="button"
              onClick={() => setMood(m.value)}
              className={cn(
                "flex flex-col items-center gap-1 px-3 py-2 rounded-lg border transition-all text-sm",
                mood === m.value ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-primary/40"
              )}
              data-testid={`mood-btn-${m.value}`}
            >
              <span className="text-xl">{m.emoji}</span>
              <span className="text-xs">{m.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <Label htmlFor="reflection">Reflection</Label>
        <Textarea id="reflection" value={reflection} onChange={(e) => setReflection(e.target.value)}
          placeholder="How did today go? What did you learn?" rows={3} className="mt-1.5"
          data-testid="textarea-reflection" />
      </div>

      <div>
        <Label htmlFor="gratitude">Gratitude</Label>
        <Textarea id="gratitude" value={gratitude} onChange={(e) => setGratitude(e.target.value)}
          placeholder="What are you grateful for today?" rows={2} className="mt-1.5"
          data-testid="textarea-gratitude" />
      </div>

      <div>
        <Label htmlFor="wins">Wins of the Day</Label>
        <Textarea id="wins" value={wins} onChange={(e) => setWins(e.target.value)}
          placeholder="What went well? Any victories, big or small?" rows={2} className="mt-1.5"
          data-testid="textarea-wins" />
      </div>

      <div>
        <Label htmlFor="blockers">What Blocked Progress?</Label>
        <Textarea id="blockers" value={blockers} onChange={(e) => setBlockers(e.target.value)}
          placeholder="What got in the way? How can you remove it tomorrow?" rows={2} className="mt-1.5"
          data-testid="textarea-blockers" />
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} className="flex-1">Cancel</Button>
        <Button
          onClick={() => onSubmit({ date, mood, reflection: reflection || undefined, gratitude: gratitude || undefined, wins: wins || undefined, blockers: blockers || undefined })}
          disabled={isPending}
          className="flex-1"
          data-testid="btn-save-journal"
        >
          {isPending ? <Loader2 size={14} className="animate-spin mr-1" /> : null}
          Save Entry
        </Button>
      </div>
    </div>
  );
}

function JournalEntryCard({ entry, onEdit, onDelete }: {
  entry: { id: number; date: string; mood?: number | null; reflection?: string | null; gratitude?: string | null; wins?: string | null; blockers?: string | null };
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const moodEmoji = MOODS.find((m) => m.value === entry.mood)?.emoji;

  return (
    <Card className="border-card-border">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 cursor-pointer flex-1" onClick={() => setExpanded(!expanded)}>
            <div className="text-2xl">{moodEmoji ?? "📝"}</div>
            <div>
              <p className="font-semibold text-sm">
                {format(new Date(entry.date + "T12:00:00"), "EEEE, MMMM d, yyyy")}
              </p>
              {!expanded && entry.reflection && (
                <p className="text-xs text-muted-foreground truncate max-w-xs">{entry.reflection}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            <Button size="sm" variant="ghost" onClick={onEdit} data-testid={`btn-edit-entry-${entry.id}`}><Edit2 size={13} /></Button>
            <Button size="sm" variant="ghost" className="text-destructive hover:bg-destructive/10" onClick={onDelete} data-testid={`btn-delete-entry-${entry.id}`}><Trash2 size={13} /></Button>
            <Button size="sm" variant="ghost" onClick={() => setExpanded(!expanded)}>
              {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </Button>
          </div>
        </div>

        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden"
            >
              <div className="mt-4 space-y-3 border-t border-border pt-4">
                {entry.reflection && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">Reflection</p>
                    <p className="text-sm">{entry.reflection}</p>
                  </div>
                )}
                {entry.gratitude && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">Gratitude</p>
                    <p className="text-sm">{entry.gratitude}</p>
                  </div>
                )}
                {entry.wins && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">Wins</p>
                    <p className="text-sm">{entry.wins}</p>
                  </div>
                )}
                {entry.blockers && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">Blockers</p>
                    <p className="text-sm">{entry.blockers}</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}

export default function Journal() {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editEntry, setEditEntry] = useState<{ id: number; date: string; mood?: number | null; reflection?: string | null; gratitude?: string | null; wins?: string | null; blockers?: string | null } | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: entries, isLoading } = useListJournalEntries({ limit: 50 }, {
    query: { queryKey: getListJournalEntriesQueryKey({ limit: 50 }) },
  });

  const create = useCreateJournalEntry({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: getListJournalEntriesQueryKey() }); setShowForm(false); } } });
  const update = useUpdateJournalEntry({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: getListJournalEntriesQueryKey() }); setEditEntry(null); } } });
  const remove = useDeleteJournalEntry({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: getListJournalEntriesQueryKey() }); setDeleteId(null); } } });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Journal</h1>
          <p className="text-muted-foreground text-sm">Reflect, grow, repeat.</p>
        </div>
        <Button className="gap-2" onClick={() => setShowForm(true)} data-testid="btn-new-entry">
          <Plus size={16} /> New Entry
        </Button>
      </div>

      {/* New Entry Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <Card className="border-primary/30 bg-primary/5">
              <CardHeader><CardTitle className="text-base">Today's Entry</CardTitle></CardHeader>
              <CardContent>
                <EntryForm
                  onSubmit={(data) => create.mutate({ data })}
                  isPending={create.isPending}
                  onCancel={() => setShowForm(false)}
                />
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
        </div>
      ) : !entries || entries.length === 0 ? (
        <div className="text-center py-16">
          <BookOpen size={40} className="text-muted-foreground mx-auto mb-3 opacity-40" />
          <p className="text-muted-foreground font-medium mb-4">No journal entries yet.</p>
          <p className="text-sm text-muted-foreground mb-6">Start reflecting on your day.</p>
          <Button className="gap-2" onClick={() => setShowForm(true)} data-testid="btn-first-entry">
            <Plus size={14} /> Write your first entry
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {entries.map((entry, i) => (
              <motion.div key={entry.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ delay: i * 0.04 }}>
                <JournalEntryCard
                  entry={entry}
                  onEdit={() => setEditEntry(entry)}
                  onDelete={() => setDeleteId(entry.id)}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog open={!!editEntry} onOpenChange={(o) => !o && setEditEntry(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Edit Entry</DialogTitle></DialogHeader>
          {editEntry && (
            <EntryForm
              initialDate={editEntry.date}
              initialValues={editEntry}
              onSubmit={(data) => update.mutate({ id: editEntry.id, data })}
              isPending={update.isPending}
              onCancel={() => setEditEntry(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <AlertDialog open={deleteId !== null} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this entry?</AlertDialogTitle>
            <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => deleteId && remove.mutate({ id: deleteId })} data-testid="btn-confirm-delete-entry">
              {remove.isPending ? <Loader2 size={14} className="animate-spin mr-1" /> : null}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
