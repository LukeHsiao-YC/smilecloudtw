// 網站的三大分類。文章 frontmatter 的 category 要填這裡的 name。
export const topics = [
  {
    slug: 'healthy-life',
    name: '健康生活',
    blurb: '吃得好、動得夠、睡得飽，把好習慣放進每一天。',
    icon: 'sun',
    chip: 'bg-amber-50 text-amber-700',
    active: 'bg-amber-500 border-amber-500 text-white',
    tile: 'bg-amber-100 text-amber-600',
    link: 'text-amber-700',
  },
  {
    slug: 'healthy-weight',
    name: '健康體位',
    blurb: '看懂 BMI、腰圍和脂肪肝，不挨餓也能慢慢改變。',
    icon: 'scale',
    chip: 'bg-sky-50 text-sky-700',
    active: 'bg-sky-500 border-sky-500 text-white',
    tile: 'bg-sky-100 text-sky-600',
    link: 'text-sky-700',
  },
  {
    slug: 'healthy-growth',
    name: '健康長大',
    blurb: '腸胃、生長發育和居家安全，陪孩子平安長大。',
    icon: 'sprout',
    chip: 'bg-emerald-50 text-emerald-700',
    active: 'bg-emerald-600 border-emerald-600 text-white',
    tile: 'bg-emerald-100 text-emerald-600',
    link: 'text-emerald-700',
  },
];

export const topicOf = (name?: string) => topics.find((t) => t.name === name);

export const postTime = (p: any) => new Date(p.data.date || p.data.pubDate || 0).getTime();

// 每個分類底下的系列，依文章數由多到少
export function seriesOf(posts: any[]) {
  const names = [...new Set(posts.map((p) => p.data.series).filter(Boolean))] as string[];
  return names
    .map((name) => ({ name, posts: posts.filter((p) => p.data.series === name) }))
    .sort((a, b) => b.posts.length - a.posts.length);
}
