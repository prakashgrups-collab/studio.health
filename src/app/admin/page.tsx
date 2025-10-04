'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { collectionGroup, doc, getDocs, query, serverTimestamp, where } from 'firebase/firestore';
import { useFirebase } from '@/firebase';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

// This is a placeholder for your actual admin UID.
// You should replace this with the actual UID of your admin user account.
const ADMIN_UID = "REPLACE_WITH_YOUR_ADMIN_UID";

interface PendingSubscription {
    id: string; // user id
    email: string;
    name: string;
    requestDate: string;
    subscriptionId: string;
}

export default function AdminPage() {
    const { firestore, user, isUserLoading } = useFirebase();
    const router = useRouter();
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(true);
    const [pendingSubscriptions, setPendingSubscriptions] = useState<PendingSubscription[]>([]);

    useEffect(() => {
        if (!isUserLoading) {
            if (!user || user.uid !== ADMIN_UID) {
                toast({ variant: 'destructive', title: 'Unauthorized', description: 'You do not have access to this page.' });
                router.push('/');
            } else {
                fetchPendingSubscriptions();
            }
        }
    }, [isUserLoading, user, router, toast]);

    const fetchPendingSubscriptions = async () => {
        if (!firestore) return;
        setIsLoading(true);
        try {
            const subscriptionsQuery = query(
                collectionGroup(firestore, 'subscriptions'),
                where('status', '==', 'pending')
            );
            const querySnapshot = await getDocs(subscriptionsQuery);
            const pending: PendingSubscription[] = [];
            for (const doc of querySnapshot.docs) {
                const data = doc.data();
                 // The subscription doc is nested, so the user ID is in the path.
                const userId = doc.ref.parent.parent?.id;
                if (userId) {
                    pending.push({
                        id: userId,
                        email: data.userEmail,
                        name: data.userName,
                        requestDate: data.requestDate?.toDate().toLocaleDateString() || 'N/A',
                        subscriptionId: doc.id,
                    });
                }
            }
            setPendingSubscriptions(pending);
        } catch (error) {
            console.error("Error fetching pending subscriptions:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to fetch pending subscriptions.' });
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleApprove = async (userId: string, subscriptionId: string) => {
        if (!firestore) return;
        try {
            const userProfileRef = doc(firestore, 'users', userId);
            const subscriptionRef = doc(firestore, 'users', userId, 'subscriptions', subscriptionId);

            const endDate = new Date();
            endDate.setMonth(endDate.getMonth() + 1);

            updateDocumentNonBlocking(userProfileRef, { hasActiveSubscription: true });
            updateDocumentNonBlocking(subscriptionRef, { 
                status: 'active',
                startDate: serverTimestamp(),
                endDate,
             });

            toast({ title: 'Success', description: 'Subscription approved.' });
            fetchPendingSubscriptions(); // Refresh list
        } catch (error) {
            console.error("Error approving subscription:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to approve subscription.' });
        }
    };

    if (isLoading || isUserLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Loader2 className="h-12 w-12 animate-spin" />
            </div>
        );
    }
    
    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
            <Card>
                <CardHeader>
                    <CardTitle>Admin Dashboard</CardTitle>
                    <CardDescription>Manage pending subscription requests.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Email</TableHead>
                                <TableHead>Request Date</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Action</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {pendingSubscriptions.length > 0 ? (
                                pendingSubscriptions.map((sub) => (
                                <TableRow key={sub.id}>
                                    <TableCell>{sub.name}</TableCell>
                                    <TableCell>{sub.email}</TableCell>
                                    <TableCell>{sub.requestDate}</TableCell>
                                    <TableCell><Badge variant="secondary">Pending</Badge></TableCell>
                                    <TableCell className="text-right">
                                        <Button size="sm" onClick={() => handleApprove(sub.id, sub.subscriptionId)}>Approve</Button>
                                    </TableCell>
                                </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center">No pending requests.</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
