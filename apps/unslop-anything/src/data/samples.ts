import type { ComponentType } from "react";
import type { DetectReport } from "@/types/detect";
import dashboardReport from "@/data/reports/dashboard.json";
import homeReport from "@/data/reports/home.json";
import landingReport from "@/data/reports/landing.json";

import { SlopDashboard } from "../../fixtures/dashboard/before";
import { TreatedDashboard } from "@/previews/TreatedDashboard";
import { SlopHome } from "../../fixtures/home/before";
import { TreatedHome } from "@/previews/TreatedHome";
import { SlopLanding } from "../../fixtures/landing/before";
import { TreatedLanding } from "@/previews/TreatedLanding";

import dashboardBeforeSource from "../../fixtures/dashboard/before.tsx?raw";
import homeBeforeSource from "../../fixtures/home/before.tsx?raw";
import landingBeforeSource from "../../fixtures/landing/before.tsx?raw";

export type SampleId = "dashboard" | "home" | "landing";

export interface ClinicSample {
  id: SampleId;
  title: string;
  tagline: string;
  Before: ComponentType;
  After: ComponentType;
  beforeSource: string;
  report: DetectReport;
}

export const SAMPLES: ClinicSample[] = [
  {
    id: "dashboard",
    title: "紫渐变仪表盘",
    tagline: "假 KPI、AI 横幅、紫靛渐变",
    Before: SlopDashboard,
    After: TreatedDashboard,
    beforeSource: dashboardBeforeSource,
    report: dashboardReport as DetectReport,
  },
  {
    id: "home",
    title: "卡片堆叠首页",
    tagline: "嵌套 Card、营销套话、emoji 指标",
    Before: SlopHome,
    After: TreatedHome,
    beforeSource: homeBeforeSource,
    report: homeReport as DetectReport,
  },
  {
    id: "landing",
    title: "营销落地页",
    tagline: "渐变标题、社会证明、emoji 功能卡",
    Before: SlopLanding,
    After: TreatedLanding,
    beforeSource: landingBeforeSource,
    report: landingReport as DetectReport,
  },
];