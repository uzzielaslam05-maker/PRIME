import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import { habitsRouter } from "./habits";
import { completionsRouter, todayCompletionsRouter } from "./completions";
import { analyticsRouter, dashboardRouter, heatmapRouter, weeklyRouter, monthlyRouter, categoryBreakdownRouter, yearReviewRouter } from "./analytics";
import { journalRouter } from "./journal";
import { gamificationRouter } from "./gamification";
import { aiInsightsRouter } from "./ai-insights";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use("/habits", habitsRouter);
router.use("/habits", analyticsRouter);
router.use("/habits/:id", completionsRouter);
router.use("/completions", todayCompletionsRouter);
router.use("/analytics", dashboardRouter);
router.use("/analytics", heatmapRouter);
router.use("/analytics", weeklyRouter);
router.use("/analytics", monthlyRouter);
router.use("/analytics", categoryBreakdownRouter);
router.use("/analytics", yearReviewRouter);
router.use("/journal", journalRouter);
router.use("/gamification", gamificationRouter);
router.use("/ai", aiInsightsRouter);

export default router;
