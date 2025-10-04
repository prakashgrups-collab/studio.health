
'use client';

import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar';
import { FilePlus, LayoutDashboard, ShieldCheck } from 'lucide-react';
import { useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { useEffect } from 'react';

const ADMIN_UID = 'V7OY2Agebuc0GSox8FLYc4uvRnp1';

export function MainNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, firestore } = useFirebase();

  const userProfileRef = useMemoFirebase(
    () => (user ? doc(firestore, 'users', user.uid) : null),
    [user, firestore]
  );
  const { data: userProfile } = useDoc(userProfileRef);

  useEffect(() => {
    if (user && userProfile && !userProfile.hasActiveSubscription && pathname !== '/subscribe' && user.uid !== ADMIN_UID) {
        router.push('/subscribe');
    }
  }, [user, userProfile, pathname, router]);

  const menuItems = [
    {
      href: '/',
      label: 'Generate Report',
      icon: FilePlus,
      requiresSubscription: true,
      adminOnly: false,
    },
    {
      href: '/dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      requiresSubscription: true,
      adminOnly: false,
    },
    {
      href: '/admin',
      label: 'Admin',
      icon: ShieldCheck,
      requiresSubscription: false,
      adminOnly: true,
    },
  ];

  if (!user) {
    return null;
  }
  
  const isAdmin = user.uid === ADMIN_UID;

  return (
    <SidebarMenu>
      {menuItems.map((item) => {
        if (item.adminOnly && !isAdmin) {
          return null;
        }

        const isDisabled = item.requiresSubscription && !userProfile?.hasActiveSubscription && !isAdmin;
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
