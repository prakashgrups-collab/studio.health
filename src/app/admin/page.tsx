
'use client';

import { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { collectionGroup, query, where, doc, writeBatch } from 'firebase/firestore';
import { useFirebase } from '@/firebase';
import { useCollection, useMemoFirebase } from '@/firebase';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { Loader2, AlertTriangle, ShieldCheck, Ban } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const ADMIN_UID = '7IM30viO1Dc1FQJdmsQqtY3BNf03';

interface SubscriptionRequest {
  id: string;
  userProfileId: string;
  userName: string;
  userEmail: string;
  requestedAt: {
    seconds: number;
    nanoseconds: number;
  };
  status: string;
}

export default function AdminPage() {
  const { user, isUserLoading, firestore } = useFirebase();
  const router = useRouter();
  const { toast } = useToast();

  const subscriptionsQuery = useMemoFirebase(() => {
    // Only construct the query if firestore is available and the user is the admin.
    // Otherwise, return null to prevent an invalid query from running.
    if (!firestore || !user || user.uid !== ADMIN_UID) {
      return null;
    }
    return query(
      collectionGroup(firestore, 'subscriptions'),
      where('status', '==', 'pending')
    );
  }, [firestore, user]);

  const {
    data: pendingSubscriptions,
    isLoading: isSubscriptionsLoading,
    error,
  } = useCollection<SubscriptionRequest>(subscriptionsQuery);

  useEffect(() => {
    // Redirect non-admin users away from this page.
    if (!isUserLoading && (!user || user.uid !== ADMIN_UID)) {
      router.push('/');
    }
  }, [user, isUserLoading, router]);

  const handleRequest = async (
    subscription: SubscriptionRequest,
    action: 'approve' | 'deny'
  ) => {
    if (!firestore) return;
    try {
      const batch = writeBatch(firestore);

      const subscriptionRef = doc(
        firestore,
        'users',
        subscription.userProfileId,
        'subscriptions',
        subscription.id
      );

      if (action === 'approve') {
        const userProfileRef = doc(firestore, 'users', subscription.userProfileId);
        batch.update(subscriptionRef, {
          status: 'active',
          approvedAt: new Date(),
        });
        batch.update(userProfileRef, { hasActiveSubscription: true });
        
        await batch.commit();

        toast({
          title: 'Subscription Approved',
          description: `${subscription.userName}'s subscription has been activated.`,
        });
      } else {
        batch.delete(subscriptionRef);
        await batch.commit();
        toast({
          variant: 'destructive',
          title: 'Subscription Denied',
          description: `${subscription.userName}'s request has been removed.`,
        });
      }
    } catch (e: any) {
      console.error('Failed to process request:', e);
      toast({
        variant: 'destructive',
        title: 'Operation Failed',
        description: e.message || 'An unexpected error occurred.',
      });
    }
  };
  
  // Display a loading spinner while user auth state is being determined
  // or if the user is not the admin. This prevents showing an empty/broken page.
  if (isUserLoading || !user || user.uid !== ADMIN_UID) {
    return (
      <div className="flex h-full w-full items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">
          Admin Dashboard
        </h1>
        <Badge variant="outline">
            <ShieldCheck className="mr-2" /> Admin Access
        </Badge>
      </div>
      <p className="text-muted-foreground">
        Manage pending subscription requests.
      </p>

      <Card>
        <CardHeader>
          <CardTitle>Pending Subscriptions</CardTitle>
          <CardDescription>
            Approve or deny new user subscription requests.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isSubscriptionsLoading && (
             <div className="space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
             </div>
          )}
          {!isSubscriptionsLoading && error && (
            <div className="flex flex-col items-center justify-center gap-4 rounded-lg border border-dashed p-8 text-center">
                <AlertTriangle className="h-12 w-12 text-destructive" />
                <h3 className="text-xl font-semibold">Error Fetching Data</h3>
                <p className="text-muted-foreground max-w-sm">{error.message}</p>
                 <Button variant="outline" onClick={() => window.location.reload()}>Retry</Button>
            </div>
          )}
          {!isSubscriptionsLoading && !error && pendingSubscriptions?.length === 0 && (
            <div className="flex flex-col items-center justify-center gap-4 rounded-lg border border-dashed p-8 text-center">
                <ShieldCheck className="h-12 w-12 text-muted-foreground" />
                <h3 className="text-xl font-semibold">All Caught Up!</h3>
                <p className="text-muted-foreground">There are no pending subscription requests.</p>
            </div>
          )}
           {!isSubscriptionsLoading && !error && (pendingSubscriptions?.length ?? 0) > 0 && (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Requested</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingSubscriptions?.map((sub) => (
                    <TableRow key={sub.id}>
                      <TableCell>
                        <div className="font-medium">{sub.userName}</div>
                        <div className="text-sm text-muted-foreground">
                          {sub.userEmail}
                        </div>
                      </TableCell>
                       <TableCell>
                        {sub.requestedAt ? formatDistanceToNow(new Date(sub.requestedAt.seconds * 1000), { addSuffix: true }) : 'N/A'}
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button
                          size="sm"
                          onClick={() => handleRequest(sub, 'approve')}
                        >
                          <ShieldCheck className="mr-2 h-4 w-4" /> Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleRequest(sub, 'deny')}
                        >
                          <Ban className="mr-2 h-4 w-4" /> Deny
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
           )}
        </CardContent>
      </Card>
    </div>
  );
}
