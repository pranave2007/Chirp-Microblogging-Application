import { useEffect, useState } from 'react';
import {
  Heart,
  MessageCircle,
  Trash2,
  Send,
  RefreshCw,
  Share
} from 'lucide-react';
import { supabase } from '../supabaseClient';

const AVATAR_COLORS = [
  '#1D9BF0',
  '#7856FF',
  '#F91880',
  '#00BA7C',
  '#FF7A00'
];

function getAvatarColor(name = 'User') {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function formatRelativeTime(dateString) {
  const diffSeconds = Math.floor((Date.now() - new Date(dateString)) / 1000);
  if (diffSeconds < 60) return 'now';
  const diffMins = Math.floor(diffSeconds / 60);
  if (diffMins < 60) return `${diffMins}m`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d`;
  return new Date(dateString).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric'
  });
}

export default function Feed({
  user,
  refresh,
  searchQuery = '',
  onlyOwnPosts = false,
  onSelectTag,
  onNotify
}) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [comments, setComments] = useState({});
  const [openComments, setOpenComments] = useState({});
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [popLikeId, setPopLikeId] = useState(null);

  async function loadPosts(isManual = false) {
    if (isManual) setRefreshing(true);

    const { data, error } = await supabase
      .from('posts')
      .select(`
        id,
        content,
        user_id,
        created_at,
        profiles(username),
        likes(id, user_id),
        comments(
          id,
          content,
          user_id,
          profiles(username)
        )
      `)
      .order('created_at', { ascending: false });

    if (error) {
      console.error(error.message);
      if (onNotify) onNotify('Unable to load posts: ' + error.message, 'error');
    } else {
      setPosts(data || []);
    }

    setLoading(false);
    setRefreshing(false);
  }

  useEffect(() => {
    loadPosts();
  }, [refresh]);

  async function toggleLike(post) {
    const existing = post.likes.find(like => like.user_id === user.id);

    setPopLikeId(post.id);
    setTimeout(() => setPopLikeId(null), 280);

    setPosts(prev =>
      prev.map(p => {
        if (p.id !== post.id) return p;
        return {
          ...p,
          likes: existing
            ? p.likes.filter(l => l.user_id !== user.id)
            : [...p.likes, { id: 'temp-' + Date.now(), user_id: user.id }]
        };
      })
    );

    const result = existing
      ? await supabase.from('likes').delete().eq('id', existing.id)
      : await supabase.from('likes').insert({
          user_id: user.id,
          post_id: post.id
        });

    if (result.error) {
      if (onNotify) onNotify(result.error.message, 'error');
      loadPosts();
      return;
    }

    loadPosts();
  }

  async function addComment(postId) {
    const content = comments[postId]?.trim();
    if (!content) return;

    const { error } = await supabase.from('comments').insert({
      user_id: user.id,
      post_id: postId,
      content
    });

    if (error) {
      if (onNotify) onNotify(error.message, 'error');
      return;
    }

    setComments(prev => ({ ...prev, [postId]: '' }));
    setOpenComments(prev => ({ ...prev, [postId]: true }));
    if (onNotify) onNotify('Reply posted');
    loadPosts();
  }

  async function deletePost(postId) {
    const { error } = await supabase.from('posts').delete().eq('id', postId);

    if (error) {
      if (onNotify) onNotify(error.message, 'error');
      return;
    }

    setConfirmDeleteId(null);
    setPosts(prev => prev.filter(p => p.id !== postId));
    if (onNotify) onNotify('Post deleted');
  }

  function handleCopyPost(post) {
    const text = `@${post.profiles?.username || 'User'}: ${post.content}`;
    navigator.clipboard?.writeText(text);
    if (onNotify) onNotify('Copied to clipboard');
  }

  function renderContentWithHashtags(text) {
    const parts = text.split(/(#[a-zA-Z0-9_]+)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('#') && part.length > 1) {
        return (
          <button
            type="button"
            key={idx}
            className="x-hashtag"
            onClick={() => onSelectTag && onSelectTag(part)}
          >
            {part}
          </button>
        );
      }
      return part;
    });
  }

  const visiblePosts = posts.filter(post => {
    if (onlyOwnPosts && post.user_id !== user.id) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const author = (post.profiles?.username || '').toLowerCase();
    return post.content.toLowerCase().includes(q) || author.includes(q);
  });

  if (loading) {
    return (
      <div className="x-feed">
        {[1, 2, 3, 4].map(n => (
          <div className="x-post-row skeleton-row" key={n}>
            <div className="skeleton-avatar" />
            <div className="skeleton-col">
              <div className="skeleton-bar short" />
              <div className="skeleton-bar full" />
              <div className="skeleton-bar medium" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="x-feed">
      <div className="feed-sync-bar">
        <button
          type="button"
          className="sync-posts-btn"
          onClick={() => loadPosts(true)}
          disabled={refreshing}
        >
          <RefreshCw size={13} className={refreshing ? 'spin' : ''} />
          <span>
            {refreshing
              ? 'Updating timeline...'
              : `Refresh timeline (${visiblePosts.length})`}
          </span>
        </button>
      </div>

      {visiblePosts.length === 0 && (
        <div className="x-empty">
          <h3>Nothing to see here — yet</h3>
          <p>
            {searchQuery
              ? `No posts matched "${searchQuery}".`
              : 'When posts are published, they will show up right here.'}
          </p>
        </div>
      )}

      {visiblePosts.map(post => {
        const authorName = post.profiles?.username || 'User';
        const liked = post.likes.some(like => like.user_id === user.id);
        const isCommentsExpanded =
          openComments[post.id] ?? post.comments.length > 0;

        return (
          <article className="x-post-row" key={post.id}>
            <div
              className="x-avatar"
              style={{ backgroundColor: getAvatarColor(authorName) }}
            >
              {authorName[0].toUpperCase()}
            </div>

            <div className="x-post-main">
              <div className="x-post-meta">
                <strong className="x-author-name">{authorName}</strong>
                <span className="x-author-handle">@{authorName}</span>
                <span className="x-dot">·</span>
                <time
                  className="x-time"
                  title={new Date(post.created_at).toLocaleString()}
                >
                  {formatRelativeTime(post.created_at)}
                </time>
              </div>

              <p className="x-post-text">
                {renderContentWithHashtags(post.content)}
              </p>

              {/* X ACTION BAR */}
              <div className="x-action-bar">
                <button
                  type="button"
                  className={`x-act reply-act ${
                    isCommentsExpanded ? 'active' : ''
                  }`}
                  onClick={() =>
                    setOpenComments(prev => ({
                      ...prev,
                      [post.id]: !isCommentsExpanded
                    }))
                  }
                  aria-label="Reply"
                >
                  <span className="x-act-icon">
                    <MessageCircle size={17} />
                  </span>
                  <span>{post.comments.length || ''}</span>
                </button>

                <button
                  type="button"
                  className={`x-act like-act ${liked ? 'liked' : ''} ${
                    popLikeId === post.id ? 'pop' : ''
                  }`}
                  onClick={() => toggleLike(post)}
                  aria-label="Like"
                >
                  <span className="x-act-icon">
                    <Heart
                      size={17}
                      fill={liked ? '#F91880' : 'none'}
                      color={liked ? '#F91880' : 'currentColor'}
                    />
                  </span>
                  <span>{post.likes.length || ''}</span>
                </button>

                <button
                  type="button"
                  className="x-act share-act"
                  onClick={() => handleCopyPost(post)}
                  aria-label="Copy post"
                  title="Copy post"
                >
                  <span className="x-act-icon">
                    <Share size={17} />
                  </span>
                </button>

                {post.user_id === user.id && (
                  <div className="x-delete-slot">
                    {confirmDeleteId === post.id ? (
                      <div className="x-confirm-delete">
                        <button
                          type="button"
                          className="x-del-confirm"
                          onClick={() => deletePost(post.id)}
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          className="x-del-cancel"
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="x-act delete-act"
                        onClick={() => setConfirmDeleteId(post.id)}
                        aria-label="Delete post"
                        title="Delete post"
                      >
                        <span className="x-act-icon">
                          <Trash2 size={16} />
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* REPLIES THREAD */}
              {isCommentsExpanded && (
                <div className="x-thread">
                  {post.comments.map(comment => {
                    const commenter = comment.profiles?.username || 'User';
                    return (
                      <div className="x-reply-item" key={comment.id}>
                        <span
                          className="x-reply-avatar"
                          style={{ backgroundColor: getAvatarColor(commenter) }}
                        >
                          {commenter[0].toUpperCase()}
                        </span>
                        <div className="x-reply-content">
                          <div className="x-reply-head">
                            <strong>{commenter}</strong>
                            <span>@{commenter}</span>
                          </div>
                          <p>{comment.content}</p>
                        </div>
                      </div>
                    );
                  })}

                  <div className="x-reply-box">
                    <input
                      placeholder="Post your reply"
                      maxLength={280}
                      value={comments[post.id] || ''}
                      onChange={e =>
                        setComments(prev => ({
                          ...prev,
                          [post.id]: e.target.value
                        }))
                      }
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addComment(post.id);
                        }
                      }}
                    />

                    <button
                      type="button"
                      className="x-reply-submit"
                      onClick={() => addComment(post.id)}
                      disabled={!comments[post.id]?.trim()}
                    >
                      <Send size={13} />
                      <span>Reply</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}