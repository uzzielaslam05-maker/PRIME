import { motion } from "framer-motion";
import { useGetGamificationProfile, useListAchievements } from "@workspace/api-client-react";
import { Trophy, Star, Zap, Shield, Lock, CheckCircle, Flame, TrendingUp, ArrowRight, Crown, Sparkles, Infinity, Sun, Moon, Orbit } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const RANK_LADDER = [
  { name: "Beginner",      minLevel: 1    },
  { name: "Focused",       minLevel: 5    },
  { name: "Warrior",       minLevel: 12   },
  { name: "Elite",         minLevel: 25   },
  { name: "Legend",        minLevel: 50   },
  { name: "Mythic",        minLevel: 75   },
  { name: "Transcendent",  minLevel: 100  },
  { name: "Immortal",      minLevel: 150  },
  { name: "Divine",        minLevel: 200  },
  { name: "Celestial",     minLevel: 300  },
  { name: "Cosmic",        minLevel: 500  },
  { name: "Eternal",       minLevel: 750  },
  { name: "Infinite",      minLevel: 1000 },
];

const RANK_STYLES: Record<string, { bg: string; text: string; border: string; barColor: string }> = {
  Beginner:     { bg: "bg-gray-100 dark:bg-gray-800",       text: "text-gray-700 dark:text-gray-200",      border: "border-gray-200 dark:border-gray-700",       barColor: "hsl(220 9% 55%)" },
  Focused:      { bg: "bg-blue-50 dark:bg-blue-950",        text: "text-blue-700 dark:text-blue-300",       border: "border-blue-200 dark:border-blue-800",        barColor: "hsl(217 91% 60%)" },
  Warrior:      { bg: "bg-orange-50 dark:bg-orange-950",    text: "text-orange-700 dark:text-orange-300",   border: "border-orange-200 dark:border-orange-800",    barColor: "hsl(24 95% 53%)" },
  Elite:        { bg: "bg-purple-50 dark:bg-purple-950",    text: "text-purple-700 dark:text-purple-300",   border: "border-purple-200 dark:border-purple-800",    barColor: "hsl(270 67% 60%)" },
  Legend:       { bg: "bg-yellow-50 dark:bg-yellow-950",    text: "text-yellow-700 dark:text-yellow-300",   border: "border-yellow-200 dark:border-yellow-800",    barColor: "hsl(45 93% 47%)" },
  Mythic:       { bg: "bg-red-50 dark:bg-red-950",          text: "text-red-700 dark:text-red-300",         border: "border-red-200 dark:border-red-800",           barColor: "hsl(0 72% 51%)" },
  Transcendent: { bg: "bg-cyan-50 dark:bg-cyan-950",        text: "text-cyan-700 dark:text-cyan-300",       border: "border-cyan-200 dark:border-cyan-800",         barColor: "hsl(186 94% 41%)" },
  Immortal:     { bg: "bg-emerald-50 dark:bg-emerald-950",  text: "text-emerald-700 dark:text-emerald-300", border: "border-emerald-200 dark:border-emerald-800",   barColor: "hsl(142 71% 45%)" },
  Divine:       { bg: "bg-rose-50 dark:bg-rose-950",        text: "text-rose-700 dark:text-rose-300",       border: "border-rose-200 dark:border-rose-800",         barColor: "hsl(330 81% 60%)" },
  Celestial:    { bg: "bg-sky-50 dark:bg-sky-950",          text: "text-sky-700 dark:text-sky-300",         border: "border-sky-200 dark:border-sky-800",           barColor: "hsl(199 89% 48%)" },
  Cosmic:       { bg: "bg-violet-50 dark:bg-violet-950",    text: "text-violet-700 dark:text-violet-300",   border: "border-violet-200 dark:border-violet-800",     barColor: "hsl(258 90% 66%)" },
  Eternal:      { bg: "bg-amber-50 dark:bg-amber-950",      text: "text-amber-700 dark:text-amber-300",     border: "border-amber-200 dark:border-amber-800",       barColor: "hsl(38 92% 50%)" },
  Infinite:     { bg: "bg-fuchsia-50 dark:bg-fuchsia-950",  text: "text-fuchsia-700 dark:text-fuchsia-300", border: "border-fuchsia-200 dark:border-fuchsia-800",   barColor: "hsl(292 91% 73%)" },
};

