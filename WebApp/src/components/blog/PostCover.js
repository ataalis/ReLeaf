import React from 'react';
import { getCategoryIcon } from './PostCategoryTag';

// Yazının kapak görseli; görsel yoksa kategori ikonu gösterilir
const PostCover = ({ post, className = '', iconSize = 32 }) => {
  const Icon = getCategoryIcon(post.category);
  return (
    <div className={`bg-forest-50 overflow-hidden ${className}`}>
      {post.coverImage ? (
        <img src={post.coverImage} alt="" className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-forest-700">
          <Icon size={iconSize} aria-hidden="true" />
        </div>
      )}
    </div>
  );
};

export default PostCover;
