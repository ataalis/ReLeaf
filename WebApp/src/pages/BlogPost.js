import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FiArrowLeft, FiCalendar, FiClock, FiUser, FiAlertCircle } from 'react-icons/fi';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import { getUpcomingEvents } from '../utils/events';
import PostCategoryTag from '../components/blog/PostCategoryTag';
import PostCover from '../components/blog/PostCover';
import PostCard from '../components/blog/PostCard';
import EventCard from '../components/ui/EventCard';
import { formatPostDate, getAllPosts, getPostBySlug, getReadingMinutes } from '../content/blog/posts';

const NO_TYPES = [];

const Block = ({ block }) => {
  switch (block.type) {
    case 'h2':
      return <h2 className="mt-8 mb-3 text-title-md text-ink">{block.text}</h2>;
    case 'ul':
    case 'ol': {
      const List = block.type;
      return (
        <List className={`my-4 space-y-2 pl-5 text-body text-ink ${block.type === 'ol' ? 'list-decimal' : 'list-disc'} marker:text-forest-700`}>
          {block.items.map((item, i) => (
            <li key={i} className="pl-1">
              {item}
            </li>
          ))}
        </List>
      );
    }
    default:
      return <p className="my-4 text-[17px] leading-relaxed text-ink">{block.text}</p>;
  }
};

// Yazının altında, yazının konusuna uyan yaklaşan etkinlikler
const RelatedEvents = ({ eventTypes }) => {
  const { t } = useTranslation();
  const [events, setEvents] = useState(null);
  const [isMatch, setIsMatch] = useState(false);

  useEffect(() => {
    let active = true;
    api.event
      .getUpcomingEvents()
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res.data) ? res.data : [];
        const upcoming = getUpcomingEvents(list);
        const matching = upcoming.filter((e) => eventTypes.includes(e.eventType));
        setIsMatch(matching.length > 0);
        setEvents((matching.length ? matching : upcoming).slice(0, 3));
      })
      .catch(() => active && setEvents([]));
    return () => {
      active = false;
    };
  }, [eventTypes]);

  if (!events || events.length === 0) return null;

  return (
    <section className="mt-12">
      <h2 className="text-title-md text-ink mb-4">{isMatch ? t('blog.relatedEvents') : t('home.upcoming.title')}</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {events.map((event) => (
          <EventCard
            key={event.eventId}
            event={event}
            participantCount={event.participantCount || event.participants?.length || 0}
          />
        ))}
      </div>
    </section>
  );
};

const BlogPost = () => {
  const { t } = useTranslation();
  const { slug } = useParams();
  // useTranslation sayesinde dil değişince sayfa yeniden çizilir ve yazı seçili dilde okunur
  const post = getPostBySlug(slug);

  useEffect(() => {
    if (post) document.title = `${post.title} | reLeaf`;
    return () => {
      document.title = 'reLeaf';
    };
  }, [post]);

  if (!post) {
    return (
      <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
        <div className="alert alert-warning" role="alert">
          <FiAlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          {t('blog.notFound')}
        </div>
        <Link to="/blog" className="btn btn-ghost mt-4 -ml-3">
          <FiArrowLeft size={18} aria-hidden="true" />
          {t('blog.allPosts')}
        </Link>
      </div>
    );
  }

  const others = getAllPosts()
    .filter((p) => p.slug !== post.slug)
    .slice(0, 3);

  return (
    <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
      <Link to="/blog" className="btn btn-ghost btn-sm -ml-3 mb-4">
        <FiArrowLeft size={16} aria-hidden="true" />
        {t('blog.allPosts')}
      </Link>

      <article className="max-w-[720px]">
        <header>
          <PostCategoryTag category={post.category} />
          <h1 className="mt-3 text-title-lg md:text-display text-ink">{post.title}</h1>
          <p className="mt-3 text-[17px] leading-relaxed text-ink-muted">{post.excerpt}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-ink-muted">
            <span className="flex items-center gap-1.5">
              <FiCalendar size={14} aria-hidden="true" />
              <time dateTime={post.publishedAt}>{formatPostDate(post.publishedAt)}</time>
            </span>
            <span className="flex items-center gap-1.5">
              <FiClock size={14} aria-hidden="true" />
              {t('blog.readingTime', { count: getReadingMinutes(post) })}
            </span>
            {post.author && (
              <span className="flex items-center gap-1.5">
                <FiUser size={14} aria-hidden="true" />
                {post.author}
              </span>
            )}
          </div>
        </header>

        <PostCover post={post} className="mt-6 h-[220px] sm:h-[320px] rounded-2xl border border-line" iconSize={48} />

        <div className="mt-4">
          {post.body.map((block, i) => (
            <Block key={i} block={block} />
          ))}
        </div>
      </article>

      <RelatedEvents eventTypes={post.eventTypes || NO_TYPES} />

      {others.length > 0 && (
        <section className="mt-12">
          <h2 className="text-title-md text-ink mb-4">{t('blog.otherPosts')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {others.map((p) => (
              <PostCard key={p.slug} post={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default BlogPost;
