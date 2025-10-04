'use client';

import { useFirebase } from '@/firebase';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { doc } from 'firebase/firestore';
import { useDoc, useMemoFirebase } from '@/firebase';
import { DashboardCharts } from "@/components/dashboard-charts";
import { Skeleton } from '@/components/ui/skeleton';

export default function DashboardPage() {
  const { isUserLoading, user, firestore } = useFirebase();
  const router = useRouter();
  const [isSubscriptionLoading, setSubscriptionLoading] = useState(true);

  const userProfileRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userProfile, isLoading: isUserProfileLoading } = useDoc(userProfileRef);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [isUserLoading, user, router]);
  
  useEffect(() => {
    if (!isUserProfileLoading) {
      setSubscriptionLoading(false);
      if (userProfile && !userProfile.hasActiveSubscription) {
        router.push('/subscribe');
      }
    }
  }, [isUserProfileLoading, userProfile, router]);

  if (isUserLoading || isSubscriptionLoading || isUserProfileLoading || !userProfile?.hasActiveSubscription) {
    return (
      <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
        <div className="flex items-center justify-between space-y-2">
          <Skeleton className="h-8 w-1/3" />
        </div>
        <Skeleton className="h-4 w-1/2" />
        <div className="grid gap-6 sm:grid-cols-1 lg:grid-cols-2">
          <Skeleton className="h-[300px] w-full" />
          <Skeleton className="h-[300px] w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
       <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">
          Progress Dashboard
        </h1>
      </div>
      <p className="text-muted-foreground">
        Visualize your health journey. Here's a look at your progress over time.
      </p>
      <DashboardCharts />
    </div>
  );
}
