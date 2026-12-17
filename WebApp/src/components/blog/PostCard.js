import React from 'react';
import { Link } from 'react-router-dom';
import { FiCalendar, FiClock } from 'react-icons/fi';
import PostCategoryTag from './PostCategoryTag';
import PostCover from './PostCover';
import { useTranslation } from 'react-i18next';
import { formatPostDate, getReadingMinutes } from '../../content/blog/posts';

// Yazı kartı: event-card ile aynı iskelet (kapak, etiket, başlık, meta)
const PostCard = ({ post }) => {
  const { t } = useTranslation();
  return (
  <Link
    to={`/blog/${post.slug}`}
    className="card card-interactive group flex flex-col overflow-hidden focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-forest-500"
  >
    <PostCover post={post} className="h-[140px]" />
    <div className="flex flex-1 flex-col gap-2 p-[14px]">
      <div>
        <PostCategoryTag category={post.category} />
      </div>
      <h3 className="text-title-sm text-ink line-clamp-2 group-hover:text-primary">{post.title}</h3>
      <p className="text-body-sm text-ink-muted line-clamp-2">{post.excerpt}</p>
      <div className="mt-auto flex items-center gap-3 pt-1 text-caption text-ink-muted">
        <span className="flex items-center gap-1.5">
          <FiCalendar size={14} aria-hidden="true" />
          <time dateTime={post.publishedAt}>{formatPostDate(post.publishedAt)}</time>
        </span>
        <span className="flex items-center gap-1.5">
          <FiClock size={14} aria-hidden="true" />
          {t('blog.readingTime', { count: getReadingMinutes(post) })}
        </span>
      </div>
    </div>
  </Link>
  );
};

export default PostCard;
