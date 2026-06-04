'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useAuth } from '@/lib/hooks/useAuth';
import { Button } from '@/components/ui/Button';
import { formatDistanceToNow } from 'date-fns';
import { MessageSquare } from 'lucide-react';

interface Comment {
  id: string;
  content: string;
  parent_id: string | null;
  created_at: string;
  is_deleted: boolean;
  profiles: {
    username: string;
    display_name: string;
    avatar_url: string;
    role: string;
    flair: string;
    flair_color: string;
  };
}

interface CommentThreadProps {
  targetId: string;
  targetType: 'wiki' | 'schematic';
}

export function CommentThread({ targetId, targetType }: CommentThreadProps) {
  const { user } = useAuth();
  const supabase = createClient();
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);

  useEffect(() => {
    fetchComments();
  }, [targetId]);

  const fetchComments = async () => {
    const { data } = await supabase
      .from('comments')
      .select(`*, profiles(username, display_name, avatar_url, role, flair, flair_color)`)
      .eq('entity_id', targetId)
      .eq('entity_type', targetType)
      .order('created_at', { ascending: true });
    
    if (data) setComments(data as Comment[]);
  };

  const handlePost = async (parentId: string | null = null) => {
    if (!newComment.trim() || !user) return;
    
    await supabase.from('comments').insert({
      entity_id: targetId,
      entity_type: targetType,
      author_id: user.id,
      content: newComment,
      parent_id: parentId
    });

    setNewComment('');
    setReplyingTo(null);
    fetchComments();
  };

  // Build tree
  const buildTree = (parentId: string | null): Comment[] => {
    return comments.filter(c => c.parent_id === parentId);
  };

  const CommentNode = ({ comment, depth = 0 }: { comment: Comment; depth?: number }) => {
    const children = buildTree(comment.id);
    const initials = (comment.profiles?.display_name || comment.profiles?.username || '?').substring(0, 2).toUpperCase();

    return (
      <div className={`flex flex-col gap-3 ${depth > 0 ? 'ml-6 pl-4 border-l border-[var(--color-vintage-grape-700)]/40 mt-4' : 'mt-6'}`}>
        <div className="flex gap-3">
          <div className="w-8 h-8 rounded-full bg-[var(--color-vintage-grape-800)] flex items-center justify-center text-[12px] font-bold text-[var(--color-dusty-lavender-300)] flex-shrink-0">
            {comment.profiles?.avatar_url ? <img src={comment.profiles.avatar_url} className="w-full h-full rounded-full" alt="" /> : initials}
          </div>
          
          <div className="flex flex-col flex-1 gap-1">
            <div className="flex items-center gap-2 text-[12px]">
              <a href={`/profile/${comment.profiles?.username}`} className="font-bold text-[var(--color-dusty-lavender-200)] hover:underline">
                {comment.profiles?.display_name || comment.profiles?.username}
              </a>
              {comment.profiles?.role !== 'Member' && (
                <span className="px-1.5 py-0.5 text-[10px] uppercase rounded bg-[var(--color-slate-grey-800)] text-[var(--color-slate-grey-300)]">{comment.profiles?.role}</span>
              )}
              {comment.profiles?.flair && (
                <span className="px-1.5 py-0.5 text-[10px] rounded-full border opacity-80" style={{ color: comment.profiles.flair_color, borderColor: comment.profiles.flair_color }}>
                  {comment.profiles.flair}
                </span>
              )}
              <span className="text-[var(--color-slate-grey-500)]">{formatDistanceToNow(new Date(comment.created_at))} ago</span>
            </div>

            <div className={`text-[14px] leading-relaxed ${comment.is_deleted ? 'text-[var(--color-slate-grey-500)] italic' : 'text-[var(--color-slate-grey-200)]'}`}>
              {comment.is_deleted ? '[deleted]' : comment.content}
            </div>

            {!comment.is_deleted && user && depth < 2 && (
              <button 
                onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)}
                className="text-[12px] text-[var(--color-muted-teal-400)] hover:text-[var(--color-muted-teal-300)] font-medium w-fit mt-1"
              >
                Reply
              </button>
            )}

            {replyingTo === comment.id && (
              <div className="flex flex-col gap-2 mt-3 bg-[var(--color-vintage-grape-900)] p-3 rounded-[6px]">
                <textarea 
                  className="w-full bg-transparent text-[14px] text-[var(--color-dusty-lavender-50)] focus:outline-none resize-y min-h-[60px]"
                  placeholder="Write a reply..."
                  value={newComment} onChange={e => setNewComment(e.target.value)}
                />
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" className="px-3 py-1 text-xs" onClick={() => setReplyingTo(null)}>Cancel</Button>
                  <Button variant="primary" className="px-3 py-1 text-xs" onClick={() => handlePost(comment.id)}>Post Reply</Button>
                </div>
              </div>
            )}
          </div>
        </div>

        {children.map(child => <CommentNode key={child.id} comment={child} depth={depth + 1} />)}
      </div>
    );
  };

  return (
    <div className="flex flex-col w-full">
      <div className="flex items-center gap-2 border-b border-[var(--color-vintage-grape-700)]/60 pb-4 mb-6">
        <MessageSquare size={18} className="text-[var(--color-dusty-lavender-300)]" />
        <h3 className="text-lg font-bold text-[var(--color-dusty-lavender-50)]">Discussion ({comments.length})</h3>
      </div>

      {user ? (
        <div className="flex flex-col gap-3 mb-8 bg-[var(--color-dusty-lavender-900)] border border-[var(--color-vintage-grape-700)]/40 p-4 rounded-[8px]">
          <textarea 
            className="w-full bg-transparent text-[14px] text-[var(--color-dusty-lavender-50)] focus:outline-none resize-y min-h-[80px]"
            placeholder="Add to the discussion..."
            value={!replyingTo ? newComment : ''} 
            onChange={e => {
              if (replyingTo) setReplyingTo(null);
              setNewComment(e.target.value);
            }}
          />
          <div className="flex justify-end">
            <Button variant="primary" onClick={() => handlePost(null)} disabled={!newComment.trim() || !!replyingTo}>Post Comment</Button>
          </div>
        </div>
      ) : (
        <div className="p-4 bg-[var(--color-vintage-grape-900)] border border-[var(--color-vintage-grape-800)] rounded-[8px] text-center mb-8">
          <p className="text-[14px] text-[var(--color-slate-grey-300)]">
            <a href="/auth/login" className="text-[var(--color-muted-teal-400)] hover:underline">Sign in</a> to join the discussion.
          </p>
        </div>
      )}

      <div className="flex flex-col">
        {buildTree(null).map(comment => <CommentNode key={comment.id} comment={comment} />)}
      </div>
    </div>
  );
}