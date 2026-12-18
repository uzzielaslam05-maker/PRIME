import { Link } from "wouter";
import { motion } from "framer-motion";
import { Flame, TrendingUp, BarChart2, BookOpen, Trophy, ArrowRight, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

const features = [
  { icon: TrendingUp, title: "Track Streaks", desc: "Visualize momentum with animated streak counters and heatmaps" },
  { icon: BarChart2, title: "Deep Analytics", desc: "GitHub-style heatmaps, weekly charts, and consistency scores" },
  { icon: BookOpen, title: "Daily Journal", desc: "Reflect, track mood, and log wins to close each day intentionally" },
  { icon: Trophy, title: "Gamified Growth", desc: "Earn XP, unlock achievements, and climb from Beginner to Legend" },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* Nav */}
      <nav className="fixed top-0 w-full z-50 border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-primary text-primary-foreground p-1.5 rounded-md">
              <Flame size={18} />
            </div>
            <span className="font-bold text-lg tracking-tight">PRIME</span>
          </div>
          <Link href="/dashboard">
            <Button size="sm" data-testid="nav-get-started">
              Get Started <ArrowRight size={14} className="ml-1" />
            </Button>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-24 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          >
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary border border-primary/20 rounded-full px-4 py-1.5 text-sm font-medium mb-8">
              <Flame size={14} />
              <span>Build discipline. Build identity.</span>
            </div>
            <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold tracking-tight leading-none mb-6">
              Discipline
              <br />
              <span className="text-primary">Built Daily.</span>
            </h1>
            <p className="text-lg md:text-2xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
              Track what matters. Become who you respect.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/dashboard">
                <Button size="lg" className="gap-2 text-base px-8" data-testid="hero-cta">
                  Start Building <ArrowRight size={16} />
                </Button>
              </Link>
              <Link href="/analytics">
                <Button size="lg" variant="outline" className="gap-2 text-base px-8">
                  See Analytics
                </Button>
              </Link>
            </div>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className="grid grid-cols-3 gap-6 mt-20 max-w-lg mx-auto"
          >
            {[
              { label: "Habits Supported", value: "∞" },
              { label: "Rank Levels", value: "5" },
              { label: "Daily Streaks", value: "365+" },
            ].map((s) => (
              <div key={s.label} className="text-center">
                <div className="text-3xl font-bold text-primary">{s.value}</div>
                <div className="text-xs text-muted-foreground mt-1">{s.label}</div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-6 bg-muted/30">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-3xl md:text-4xl font-bold text-center mb-3">
              Everything you need to build better habits
            </h2>
            <p className="text-center text-muted-foreground mb-12">
              Not just a tracker. A system for becoming who you want to be.
            </p>
          </motion.div>
          <div className="grid md:grid-cols-2 gap-6">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
                className="bg-card border border-card-border rounded-xl p-6 flex gap-4 hover:border-primary/40 transition-colors"
              >
                <div className="bg-primary/10 text-primary rounded-lg p-3 h-fit">
                  <f.icon size={20} />
                </div>
                <div>
                  <h3 className="font-semibold text-base mb-1">{f.title}</h3>
                  <p className="text-sm text-muted-foreground">{f.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6">
        <div className="max-w-2xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="bg-primary rounded-2xl p-12"
          >
            <Flame size={40} className="text-primary-foreground mx-auto mb-4 opacity-90" />
            <h2 className="text-3xl font-bold text-primary-foreground mb-3">
              Your best self starts today.
            </h2>
            <p className="text-primary-foreground/80 mb-8 text-lg">
              Every day you wait is a day you could have been building.
            </p>
            <Link href="/dashboard">
              <Button size="lg" variant="secondary" className="gap-2 text-base px-10" data-testid="bottom-cta">
                Open Dashboard <ArrowRight size={16} />
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 px-6 text-center text-sm text-muted-foreground">
        <div className="flex items-center justify-center gap-2">
          <Flame size={14} className="text-primary" />
          <span>PRIME &mdash; Discipline Built Daily</span>
        </div>
      </footer>
    </div>
  );
}
