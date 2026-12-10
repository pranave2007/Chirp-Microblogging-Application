import { useEffect, useRef, useState } from 'react';
import { Hash } from 'lucide-react';
import { supabase } from '../supabaseClient';

const QUICK_TAGS = ['#Technology', '#CollegeLife', '#Programming', '#Innovation'];
const MAX_CHARS = 280;

export default function CreatePost({
  user,
  focusTrigger = 0,
  onPostCreated,
  onError
}) {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const textareaRef = useRef(null);

  useEffect(() => {
    if (focusTrigger > 0) {
      textareaRef.current?.focus();
    }
  }, [focusTrigger]);

  const username = user.user_metadata?.username || 'User';
  const remaining = MAX_CHARS - content.length;
  const progress = Math.min((content.length / MAX_CHARS) * 100, 100);
  const radius = 10;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  const ringColor =
    remaining <= 15 ? '#F4212E' : remaining <= 45 ? '#FFD400' : '#1D9BF0';

  function handleTextChange(e) {
    setContent(e.target.value);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.max(
        textareaRef.current.scrollHeight,
        64
      )}px`;
    }
  }

  function appendTag(tag) {
    if (content.includes(tag)) return;
    const prefix = content.length > 0 && !content.endsWith(' ') ? ' ' : '';
    const next = `${content}${prefix}${tag} `;
    if (next.length <= MAX_CHARS) {
      setContent(next);
      textareaRef.current?.focus();
    }
  }

  async function createPost(e) {
    if (e) e.preventDefault();
    if (!content.trim() || loading) return;

    setLoading(true);

    const { error } = await supabase.from('posts').insert({
      user_id: user.id,
      content: content.trim()
    });

    setLoading(false);

    if (error) {
      if (onError) onError(error.message);
      else alert(error.message);
      return;
    }

    setContent('');
    if (textareaRef.current) {
      textareaRef.current.style.height = '64px';
    }
    onPostCreated();
  }

  function handleKeyDown(e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      createPost();
    }
  }

  return (
    <form className="x-composer" onSubmit={createPost}>
      <div className="x-avatar">{username[0].toUpperCase()}</div>

      <div className="x-composer-body">
        <textarea
          ref={textareaRef}
          placeholder="What is happening?!"
          value={content}
          onChange={handleTextChange}
          onKeyDown={handleKeyDown}
          maxLength={MAX_CHARS}
        />

        <div className="x-composer-tags">
          <span className="tag-hint">
            <Hash size={13} />
          </span>
          {QUICK_TAGS.map(tag => (
            <button
              type="button"
              key={tag}
              className="x-tag-pill"
              onClick={() => appendTag(tag)}
            >
              {tag}
            </button>
          ))}
        </div>

        <div className="x-composer-footer">
          <div className="x-char-counter">
            {content.length > 0 && (
              <>
                <svg width="26" height="26" className="x-ring-svg">
                  <circle
                    cx="13"
                    cy="13"
                    r={radius}
                    stroke="var(--border-color)"
                    strokeWidth="2.5"
                    fill="none"
                  />
                  <circle
                    cx="13"
                    cy="13"
                    r={radius}
                    stroke={ringColor}
                    strokeWidth="2.5"
                    fill="none"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                  />
                </svg>
                {remaining <= 30 && (
                  <span className={remaining <= 15 ? 'danger-text' : 'warn-text'}>
                    {remaining}
                  </span>
                )}
              </>
            )}
          </div>

          <button
            type="submit"
            className="x-post-submit"
            disabled={!content.trim() || loading}
          >
            {loading ? 'Posting...' : 'Post'}
          </button>
        </div>
      </div>
    </form>
  );
}