import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import {
  DiffIcon,
  FileArchiveIcon,
  KeyRoundIcon,
  type LucideIcon,
} from "lucide-react";

export interface Tool {
  /** URL segment, without a leading slash. */
  path: string;
  name: string;
  description: string;
  icon: LucideIcon;
  /** Use a wider page shell (e.g. multi-pane tools). */
  wide?: boolean;
  /** Loaded on demand, so one tool's dependencies don't slow down the others. */
  component: LazyExoticComponent<ComponentType>;
}

/** To add a tool, add its page under `src/tools/` and an entry here. */
export const TOOLS: Tool[] = [
  {
    path: "simple-text-diff",
    name: "Simple Text Diff",
    description: "Compared in your browser. Text is never sent or saved by this app.",
    icon: DiffIcon,
    component: lazy(() => import("./simple-text-diff/page")),
  },
  {
    path: "password-generator",
    name: "Password Generator",
    description:
      "Generated in your browser. Passwords are never sent or saved by this app.",
    icon: KeyRoundIcon,
    component: lazy(() => import("./password-generator/page")),
  },
  {
    path: "xfa-extractor",
    name: "XFA PDF Extractor",
    description: "Extracted in your browser. Files are never sent or saved by this app.",
    icon: FileArchiveIcon,
    wide: true,
    component: lazy(() => import("./xfa-extractor/page")),
  },
];
