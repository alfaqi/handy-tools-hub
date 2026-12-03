import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import { KeyRoundIcon, type LucideIcon } from "lucide-react";

export interface Tool {
  /** URL segment, without a leading slash. */
  path: string;
  name: string;
  description: string;
  icon: LucideIcon;
  /** Loaded on demand, so one tool's dependencies don't slow down the others. */
  component: LazyExoticComponent<ComponentType>;
}

/** To add a tool, add its page under `src/tools/` and an entry here. */
export const TOOLS: Tool[] = [
  {
    path: "password-generator",
    name: "Password Generator",
    description:
      "Generated in your browser. Passwords are never sent or saved by this app.",
    icon: KeyRoundIcon,
    component: lazy(() => import("./password-generator/page")),
  },
];
