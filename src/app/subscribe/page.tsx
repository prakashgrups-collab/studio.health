
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { doc, getDoc } from 'firebase/firestore';
import { useFirebase } from '@/firebase';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Hourglass } from 'lucide-react';

export default function SubscribePage() {
  const { isUserLoading, user, firestore } = useFirebase();
  const router = useRouter();

  useEffect(() => {
    if (!isUserLoading) {
      if (!user) {
        router.push('/login');
      } else {
        // Check if the user is already approved.
        const userDocRef = doc(firestore, 'users', user.uid);
        getDoc(userDocRef).then((docSnap) => {
          if (docSnap.exists() && docSnap.data().hasActiveSubscription) {
            router.push('/');
          }
        });
      }
    }
  }, [isUserLoading, user, router, firestore]);
  
  if (isUserLoading || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen p-4">
        <Card className="w-[400px]">
          <CardHeader>
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <Hourglass className="mx-auto h-12 w-12 text-primary" />
          <CardTitle className="mt-4 text-2xl font-bold">Approval Pending</CardTitle>
          <CardDescription>
            Your account has been created successfully.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4 text-center">
          <p>
            An administrator needs to approve your account before you can access the dashboard.
          </p>
          <p className="text-sm text-muted-foreground">
            You will be able to log in and use the features once your account is approved. Thank you for your patience.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
