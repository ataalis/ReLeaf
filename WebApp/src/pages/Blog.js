import React from 'react';
import { useSearchParams } from 'react-router-dom';
import PostCard from '../components/blog/PostCard';
import { BLOG_CATEGORIES, getAllPosts } from '../content/blog/posts';

// /blog: tüm yazılar, ?kategori=... ile filtrelenir (paylaşılabilir bağlantı)
const Blog = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const active = searchParams.get('kategori') || '';
  const posts = getAllPosts().filter((post) => !active || post.category === active);

  const filters = [{ value: '', label: 'Tümü' }, ...BLOG_CATEGORIES];

  const select = (value) => {
    if (value) setSearchParams({ kategori: value });
    else setSearchParams({});
  };

  return (
    <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
      <header className="mb-6 max-w-2xl">
        <h1 className="text-title-lg text-ink">Haberler ve yazılar</h1>
        <p className="mt-2 text-body text-ink-muted">
          reLeaf'ten haberler, atık ve geri dönüşüm üzerine rehberler, gönüllü etkinliklerinden raporlar.
        </p>
      </header>

      <div className="mb-6 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Kategoriye göre filtrele">
        {filters.map((f) => (
          <button
            key={f.value || 'tumu'}
            type="button"
            onClick={() => select(f.value)}
            aria-pressed={active === f.value}
            className={`h-10 shrink-0 rounded-full border px-4 text-label transition-colors duration-150 ${
              active === f.value
                ? 'border-primary bg-primary text-white'
                : 'border-line-strong bg-surface text-ink hover:bg-forest-50 hover:text-primary'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {posts.length === 0 ? (
        <div className="card p-6 text-body text-ink">
          Bu kategoride henüz yazı yok.{' '}
          <button type="button" onClick={() => select('')} className="link">
            Tüm yazıları göster
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {posts.map((post) => (
            <PostCard key={post.slug} post={post} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Blog;
