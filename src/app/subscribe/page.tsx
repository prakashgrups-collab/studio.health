'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { doc, serverTimestamp, collection, getDocs, query, where, limit } from 'firebase/firestore';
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
import { Loader2, CheckCircle, Info,IndianRupee } from 'lucide-react';
import {
  setDocumentNonBlocking,
} from '@/firebase';
import { Skeleton } from '@/components/ui/skeleton';

export default function SubscribePage() {
  const { auth, firestore, user, isUserLoading } = useFirebase();
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(true);
  const [subscriptionStatus, setSubscriptionStatus] = useState<'none' | 'pending' | 'active'>('none');

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [isUserLoading, user, router]);

   useEffect(() => {
    const checkSubscriptionStatus = async () => {
      if (user && firestore) {
        setIsCheckingStatus(true);
        const subscriptionsRef = collection(firestore, 'users', user.uid, 'subscriptions');
        const q = query(subscriptionsRef, limit(1));
        try {
          const querySnapshot = await getDocs(q);

          if (!querySnapshot.empty) {
            const subData = querySnapshot.docs[0].data();
            setSubscriptionStatus(subData.status);
            if (subData.status === 'active') {
              router.push('/dashboard');
            }
          } else {
            setSubscriptionStatus('none');
          }
        } catch (error) {
           console.error("Error checking subscription status: ", error);
           setSubscriptionStatus('none');
        }
        finally {
          setIsCheckingStatus(false);
        }
      } else if (!isUserLoading) {
        setIsCheckingStatus(false);
      }
    };
    checkSubscriptionStatus();
  }, [user, firestore, isUserLoading, router]);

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

    // IMPORTANT: Replace with your actual UPI ID and Name
    const upiId = 'YOUR_UPI_ID@your_upi_provider';
    const payeeName = 'Your Name';
    const amount = '200';
    const transactionNote = 'Swasthya Sahayak Subscription';

    const upiUrl = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(payeeName)}&am=${amount}&cu=INR&tn=${encodeURIComponent(transactionNote)}`;

    const subscriptionRef = doc(
      firestore,
      'users',
      user.uid,
      'subscriptions',
      'monthly'
    );
    
    const subscriptionData = {
      id: 'monthly',
      userProfileId: user.uid,
      userEmail: user.email,
      userName: user.displayName,
      requestDate: serverTimestamp(),
      status: 'pending', 
    };

    setDocumentNonBlocking(subscriptionRef, subscriptionData, { merge: true });
    
    // Open UPI payment app
    window.location.href = upiUrl;

    setIsLoading(false);
    setSubscriptionStatus('pending');

    toast({
      title: 'Request Sent & Payment Initiated',
      description: 'Your subscription request is pending. Please complete the payment in your UPI app.',
      action: (
        <Info className="text-blue-500" />
      ),
    });
  };
  
  if (isUserLoading || isCheckingStatus) {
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

  if (subscriptionStatus === 'pending') {
    return (
      <div className="flex items-center justify-center min-h-screen p-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <CardTitle>Subscription Request Pending</CardTitle>
            <CardDescription>
              Thank you for your request. Your subscription is currently awaiting manual approval after payment confirmation.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CheckCircle className="mx-auto h-16 w-16 text-green-500 mb-4" />
            <p className="text-muted-foreground">You can close this page. We will notify you once your subscription is activated.</p>
          </CardContent>
           <CardFooter className="flex flex-col gap-2">
            <Button onClick={handleSubscribe} className="w-full" variant="secondary">
                <IndianRupee className="mr-2 h-4 w-4" /> Re-attempt Payment
            </Button>
            <Button onClick={() => router.push('/')} className="w-full" variant="outline">
              Go to Homepage
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  if (subscriptionStatus === 'active') {
     router.push('/dashboard');
     return null;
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
              <>
                <IndianRupee className="mr-2 h-4 w-4" /> Pay with UPI & Subscribe
              </>
            )}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
