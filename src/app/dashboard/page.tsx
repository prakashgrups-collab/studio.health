
'use client';

import { useFirebase } from '@/firebase';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { DashboardCharts } from "@/components/dashboard-charts";
import { Skeleton } from '@/components/ui/skeleton';
import { doc, getDoc } from 'firebase/firestore';

export default function DashboardPage() {
  const { isUserLoading, user, firestore } = useFirebase();
  const router = useRouter();

  useEffect(() => {
    if (!isUserLoading) {
      if (!user) {
        router.push('/login');
      } else {
        const checkSubscription = async () => {
          const userDocRef = doc(firestore, 'users', user.uid);
          const docSnap = await getDoc(userDocRef);
          if (docSnap.exists() && !docSnap.data().hasActiveSubscription) {
            router.push('/subscribe');
          }
        };
        checkSubscription();
      }
    }
  }, [isUserLoading, user, router, firestore]);
  
  if (isUserLoading || !user) {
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
