'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { doc, serverTimestamp } from 'firebase/firestore';
import { useFirebase } from '@/firebase';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Loader2, CheckCircle } from 'lucide-react';
import {
  setDocumentNonBlocking,
  updateDocumentNonBlocking,
} from '@/firebase/non-blocking-updates';
import { Skeleton } from '@/components/ui/skeleton';

export default function SubscribePage() {
  const { auth, firestore, user, isUserLoading } = useFirebase();
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [isUserLoading, user, router]);

  const handleSubscribe = async () => {
    if (!user) {
      toast({
        variant: 'destructive',
        title: 'Not authenticated',
        description: 'You must be logged in to subscribe.',
      });
      return;
    }

    setIsLoading(true);
    try {
      // In a real app, you would integrate with a payment provider like Stripe or Razorpay.
      // For this demo, we'll simulate a successful payment and update the user's subscription status.

      const userProfileRef = doc(firestore, 'users', user.uid);
      const subscriptionRef = doc(
        firestore,
        'users',
        user.uid,
        'subscriptions',
        'monthly'
      );
      
      const endDate = new Date();
      endDate.setMonth(endDate.getMonth() + 1);

      const subscriptionData = {
        id: 'monthly',
        userProfileId: user.uid,
        startDate: serverTimestamp(),
        endDate,
        status: 'active',
      };

      // Create subscription and update user profile
      setDocumentNonBlocking(subscriptionRef, subscriptionData, { merge: true });
      updateDocumentNonBlocking(userProfileRef, { hasActiveSubscription: true });

      toast({
        title: 'Subscription Successful!',
        description: 'Welcome! You now have full access.',
        action: (
          <CheckCircle className="text-green-500" />
        ),
      });

      // Redirect to the main app page after a short delay
      setTimeout(() => router.push('/'), 2000);

    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Subscription Failed',
        description: error.message || 'An unexpected error occurred.',
      });
       setIsLoading(false);
    }
  };
  
  if (isUserLoading) {
      return (
        <div className="flex items-center justify-center min-h-screen p-4">
             <Card className="w-[400px]">
                <CardHeader>
                    <Skeleton className="h-8 w-2/3" />
                    <Skeleton className="h-4 w-1/2" />
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-16 w-full" />
                </CardContent>
                <CardFooter>
                    <Skeleton className="h-10 w-full" />
                </CardFooter>
            </Card>
        </div>
      )
  }

  return (
    <div className="flex items-center justify-center min-h-screen p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Unlock Your Health Insights</CardTitle>
          <CardDescription>
            Subscribe to get full access to AI-powered health reports and progress tracking.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center">
            <p className="text-4xl font-bold">₹200</p>
            <p className="text-muted-foreground">per month</p>
        </CardContent>
        <CardFooter>
          <Button onClick={handleSubscribe} className="w-full" disabled={isLoading}>
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
             'Subscribe Now'
            )}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
