import { useState, useEffect } from 'react';
import { ButtonVariant } from '@/components/ui/button-variants';
import { UserPlus, UserMinus } from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, addDoc, deleteDoc, doc } from 'firebase/firestore';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/useAuthStore';

interface FollowButtonProps {
  targetUserId: string;
}

export function FollowButton({ targetUserId }: FollowButtonProps) {
  const { user } = useAuthStore();
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [followDocId, setFollowDocId] = useState<string | null>(null);

  useEffect(() => {
    checkFollowStatus();
  }, [user, targetUserId]);

  const checkFollowStatus = async () => {
    if (!user || user.uid === targetUserId) return;

    const q = query(
      collection(db, 'follows'),
      where('followerId', '==', user.uid),
      where('followingId', '==', targetUserId)
    );
    const snap = await getDocs(q);
    
    if (!snap.empty) {
      setIsFollowing(true);
      setFollowDocId(snap.docs[0].id);
    } else {
      setIsFollowing(false);
      setFollowDocId(null);
    }
  };

  const handleFollow = async () => {
    if (!user || user.uid === targetUserId) return;
    
    setLoading(true);
    try {
      if (isFollowing && followDocId) {
        await deleteDoc(doc(db, 'follows', followDocId));
        setIsFollowing(false);
        setFollowDocId(null);
        toast.success('Unfollowed');
      } else {
        const docRef = await addDoc(collection(db, 'follows'), {
          followerId: user.uid,
          followingId: targetUserId,
          createdAt: new Date(),
        });
        setIsFollowing(true);
        setFollowDocId(docRef.id);
        toast.success('Following');
      }
    } catch (error) {
      console.error('Follow error:', error);
      toast.error('Failed to update follow status');
    } finally {
      setLoading(false);
    }
  };

  if (!user || user.uid === targetUserId) return null;

  return (
    <ButtonVariant
      variant={isFollowing ? 'outline' : 'gradient'}
      size="sm"
      onClick={handleFollow}
      disabled={loading}
      className="gap-2"
    >
      {isFollowing ? (
        <>
          <UserMinus className="w-4 h-4" />
          Unfollow
        </>
      ) : (
        <>
          <UserPlus className="w-4 h-4" />
          Follow
        </>
      )}
    </ButtonVariant>
  );
}
