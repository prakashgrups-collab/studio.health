'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { doc, serverTimestamp, collection, getDocs, query, where, limit } from 'firebase/firestore';
import { useFirebase, setDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';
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
import { Loader2, CheckCircle, Info, IndianRupee } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

export default function SubscribePage() {
  const { auth, firestore, user, isUserLoading } = useFirebase();
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(true);
  const [subscriptionStatus, setSubscriptionStatus] = useState<'none' | 'pending' | 'active'>('none');
  
  const upiId = 'shlokshukla@okaxis';
  const amount = '200';
  const planName = 'Monthly Subscription';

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
        const q = query(subscriptionsRef, where("status", "==", "active"), limit(1));
        try {
          const querySnapshot = await getDocs(q);

          if (!querySnapshot.empty) {
             setSubscriptionStatus('active');
             router.push('/');
          } else {
            const pendingQuery = query(subscriptionsRef, where("status", "==", "pending"), limit(1));
            const pendingSnapshot = await getDocs(pendingQuery);
            if (!pendingSnapshot.empty) {
              setSubscriptionStatus('pending');
            } else {
              setSubscriptionStatus('none');
            }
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

    const subscriptionRef = doc(collection(firestore, 'users', user.uid, 'subscriptions'));
    
    const subscriptionData = {
      id: subscriptionRef.id,
      userProfileId: user.uid,
      userName: user.displayName,
      userEmail: user.email,
      requestedAt: serverTimestamp(),
      status: 'pending',
      planName,
      amount
    };

    setDocumentNonBlocking(subscriptionRef, subscriptionData);
    
    const upiUrl = `upi://pay?pa=${upiId}&pn=Swasthya%20Sahayak&am=${amount}&cu=INR&tn=Subscription%20for%20${user.email}`;
    window.location.href = upiUrl;

    // Give time for the UPI app to open
    setTimeout(() => {
        setSubscriptionStatus('pending');
        setIsLoading(false);
        toast({
          title: 'Payment Initiated',
          description: "Your subscription is pending. We'll approve it once payment is confirmed.",
        });
    }, 3000);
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
              Your subscription is awaiting approval. This should happen shortly after your payment is confirmed.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Info className="mx-auto h-16 w-16 text-blue-500 mb-4" />
            <p className="text-muted-foreground">You can close this page. You will have access once your subscription is approved.</p>
             <Button onClick={() => window.location.reload()} className="mt-4" variant="outline">
              Check Status
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (subscriptionStatus === 'active') {
     return (
        <div className="flex items-center justify-center min-h-screen p-4">
            <Card className="w-full max-w-md text-center">
                 <CardHeader>
                    <CardTitle>Redirecting...</CardTitle>
                 </CardHeader>
                 <CardContent>
                    <Loader2 className="mx-auto h-12 w-12 animate-spin" />
                 </CardContent>
            </Card>
        </div>
     );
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
            <div className='flex items-center justify-center'>
              <p className="text-5xl font-bold">₹{amount}</p>
              <p className="text-muted-foreground self-end mb-1">/month</p>
            </div>
            <p className="text-muted-foreground mt-2">{planName}</p>
        </CardContent>
        <CardFooter>
          <Button onClick={handleSubscribe} className="w-full" disabled={isLoading}>
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <>
                <IndianRupee className="mr-2 h-4 w-4" /> Pay with UPI
              </>
            )}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