const RANK_ICONS: Record<string, React.ElementType> = {
  Beginner: Star, Focused: Zap, Warrior: Shield, Elite: Trophy, Legend: Flame,
  Mythic: Crown, Transcendent: Sparkles, Immortal: Moon, Divine: Sun,
  Celestial: Orbit, Cosmic: Orbit, Eternal: Infinity, Infinite: Infinity,
};

function getRankStyle(rank: string) { return RANK_STYLES[rank] ?? RANK_STYLES.Infinite; }
function getRankIcon(rank: string): React.ElementType { return RANK_ICONS[rank] ?? Infinity; }

function getNextRank(currentRank: string): { name: string; minLevel: number } | null {
  const idx = RANK_LADDER.findIndex((r) => r.name === currentRank);
  if (idx === -1 || idx === RANK_LADDER.length - 1) return null;
  return RANK_LADDER[idx + 1];
}

const RANK_ORDER = RANK_LADDER.map((r) => r.name);

const CATEGORY_META: Record<string, { icon: React.ElementType; color: string; bgColor: string }> = {
  Streaks:        { icon: Flame,       color: "text-orange-500", bgColor: "bg-orange-100 dark:bg-orange-950" },
  Completions:    { icon: CheckCircle, color: "text-green-600",  bgColor: "bg-green-100 dark:bg-green-950" },
  Habits:         { icon: TrendingUp,  color: "text-blue-600",   bgColor: "bg-blue-100 dark:bg-blue-950" },
  "Perfect Days": { icon: Star,        color: "text-yellow-500", bgColor: "bg-yellow-100 dark:bg-yellow-950" },
  Journal:        { icon: Zap,         color: "text-purple-600", bgColor: "bg-purple-100 dark:bg-purple-950" },
  Diversity:      { icon: Trophy,      color: "text-teal-600",   bgColor: "bg-teal-100 dark:bg-teal-950" },
};

const CATEGORY_ORDER = ["Streaks", "Completions", "Perfect Days", "Habits", "Journal", "Diversity"];

type Achievement = {
  id: string; name: string; description: string;
  xpReward: number; category: string; threshold: number;
  stat: string; unlocked: boolean; unlockedAt: string | null;
  progress: number; nextTarget: number; currentValue: number;
};

