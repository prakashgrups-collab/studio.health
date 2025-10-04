'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar';
import { FilePlus, LayoutDashboard, Shield } from 'lucide-react';
import { useFirebase } from '@/firebase';

const ADMIN_UID = '7IM30viO1Dc1FQJdmsQqtY3BNf03';

export function MainNav() {
  const pathname = usePathname();
  const { user } = useFirebase();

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

  const adminMenuItems = [
     {
      href: '/admin',
      label: 'Admin',
      icon: Shield,
    }
  ]

  if (!user) {
    return null;
  }
  
  const isAdmin = user.uid === ADMIN_UID;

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
       {isAdmin && adminMenuItems.map((item) => (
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
