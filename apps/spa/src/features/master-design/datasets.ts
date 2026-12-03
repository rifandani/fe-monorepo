import type { ChartConfig } from "@/components/ui/chart";

import type { DemoUser } from "./fixtures";
import {
  demoUsers,
  revenueConfig,
  revenueData,
  shareConfig,
  shareData,
} from "./fixtures";

export const datasetModes = ["demo", "worst", "empty", "one", "huge"] as const;

export type DatasetMode = (typeof datasetModes)[number];

export const datasetLabels: Record<DatasetMode, string> = {
  demo: "Demo data",
  worst: "Worst case",
  empty: "Empty",
  one: "One",
  huge: "1,000 rows",
};

export const isDatasetMode = (value: unknown): value is DatasetMode =>
  datasetModes.some((mode) => mode === value);

interface Option {
  id: string;
  name: string;
}

interface LeaderboardRow {
  label: string;
  value: number;
}

interface TrackerBlock {
  color: string;
  tooltip: string;
}

interface Crumb {
  label: string;
  href?: string;
}

export interface CatalogData {
  users: DemoUser[];
  avatarNames: string[];
  options: Option[];
  tags: string[];
  badgeLabel: string;
  noteText: string;
  card: {
    title: string;
    description: string;
    body: string;
    planBadge: string;
    planMeta: string;
  };
  profile: { name: string; role: string; status: string };
  leaderboardTitle: string;
  leaderboard: LeaderboardRow[];
  tracker: TrackerBlock[];
  crumbs: Crumb[];
  navItems: string[];
  brand: string;
  menuItems: string[];
  treeFolder: string;
  treeFile: string;
  progressLabel: string;
  progressValue: number;
  meterValue: number;
  pageCount: number;
  currentPage: number;
  revenueData: typeof revenueData;
  revenueConfig: ChartConfig;
  shareData: typeof shareData;
  shareConfig: ChartConfig;
}

const demo: CatalogData = {
  users: demoUsers,
  avatarNames: ["Ava Thompson"],
  options: [
    { id: "apple", name: "Apple" },
    { id: "banana", name: "Banana" },
    { id: "cherry", name: "Cherry" },
    { id: "durian", name: "Durian" },
  ],
  tags: ["React", "Aria", "Design"],
  badgeLabel: "Active",
  noteText: "note",
  card: {
    title: "Team members",
    description: "Manage who has access to this project.",
    body: "Invite collaborators and control their permissions from one place.",
    planBadge: "Active",
    planMeta: "Pro · $29/mo",
  },
  profile: { name: "Ava Thompson", role: "Admin", status: "Active" },
  leaderboardTitle: "Top sources",
  leaderboard: [
    { label: "Direct", value: 82 },
    { label: "Organic", value: 64 },
    { label: "Referral", value: 41 },
  ],
  tracker: [
    { color: "bg-success", tooltip: "Operational" },
    { color: "bg-success", tooltip: "Operational" },
    { color: "bg-success", tooltip: "Operational" },
    { color: "bg-warning", tooltip: "Degraded" },
    { color: "bg-success", tooltip: "Operational" },
    { color: "bg-danger", tooltip: "Outage" },
    { color: "bg-success", tooltip: "Operational" },
    { color: "bg-success", tooltip: "Operational" },
  ],
  crumbs: [
    { label: "Home", href: "#" },
    { label: "Library", href: "#" },
    { label: "Data" },
  ],
  navItems: ["Home", "Docs"],
  brand: "Acme",
  menuItems: ["Edit", "Delete"],
  treeFolder: "Documents",
  treeFile: "Report.pdf",
  progressLabel: "Uploading",
  progressValue: 40,
  meterValue: 70,
  pageCount: 3,
  currentPage: 2,
  revenueData,
  revenueConfig,
  shareData,
  shareConfig,
};

