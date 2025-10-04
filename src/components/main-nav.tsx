'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar';
import { FilePlus, LayoutDashboard, ShieldCheck } from 'lucide-react';
import { useFirebase } from '@/firebase';

// This is a placeholder for your actual admin UID.
// You should replace this with the actual UID of your admin user account.
const ADMIN_UID = "REPLACE_WITH_YOUR_ADMIN_UID";

export function MainNav() {
  const pathname = usePathname();
  const { user } = useFirebase();

  const menuItems = [
    {
      href: '/',
      label: 'Generate Report',
      icon: FilePlus,
      adminOnly: false,
    },
    {
      href: '/dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      adminOnly: false,
    },
    {
      href: '/admin',
      label: 'Admin',
      icon: ShieldCheck,
      adminOnly: true,
    },
  ];

  const visibleMenuItems = menuItems.filter(item => {
    if (!item.adminOnly) return true;
    return user && user.uid === ADMIN_UID;
  });


  return (
    <SidebarMenu>
      {visibleMenuItems.map((item) => (
        <SidebarMenuItem key={item.href}>
          <SidebarMenuButton
            asChild
            isActive={pathname === item.href}
            tooltip={item.label}
          >
            <Link href={item.href}>
              <item.icon />
              <span>{item.label}</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}
