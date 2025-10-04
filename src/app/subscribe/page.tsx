
'use client';

import { useFirebase } from '@/firebase';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Check, Loader2, IndianRupee, QrCode } from 'lucide-react';
import { useDoc, useMemoFirebase } from '@/firebase';
import { collection, query, where, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';

export default function SubscribePage() {
  const { isUserLoading, user, firestore } = useFirebase();
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [hasPendingRequest, setHasPendingRequest] = useState(false);
  const [isCheckingRequest, setIsCheckingRequest] = useState(true);

  const userProfileRef = user ? useMemoFirebase(() => doc(firestore, 'users', user.uid), [firestore, user]) : null;
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
    if (userProfile?.hasActiveSubscription) {
      router.push('/');
    }
  }, [isUserLoading, user, router, userProfile]);

  useEffect(() => {
    const checkPendingRequest = async () => {
      if (user && firestore) {
        setIsCheckingRequest(true);
        const subscriptionsRef = collection(firestore, `users/${user.uid}/subscriptions`);
        const q = query(subscriptionsRef, where('status', '==', 'pending'));
        const querySnapshot = await getDocs(q);
        setHasPendingRequest(!querySnapshot.empty);
        setIsCheckingRequest(false);
      }
    };
    checkPendingRequest();
  }, [user, firestore]);

  const handleSubscriptionRequest = async () => {
    if (!user || !firestore) return;
    setIsLoading(true);
    try {
        const subscriptionsRef = collection(firestore, `users/${user.uid}/subscriptions`);
        await addDoc(subscriptionsRef, {
            userProfileId: user.uid,
            userName: user.displayName,
            userEmail: user.email,
            status: 'pending',
            requestedAt: serverTimestamp(),
            plan: 'Monthly',
            amount: 200,
        });

      toast({
        title: 'Request Sent!',
        description: 'Your subscription request is pending approval. You will be notified once it is reviewed.',
      });
      setHasPendingRequest(true);
    } catch (e: any) {
      console.error('Subscription request failed:', e);
      toast({
        variant: 'destructive',
        title: 'Request Failed',
        description: e.message || 'An unexpected error occurred.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isUserLoading || isProfileLoading || isCheckingRequest) {
    return (
      <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-4 w-1/2" />
        <Card className="max-w-lg mx-auto">
          <CardHeader>
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-1/2 mt-2" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">
          Subscription Required
        </h1>
      </div>
      <p className="text-muted-foreground">
        Please subscribe to access all features of Swasthya Sahayak.
      </p>

      <div className="flex justify-center mt-8">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IndianRupee /> Monthly Plan
            </CardTitle>
            <CardDescription>
              Get unlimited access to all features.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-4xl font-bold text-center">
              ₹200 <span className="text-lg font-normal text-muted-foreground">/ month</span>
            </div>
            
             <div className="space-y-2 text-sm text-muted-foreground">
              <p className="flex items-start gap-2">
                <Check className="h-4 w-4 mt-1 text-primary shrink-0" />
                <span>Unlimited AI health report generation.</span>
              </p>
              <p className="flex items-start gap-2">
                <Check className="h-4 w-4 mt-1 text-primary shrink-0" />
                <span>Track your health progress over time.</span>
              </p>
              <p className="flex items-start gap-2">
                <Check className="h-4 w-4 mt-1 text-primary shrink-0" />
                <span>Personalized insights and recommendations.</span>
              </p>
            </div>
            
            <div className="border-t pt-4 text-center">
                <p className="text-sm font-semibold mb-2">Scan to Pay with UPI</p>
                <div className="flex justify-center">
                    <QrCode className="w-32 h-32" />
                </div>
                 <p className="text-xs text-muted-foreground mt-2">After payment, click the button below to request activation.</p>
            </div>
          </CardContent>
          <CardFooter>
            {hasPendingRequest ? (
               <Button className="w-full" disabled>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Request Pending
              </Button>
            ) : (
              <Button className="w-full" onClick={handleSubscriptionRequest} disabled={isLoading}>
                {isLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  'Request Subscription Activation'
                )}
              </Button>
            )}
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
