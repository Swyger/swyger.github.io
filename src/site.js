export const site = {
  title: 'Swyger',
  description: "Swyger's thoughts",
  themeColor: '#0b0810',
};

const pageLinks = [
  { label: 'Home', href: '/' },
  { label: 'Thoughts', href: '/blog' },
  { label: 'About', href: '/about' },
  { label: 'Links', href: '/links' },
  { label: 'Cool Links', href: '/cool-links' },
  { label: 'Quotes', href: '/quotes' },
  { label: 'Contact', href: '/contact' },
];

export const menubar = pageLinks;

export const tags = {
  'quick-posts': { label: 'Quick Posts' },
  'tech-posts': { label: 'Tech' },
};

export function resolveTag(id) {
  const key = typeof id === 'string' ? id.trim() : '';
  const registeredTag = Object.prototype.hasOwnProperty.call(tags, key) ? tags[key] : null;
  return registeredTag ?? {
    label: key.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ') || 'Untagged',
  };
}

export function tagHref(id) {
  return `/blog?tag=${encodeURIComponent(String(id ?? ''))}`;
}

