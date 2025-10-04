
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

export function MainNav() {
  const pathname = usePathname();
  const { user } = useFirebase();
  const adminUid = 'V7OY2Agebuc0GSox8FLYc4uvRnp1';


  const menuItems = [
    {
      href: '/',
      label: 'Generate Report',
      icon: FilePlus,
    },
    {
      href: '/dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
    },
  ];

  const adminMenuItem = {
    href: '/admin',
    label: 'Admin',
    icon: ShieldCheck,
  }

  if (!user) {
    return null;
  }

  return (
    <SidebarMenu>
      {menuItems.map((item) => (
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
       {user.uid === adminUid && (
         <SidebarMenuItem key={adminMenuItem.href}>
          <SidebarMenuButton
            asChild
            isActive={pathname === adminMenuItem.href}
            tooltip={adminMenuItem.label}
          >
            <Link href={adminMenuItem.href}>
              <adminMenuItem.icon />
              <span>{adminMenuItem.label}</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      )}
    </SidebarMenu>
  );
}
