import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';

export const GET: APIRoute = async (context) => {
  const posts = await getCollection('blog_de');
  return rss({
    title: 'GenerateCustomQR Blog auf Deutsch',
    description: 'Expertenleitfäden zu QR-Code-Design, geschäftlichen Anwendungsfällen, Drucktipps und Branchentrends.',
    site: context.site!.toString(),
    xmlns: { atom: 'http://www.w3.org/2005/Atom' },
    items: posts
      .sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf())
      .map((post) => ({
        title: post.data.title,
        description: post.data.description,
        pubDate: post.data.pubDate,
        link: `/de/blog/${post.id}/`,
        categories: [post.data.category],
        author: post.data.author.includes('@') ? post.data.author : `editorial@generatecustomqr.com (${post.data.author})`,
      })),
    customData: `<language>de-de</language><atom:link rel="hub" href="https://pubsubhubbub.appspot.com/" /><atom:link rel="self" type="application/rss+xml" href="https://generatecustomqr.com/de/rss.xml" />`,
  });
};