const worstUsers: DemoUser[] = [
  {
    id: 1,
    name: "Aleksandra Wiśniewska-Kowalczyk",
    email: "bartholomew.fitzgerald@northwind-industries-holdings.example.com",
    role: "Admin",
    status: "Active",
  },
  {
    id: 2,
    name: "Jo",
    email: "a@b.test",
    role: "Viewer",
    status: "Invited",
  },
  {
    id: 3,
    name: "Christopher Alexander Montgomery III",
    email: "first.last+billing-notifications@example.com",
    role: "Editor",
    status: "Suspended",
  },
  {
    id: 4,
    name: "Đặng Thị Ngọc Hân",
    email: "ops@sub.department.region.example.test",
    role: "Editor",
    status: "Active",
  },
  {
    id: 5,
    name: "نور الهدى عبد الرحمن",
    email: "nour.abdelrahman@example.org",
    role: "Viewer",
    status: "Active",
  },
  {
    id: 6,
    name: "👩🏽‍💻 Priya",
    email: "priya@example.com",
    role: "Admin",
    status: "Invited",
  },
  {
    id: 7,
    name: "<script>alert(1)</script> &amp;",
    email: "escaping@example.com",
    role: "Viewer",
    status: "Active",
  },
];

const longMonths = [
  "January 2025",
  "February 2025",
  "March 2025",
  "April 2025",
  "May 2025",
  "June 2025",
  "July 2025",
  "August 2025",
  "September 2025",
  "October 2025",
  "November 2025",
  "December 2025",
];

const worst: CatalogData = {
  users: worstUsers,
  avatarNames: [
    "Christopher Alexander Montgomery III",
    "🦊 Fox",
    "王秀英",
    "dana",
    "J",
    "Ólafur Darri Ólafsson",
  ],
  options: [
    { id: "a", name: "Benachrichtigungseinstellungen" },
    { id: "b", name: "Paramètres de confidentialité et de sécurité" },
    { id: "c", name: "J" },
    {
      id: "d",
      name: "Q3 Board Deck — FINAL (revised) v12 [approved by legal].pdf",
    },
    { id: "e", name: "Đặng Thị Ngọc Hân" },
    { id: "f", name: "王秀英" },
  ],
  tags: [
    "design",
    "frontend",
    "q3",
    "urgent",
    "needs-review",
    "customer-feedback-from-enterprise-onboarding",
    "a11y",
    "performance",
    "i18n",
    "blocked",
    "backend",
    "Benachrichtigungseinstellungen",
  ],
  badgeLabel: "Invitation expired 12 days ago",
  noteText:
    "Your invitation to Northwind Industries Holdings expired 12 days ago. Ask bartholomew.fitzgerald@northwind-industries-holdings.example.com to send a new one.",
  card: {
    title: "Senior Product Design Engineer, Platform Infrastructure",
    description:
      "Manage who has access to https://example.com/workspaces/acme/projects/q3-launch/docs/9f8e7d6c5b4a?tab=comments&filter=unresolved",
    body: "Paramètres de confidentialité et de sécurité\nLine two of a pasted description.",
    planBadge: "Invitation expired 12 days ago",
    planMeta: "Enterprise · $12,345,678.90/yr · 1,284 seats",
  },
  profile: {
    name: "Aleksandra Wiśniewska-Kowalczyk",
    role: "Senior Product Design Engineer, Platform Infrastructure",
    status: "",
  },
  leaderboardTitle:
    "Top sources by sessions in the last 90 days (all workspaces)",
  leaderboard: [
    {
      label:
        "https://example.com/workspaces/acme/projects/q3-launch/docs/9f8e7d6c5b4a?tab=comments",
      value: 1_284_000,
    },
    { label: "J", value: 1 },
    { label: "Benachrichtigungseinstellungen", value: 0 },
    { label: "Negative refund adjustments", value: -42.5 },
  ],
  tracker: Array.from({ length: 90 }, (_, i) => ({
    color:
      i % 17 === 0 ? "bg-danger" : i % 7 === 0 ? "bg-warning" : "bg-success",
    tooltip:
      i % 17 === 0
        ? "Outage — Benachrichtigungseinstellungen service unavailable for 1,284 hours"
        : "Operational",
  })),
  crumbs: [
    { label: "Northwind Industries Holdings", href: "#" },
    { label: "Paramètres de confidentialité et de sécurité", href: "#" },
    { label: "Benachrichtigungseinstellungen", href: "#" },
    { label: "Q3 Board Deck — FINAL (revised) v12 [approved by legal].pdf" },
  ],
  navItems: [
    "Home",
    "Paramètres de confidentialité",
    "Benachrichtigungseinstellungen",
    "Documentation",
    "Billing & invoices",
  ],
  brand: "Northwind Industries Holdings",
  menuItems: [
    "Paramètres de confidentialité et de sécurité",
    "Benachrichtigungseinstellungen",
    "Delete",
  ],
  treeFolder: "Q3 launch — customer-feedback-from-enterprise-onboarding",
  treeFile: "IMG_20250914_183022_HDR_portrait_edited_edited.HEIC",
  progressLabel:
    "Uploading IMG_20250914_183022_HDR_portrait_edited_edited.HEIC",
  progressValue: 142,
  meterValue: -3,
  pageCount: 1284,
  currentPage: 642,
  revenueData: longMonths.map((month, i) => ({
    month,
    Revenue: i === 3 ? 0 : 12_345_678.9 * (i + 1),
    Expenses: i === 5 ? -42.5 : 2400 * (i + 1),
  })),
  revenueConfig: {
    Revenue: { label: "Recognised revenue (net of refunds)" },
    Expenses: {
      label: "Operating expenses incl. Benachrichtigungseinstellungen",
    },
  },
  shareData: [
    { name: "Chrome", value: 1_000_000 },
    { name: "Samsung Internet for Android", value: 3 },
    { name: "Firefox", value: 1 },
    { name: "Edge", value: 0 },
    { name: "Other", value: 2 },
  ],
  shareConfig: {
    Chrome: { label: "Chrome" },
    "Samsung Internet for Android": { label: "Samsung Internet for Android" },
    Firefox: { label: "Firefox" },
    Edge: { label: "Edge" },
    Other: { label: "Other" },
  },
};