function AchievementCard({ achievement, index }: { achievement: Achievement; index: number }) {
  const meta = CATEGORY_META[achievement.category] ?? CATEGORY_META.Streaks;
  const progressPct = Math.min(Math.round(achievement.progress * 100), 100);
  const hasProgress = !achievement.unlocked && achievement.progress > 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.035, duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className={cn(
        "rounded-2xl border p-4 transition-all duration-200 group",
        achievement.unlocked
          ? "border-primary/25 bg-gradient-to-br from-primary/8 to-primary/3"
          : hasProgress
            ? "border-border bg-card hover:border-primary/20 hover:shadow-sm"
            : "border-border/40 bg-card/50 opacity-55"
      )}>
        <div className="flex items-start gap-3">
          {/* Icon */}
          <div className={cn(
            "w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-105",
            achievement.unlocked
              ? "bg-primary/15 text-primary"
              : cn(meta.bgColor, meta.color)
          )}>
            {achievement.unlocked
              ? <CheckCircle size={19} />
              : hasProgress
                ? <meta.icon size={17} />
                : <Lock size={14} className="opacity-40" />
            }
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-0.5">
              <p className={cn("font-semibold text-sm leading-snug", !achievement.unlocked && "text-muted-foreground")}>
                {achievement.name}
              </p>
              <Badge
                variant="secondary"
                className={cn("text-[10px] shrink-0 font-semibold", achievement.unlocked && "bg-primary/15 text-primary border-primary/20")}
              >
                +{achievement.xpReward.toLocaleString()} XP
              </Badge>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">{achievement.description}</p>

            {hasProgress && (
              <div className="mt-2.5">
                <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                  <span className="tabular-nums">{achievement.currentValue.toLocaleString()} / {achievement.threshold.toLocaleString()}</span>
                  <span className={cn("font-bold tabular-nums", progressPct >= 75 ? "text-primary" : "")}>{progressPct}%</span>
                </div>
                <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                  <motion.div
                    className={cn("h-full rounded-full", meta.bgColor.replace("bg-", "bg-").replace("/100", "").replace("dark:bg-", ""))}
                    style={{ backgroundColor: "hsl(var(--primary))", opacity: progressPct >= 75 ? 1 : 0.6 }}
                    initial={{ width: 0 }}
                    animate={{ width: `${progressPct}%` }}
                    transition={{ duration: 0.8, delay: index * 0.035 + 0.2, ease: "easeOut" }}
                  />
                </div>
              </div>
            )}

            {!achievement.unlocked && !hasProgress && (
              <p className="text-[10px] text-muted-foreground/50 mt-1 flex items-center gap-1">
                <Lock size={9} /> {achievement.threshold.toLocaleString()} needed
              </p>
            )}

            {achievement.unlocked && achievement.unlockedAt && (
              <p className="text-[10px] text-primary/60 mt-1">
                ✓ Unlocked {new Date(achievement.unlockedAt).toLocaleDateString()}
              </p>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function Gamification() {
  const { data: profile, isLoading: profileLoading } = useGetGamificationProfile();
  const { data: achievements, isLoading: achievementsLoading } = useListAchievements();

  const rankStyle = profile ? getRankStyle(profile.rank) : RANK_STYLES.Beginner;
  const RankIcon = profile ? getRankIcon(profile.rank) : Star;
  const xpProgress = profile ? Math.round((profile.xpInLevel / profile.xpPerLevel) * 100) : 0;
  const barColor = profile ? getRankStyle(profile.rank).barColor : RANK_STYLES.Beginner.barColor;

  const byCategory: Record<string, Achievement[]> = {};
  for (const a of (achievements ?? []) as Achievement[]) {
    if (!byCategory[a.category]) byCategory[a.category] = [];
    byCategory[a.category].push(a);
  }

  const nextChallenges = CATEGORY_ORDER
    .map((cat) => (byCategory[cat] ?? []).find((a) => !a.unlocked))
    .filter(Boolean) as Achievement[];

  let globalIndex = 0;

  return (
    <div className="space-y-6 pb-4">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
        <h1 className="text-2xl font-black">Achievements</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Always more ahead — keep climbing</p>
      </motion.div>

      {/* Profile Card */}
      {profileLoading ? (
        <Skeleton className="h-52 rounded-2xl" />
      ) : profile && (
        <motion.div initial={{ opacity: 0, y: 14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
          <Card className={cn("border-2 overflow-hidden", rankStyle.border)}>
            <CardContent className="pt-6 pb-6">
              <div className="flex flex-col sm:flex-row items-center gap-5">
                {/* Rank icon */}
                <motion.div
                  animate={{ rotate: [0, -5, 5, -3, 3, 0] }}
                  transition={{ duration: 0.8, delay: 0.5 }}
                  className={cn("w-20 h-20 rounded-2xl flex items-center justify-center flex-shrink-0 border-2", rankStyle.bg, rankStyle.border)}
                >
                  <RankIcon size={38} className={rankStyle.text} />
                </motion.div>

                <div className="flex-1 text-center sm:text-left">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-widest mb-0.5 font-semibold">Discipline Rank</p>
                  <h2 className={cn("text-3xl font-black mb-0.5 tracking-tight", rankStyle.text)}>{profile.rank}</h2>
                  <p className="text-sm text-muted-foreground">
                    Level <span className="font-bold text-foreground">{profile.level}</span>
                    {" · "}
                    <span className="font-bold text-foreground tabular-nums">{profile.xp.toLocaleString()}</span> XP total
                  </p>
                </div>

                <div className="text-center shrink-0 px-4">
                  <motion.p
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 400, damping: 18, delay: 0.3 }}
                    className="text-5xl font-black text-primary tabular-nums leading-none"
                  >
                    {profile.unlockedAchievements}
                  </motion.p>
                  <p className="text-xs text-muted-foreground mt-1">unlocked</p>
                </div>
              </div>

              {/* Animated XP bar */}
              <div className="mt-5">
                <div className="flex justify-between text-xs text-muted-foreground mb-2">
                  <span>Level {profile.level} progress</span>
                  <span className="font-semibold">{profile.xpToNextLevel.toLocaleString()} XP → Level {profile.level + 1}</span>
                </div>
                <div className="h-3 bg-muted rounded-full overflow-hidden">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ background: `linear-gradient(90deg, ${barColor}, ${barColor}cc)` }}
                    initial={{ width: 0 }}
                    animate={{ width: `${xpProgress}%` }}
                    transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Rank Ladder */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}>
        <Card className="border-card-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-bold">Rank Ladder</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {RANK_ORDER.filter((rank) => {
                const rankIdx = RANK_ORDER.indexOf(rank);
                const currentIdx = RANK_ORDER.indexOf(profile?.rank ?? "Beginner");
                return rankIdx <= currentIdx;
              }).map((rank, i) => {
                const style = getRankStyle(rank);
                const Icon = getRankIcon(rank);
                const isCurrent = profile?.rank === rank;
                const isPast = RANK_ORDER.indexOf(rank) < RANK_ORDER.indexOf(profile?.rank ?? "Beginner");
                return (
                  <motion.div
                    key={rank}
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.06, type: "spring", stiffness: 350, damping: 20 }}
                  >
                    <div className={cn(
                      "flex items-center gap-2 px-3 py-2 rounded-xl border text-sm transition-all",
                      style.bg, style.border, style.text,
                      isCurrent && "ring-2 ring-primary ring-offset-1 font-bold shadow-md scale-105",
                      isPast && "opacity-50"
                    )}>
                      <Icon size={13} />
                      <span>{rank}</span>
                      {isCurrent && <Badge className="text-[10px] px-1.5 bg-primary text-white border-0">You</Badge>}
                      {isPast && <CheckCircle size={11} className="opacity-50" />}
                    </div>
                  </motion.div>
                );
              })}
            </div>
            {profile && (() => {
              const next = getNextRank(profile.rank);
              return (
                <p className="text-xs text-muted-foreground mt-3 flex items-center gap-1">
                  {next
                    ? <><ArrowRight size={11} /> Next: <span className="font-semibold text-foreground">{next.name}</span> at Level {next.minLevel}</>
                    : <><Infinity size={11} /> Next prestige rank at Level {Math.ceil(profile.level / 500) * 500 + 1000} — the climb never ends</>
                  }
                </p>
              );
            })()}
          </CardContent>
        </Card>
      </motion.div>

      {/* Next Challenges */}
      {nextChallenges.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Next Challenges</p>
            <div className="h-px flex-1 bg-border" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {nextChallenges.slice(0, 4).map((a, i) => {
              const meta = CATEGORY_META[a.category] ?? CATEGORY_META.Streaks;
              const pct = Math.min(Math.round(a.progress * 100), 100);
              return (
                <motion.div
                  key={a.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.07, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 via-card to-card p-4">
                    <div className="flex items-center gap-3 mb-3">
                      <div className={cn("w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0", meta.bgColor, meta.color)}>
                        <meta.icon size={15} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm truncate">{a.name}</p>
                        <p className="text-[10px] text-muted-foreground uppercase tracking-wide">{a.category}</p>
                      </div>
                      <Badge variant="secondary" className="text-[10px] shrink-0 font-semibold">+{a.xpReward.toLocaleString()} XP</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mb-2.5 leading-relaxed">{a.description}</p>
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                      <span className="tabular-nums">{(a.currentValue ?? 0).toLocaleString()} / {(a.threshold ?? 0).toLocaleString()}</span>
                      <span className={cn("font-bold tabular-nums", pct >= 50 ? "text-primary" : "")}>{pct}%</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <motion.div
                        className="h-full rounded-full bg-primary"
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.9, delay: i * 0.07 + 0.3, ease: "easeOut" }}
                      />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* All achievements by category */}
      {achievementsLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[...Array(8)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
        </div>
      ) : (
        CATEGORY_ORDER.map((cat) => {
          const items = byCategory[cat];
          if (!items || items.length === 0) return null;
          const meta = CATEGORY_META[cat] ?? CATEGORY_META.Streaks;
          const unlockedCount = items.filter((a) => a.unlocked).length;

          return (
            <motion.div
              key={cat}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
            >
              <div className="flex items-center gap-2 mb-3">
                <div className={cn("w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0", meta.bgColor, meta.color)}>
                  <meta.icon size={12} />
                </div>
                <h2 className="text-sm font-bold">{cat}</h2>
                <span className="text-xs text-muted-foreground">{unlockedCount}/{items.length}</span>
                <div className="h-px flex-1 bg-border" />
                <span className="text-[10px] text-muted-foreground/50 flex items-center gap-0.5">more ahead <ArrowRight size={9} /></span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {items.map((achievement) => {
                  const idx = globalIndex++;
                  return <AchievementCard key={achievement.id} achievement={achievement} index={idx} />;
                })}
              </div>
            </motion.div>
          );
        })
      )}
    </div>
  );
}
