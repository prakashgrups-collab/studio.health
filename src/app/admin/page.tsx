
'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import { collection, doc, query, where, updateDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';

interface UserProfile {
  id: string;
  name: string;
  email: string;
  hasActiveSubscription: boolean;
}

export default function AdminPage() {
  const { isUserLoading, user, firestore } = useFirebase();
  const router = useRouter();
  const { toast } = useToast();
  const [updatingUsers, setUpdatingUsers] = useState<string[]>([]);
  const adminUid = 'V7OY2Agebuc0GSox8FLYc4uvRnp1';

  useEffect(() => {
    if (!isUserLoading) {
      if (!user || user.uid !== adminUid) {
        toast({
          variant: 'destructive',
          title: 'Unauthorized',
          description: 'You do not have access to this page.',
        });
        router.push('/');
      }
    }
  }, [isUserLoading, user, router, toast]);

  const pendingUsersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'users'), where('hasActiveSubscription', '==', false));
  }, [firestore]);

  const { data: pendingUsers, isLoading: isLoadingUsers } = useCollection<UserProfile>(pendingUsersQuery);

  const handleUpdateSubscription = async (userId: string, status: boolean) => {
    if (!firestore) return;
    setUpdatingUsers((prev) => [...prev, userId]);
    try {
      const userDocRef = doc(firestore, 'users', userId);
      await updateDoc(userDocRef, { hasActiveSubscription: status });
      toast({
        title: `User ${status ? 'Approved' : 'Denied'}`,
        description: `The user's subscription status has been updated.`,
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Update Failed',
        description: error.message || 'Could not update user status.',
      });
    } finally {
      setUpdatingUsers((prev) => prev.filter((id) => id !== userId));
    }
  };

  if (isUserLoading || !user || user.uid !== adminUid) {
    return (
       <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-4 w-1/2" />
        <Card>
          <CardContent className="p-6">
            <Skeleton className="h-64 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">
          Admin Dashboard
        </h1>
      </div>
      <p className="text-muted-foreground">
        Manage pending user subscription requests.
      </p>

      <Card>
        <CardHeader>
          <CardTitle>Pending Approvals</CardTitle>
          <CardDescription>
            The users below are waiting for subscription approval.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoadingUsers && (
                <>
                  <TableRow>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-8 w-36 ml-auto" /></TableCell>
                  </TableRow>
                   <TableRow>
                    <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-8 w-36 ml-auto" /></TableCell>
                  </TableRow>
                </>
              )}
              {!isLoadingUsers && pendingUsers?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className="h-24 text-center">
                    No pending requests.
                  </TableCell>
                </TableRow>
              )}
              {pendingUsers?.map((pendingUser) => (
                <TableRow key={pendingUser.id}>
                  <TableCell className="font-medium">{pendingUser.name}</TableCell>
                  <TableCell>{pendingUser.email}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      className="mr-2"
                      onClick={() => handleUpdateSubscription(pendingUser.id, true)}
                      disabled={updatingUsers.includes(pendingUser.id)}
                    >
                      {updatingUsers.includes(pendingUser.id) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Approve
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleUpdateSubscription(pendingUser.id, false)} // Or a different "deny" logic
                      disabled={updatingUsers.includes(pendingUser.id)}
                    >
                       {updatingUsers.includes(pendingUser.id) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Deny
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
