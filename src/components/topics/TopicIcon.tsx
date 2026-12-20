import {
  BriefcaseBusiness,
  GraduationCap,
  HeartPulse,
  House,
  Landmark,
  Leaf,
  MessageCircleHeart,
  MonitorSmartphone,
  Palette,
  Plane,
  ShoppingBag,
  Utensils,
  type LucideIcon,
} from 'lucide-react';
import { themeOf } from '../../theme';

/** The second value is the level whose colours the tile takes */
const ICONS: Record<string, [LucideIcon, number]> = {
  travel: [Plane, 5],
  food: [Utensils, 2],
  shopping: [ShoppingBag, 3],
  health: [HeartPulse, 4],
  home: [House, 1],
  people: [MessageCircleHeart, 6],
  leisure: [Palette, 2],
  nature: [Leaf, 4],
  work: [BriefcaseBusiness, 6],
  study: [GraduationCap, 1],
  tech: [MonitorSmartphone, 5],
  society: [Landmark, 3],
};

export function TopicIcon({ topic }: { topic: string }) {
  const [Icon, level] = ICONS[topic];
  const { cover, on } = themeOf(level);
  return (
    <span aria-hidden="true" className="grid h-16 w-16 shrink-0 place-items-center rounded-[20px]" style={{ background: cover[0], color: on }}>
      <Icon className="h-8 w-8" strokeWidth={1.9} />
    </span>
  );
}
