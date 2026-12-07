export type NavItem = { href: string; label: string };

/** Top tabs. "My Profile" lives in the profile menu on the right. */
export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Home" },
  { href: "/opportunities", label: "Opportunities" },
  { href: "/skill-lab", label: "Skill Lab" },
  { href: "/scholarships", label: "Scholarships" },
  { href: "/cv", label: "CV & Portfolio" },
  { href: "/library", label: "Knowledge Library" },
  { href: "/finance", label: "Finance & Venture" },
];