const empty: CatalogData = {
  ...demo,
  users: [],
  avatarNames: [""],
  options: [],
  tags: [],
  badgeLabel: "",
  noteText: "",
  card: { title: "", description: "", body: "", planBadge: "", planMeta: "" },
  profile: { name: "", role: "", status: "" },
  leaderboard: [],
  tracker: [],
  crumbs: [],
  navItems: [],
  brand: "",
  menuItems: [],
  treeFolder: "",
  treeFile: "",
  progressLabel: "",
  progressValue: 0,
  meterValue: 0,
  pageCount: 0,
  currentPage: 0,
  revenueData: [],
  shareData: [],
};

const one: CatalogData = {
  ...demo,
  users: demoUsers.slice(0, 1),
  options: demo.options.slice(0, 1),
  tags: demo.tags.slice(0, 1),
  leaderboard: demo.leaderboard.slice(0, 1),
  tracker: demo.tracker.slice(0, 1),
  crumbs: [{ label: "Home" }],
  navItems: ["Home"],
  menuItems: ["Edit"],
  progressValue: 1,
  meterValue: 1,
  pageCount: 1,
  currentPage: 1,
  revenueData: revenueData.slice(0, 1),
  shareData: shareData.slice(0, 1),
};

const roles = ["Admin", "Editor", "Viewer"] as const;
const statuses = ["Active", "Invited", "Suspended"] as const;

const hugeUsers: DemoUser[] = Array.from({ length: 1000 }, (_, i) => ({
  id: i + 1,
  name: worstUsers[i % worstUsers.length]?.name ?? `Member ${i + 1}`,
  email: `member.${i + 1}@northwind-industries-holdings.example.com`,
  role: roles[i % roles.length] ?? "Viewer",
  status: statuses[i % statuses.length] ?? "Active",
}));

const huge: CatalogData = {
  ...worst,
  users: hugeUsers,
  options: hugeUsers.map((u) => ({
    id: String(u.id),
    name: `${u.name} #${u.id}`,
  })),
  tags: hugeUsers.slice(0, 200).map((u) => `tag-${u.id}`),
  leaderboard: hugeUsers.slice(0, 200).map((u, i) => ({
    label: u.email,
    value: 1000 - i,
  })),
  menuItems: hugeUsers.slice(0, 200).map((u) => `${u.name} #${u.id}`),
  revenueData: Array.from({ length: 365 }, (_, i) => ({
    month: `Day ${i + 1}`,
    Revenue: 4000 + ((i * 7919) % 3000),
    Expenses: 2000 + ((i * 104_729) % 1500),
  })),
};

export const datasets: Record<DatasetMode, CatalogData> = {
  demo,
  worst,
  empty,
  one,
  huge,
};
