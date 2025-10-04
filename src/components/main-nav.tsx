
'use client';

import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar';
import { FilePlus, LayoutDashboard, ShieldCheck } from 'lucide-react';
import { useFirebase, useDoc } from '@/firebase';
import { doc } from 'firebase/firestore';
import { useEffect } from 'react';

export function MainNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, firestore } = useFirebase();

  const userProfileRef = user ? doc(firestore, 'users', user.uid) : null;
  const { data: userProfile } = useDoc(userProfileRef);

  useEffect(() => {
    if (user && userProfile && !userProfile.hasActiveSubscription && pathname !== '/subscribe') {
        router.push('/subscribe');
    }
  }, [user, userProfile, pathname, router]);

  const menuItems = [
    {
      href: '/',
      label: 'Generate Report',
      icon: FilePlus,
      requiresSubscription: true,
    },
    {
      href: '/dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      requiresSubscription: true,
    },
  ];

  if (!user) {
    return null;
  }
  
  return (
    <SidebarMenu>
      {menuItems.map((item) => {
        const isDisabled = item.requiresSubscription && !userProfile?.hasActiveSubscription;
        return (
          <SidebarMenuItem key={item.href}>
            <SidebarMenuButton
              asChild
              isActive={pathname === item.href && !isDisabled}
              tooltip={item.label}
              disabled={isDisabled}
              aria-disabled={isDisabled}
            >
              <Link href={isDisabled ? '#' : item.href} aria-disabled={isDisabled}>
                <item.icon />
                <span>{item.label}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}
