import {
  Activity,
  Bandage,
  Droplets,
  Eye,
  Flame,
  Flower2,
  HeartPulse,
  Pill,
  ShieldPlus,
  Sun,
  Wind,
  type LucideIcon,
} from "lucide-react";

/** Maps a backend class icon key to a lucide icon component. */
const MAP: Record<string, LucideIcon> = {
  pill: Pill,
  "shield-plus": ShieldPlus,
  flower: Flower2,
  flame: Flame,
  droplet: Droplets,
  "heart-pulse": HeartPulse,
  wind: Wind,
  sun: Sun,
  hand: Bandage,
  eye: Eye,
  activity: Activity,
};

export function classIcon(key: string | undefined): LucideIcon {
  return (key && MAP[key]) || Pill;
}
