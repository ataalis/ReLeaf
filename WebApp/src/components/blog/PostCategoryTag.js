import React from 'react';
import { FiRss, FiBookOpen, FiClipboard } from 'react-icons/fi';
import { getBlogCategory } from '../../content/blog/posts';

const CATEGORY_ICONS = {
  haber: FiRss,
  rehber: FiBookOpen,
  'etkinlik-raporu': FiClipboard,
};

export const getCategoryIcon = (value) => CATEGORY_ICONS[getBlogCategory(value).value] || FiRss;

const PostCategoryTag = ({ category, className = '' }) => {
  const c = getBlogCategory(category);
  return <span className={`badge ${c.tagClass} ${className}`}>{c.label}</span>;
};

export default PostCategoryTag;
