import { MessageCircle, Receipt, Wallet } from "lucide-react";

export const navItems = [
  { href: "/expenses", label: "Expenses", icon: Receipt },
  { href: "/income", label: "Income", icon: Wallet },
  { href: "/assistant", label: "Assistant", icon: MessageCircle },
];

export function isNavItemActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
