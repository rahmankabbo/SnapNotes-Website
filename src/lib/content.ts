import {
  Camera,
  StickyNote,
  Clock3,
  BookOpen,
  Flashlight,
  Keyboard,
  Globe,
  Feather,
  type LucideIcon,
} from "lucide-react";

export const GITHUB_URL = "https://github.com/rahmankabbo/SnapNotes";
export const DOWNLOAD_URL =
  "https://github.com/rahmankabbo/SnapNotes/releases/download/v2.1.0/SnapNotes-v2.1.0.zip";

export const navLinks = [
  { label: "Features", href: "#features" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Use cases", href: "#use-cases" },
  { label: "GitHub", href: "#github" },
];

export type Feature = {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  icon: LucideIcon;
  shortcut?: string[];
};

export const features: Feature[] = [
  {
    id: "smart-snapshots",
    eyebrow: "Capture",
    title: "Smart Snapshots",
    description:
      "Capture important visual moments straight from the page. Each snap keeps its source and, for video, the exact moment it came from.",
    icon: Camera,
    shortcut: ["S"],
  },
  {
    id: "notes",
    eyebrow: "Connect",
    title: "Context-aware notes",
    description:
      "Write your thoughts without losing the surrounding material. The page you're learning from stays a glance away.",
    icon: StickyNote,
  },
  {
    id: "timestamps",
    eyebrow: "Remember",
    title: "Timestamped captures",
    description:
      "When you capture from a video, the timestamp comes along. No more scrubbing back to find where an explanation started.",
    icon: Clock3,
    shortcut: ["S"],
  },
  {
    id: "notebook",
    eyebrow: "Organize",
    title: "Notebook",
    description:
      "A focused writing space that keeps snapshots, timestamps and your own words together in one place per topic.",
    icon: BookOpen,
  },
  {
    id: "workflow",
    eyebrow: "Flow",
    title: "Snap → note workflow",
    description:
      "Capture something and connect it with your thoughts in the same motion — context stays attached to what you save.",
    icon: Flashlight,
  },
  {
    id: "keyboard",
    eyebrow: "Speed",
    title: "Keyboard-friendly",
    description:
      "Snap, save and switch notebooks without touching the mouse. Designed so capturing never interrupts your reading.",
    icon: Keyboard,
    shortcut: ["S", "Cmd"],
  },
  {
    id: "native",
    eyebrow: "Native",
    title: "Browser-native",
    description:
      "SnapNotes lives where you already work — inside the browser — so ideas never get stranded between apps.",
    icon: Globe,
  },
  {
    id: "fast",
    eyebrow: "Minimal",
    title: "Lightweight & fast",
    description:
      "Small, restrained and low-friction. It stays out of the way while you read, watch and think.",
    icon: Feather,
  },
];

export type UseCase = {
  title: string;
  audience: string;
  description: string;
  note: { label: string; tag: string };
  snapshot: string;
};

export const useCases: UseCase[] = [
  {
    title: "Before the lecture fades",
    audience: "Students",
    snapshot: "04:12",
    description:
      "When a lecturer draws a diagram or writes the key formula, capture it and add a line about why it matters — before they move on.",
    note: {
      label: "Memory layout — arrays",
      tag: "CS102",
    },
  },
  {
    title: "Code that finally clicked",
    audience: "Developers",
    snapshot: "10:58",
    description:
      "Keep the snippet, the explanation, and the timestamp where a tricky pattern was unpacked — so the next time it 'clicks' is one snap away.",
    note: {
      label: "Debounce in practice",
      tag: "Frontend",
    },
  },
  {
    title: "References worth keeping",
    audience: "Researchers",
    snapshot: "02:31",
    description:
      "Capture the chart, the sentence, and where it lives, all together. Revisit sources without re-walking a whole paper or talk.",
    note: {
      label: "Figure 3 — method",
      tag: "Sources",
    },
  },
  {
    title: "Courses that keep moving",
    audience: "Online learners",
    snapshot: "07:44",
    description:
      "Pause rarely. Capture the slide, let SnapNotes keep the timestamp, and catch up on notes during the next example.",
    note: {
      label: "State in React",
      tag: "React",
    },
  },
  {
    title: "Ideas between the lines",
    audience: "Content explorers",
    snapshot: "01:05",
    description:
      "Spot something worth remembering while you read? Save the moment and the context — instead of hoping you'll find it again.",
    note: {
      label: "Core idea — chapter 3",
      tag: "Reading",
    },
  },
];

export type Faq = { q: string; a: string };

export const faqs: Faq[] = [
  {
    q: "What is SnapNotes?",
    a: "SnapNotes is a browser-native tool for capturing screenshots, timestamps and notes while you learn, research or browse. Instead of switching between a video, a screenshot tool and a notes app, you capture and annotate the moment where it's happening.",
  },
  {
    q: "Which browsers are supported?",
    a: "SnapNotes is designed for Chromium-based browsers — including Chrome, Microsoft Edge, Brave, Arc and similar browsers built on Chromium. It isn't written as a Safari or Firefox extension, so we only claim support where the implementation actually runs.",
  },
  {
    q: "Can I use SnapNotes while watching YouTube?",
    a: "Yes. When you capture while a video is playing, SnapNotes attaches the current timestamp to the capture, so the moment is saved alongside the content you were watching.",
  },
  {
    q: "Is SnapNotes free?",
    a: "SnapNotes is currently free and open-source. There is no subscription or planned paywall — it's an independent, project-based tool.",
  },
  {
    q: "Is SnapNotes open source?",
    a: "Yes. The code lives on GitHub, where you can explore the implementation, report issues and contribute.",
  },
  {
    q: "Do I need an account?",
    a: "You can sign in with a free, passwordless SnapNotes account (Email OTP or Google) to activate the extension. Your account stores only minimal identity info — never your notes or study content.",
  },
  {
    q: "Where are my notes stored?",
    a: "All screenshots, written notes, YouTube video URLs, video titles, timestamps, and exported documents live exclusively on your local device. We never sync or upload your study content to the cloud.",
  },
];
