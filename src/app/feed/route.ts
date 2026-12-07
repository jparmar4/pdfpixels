import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { getAllBlogPosts, getCoverDimensions } from '@/config/blog';
import { SITE_URL } from '@/lib/seo';

export async function GET() {
  const baseUrl = SITE_URL;
  const blogPosts = getAllBlogPosts();

  const blogItems = blogPosts
    .map((post) => {
      const dims = getCoverDimensions(post.coverImage);
      const mimeType = post.coverImage.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
      const coverPath = path.join(process.cwd(), 'public', post.coverImage.replace(/^\/+/, ''));
      const byteLength = fs.existsSync(coverPath) ? fs.statSync(coverPath).size : 0;
      const pubDateObj = new Date(post.date);
      const modDateObj = post.dateModified ? new Date(post.dateModified) : null;
      const sortTime = (modDateObj ?? pubDateObj).getTime();

      return {
        title: post.title,
        description: post.metaDescription || post.excerpt,
        link: `${baseUrl}/blog/${post.slug}`,
        pubDate: pubDateObj.toUTCString(),
        modifiedDate: modDateObj ? modDateObj.toUTCString() : null,
        sortTime: Number.isNaN(sortTime) ? 0 : sortTime,
        category: post.category,
        author: post.author,
        coverImage: post.coverImage,
        width: dims.width,
        height: dims.height,
        mimeType,
        byteLength,
      };
    })
    .sort((a, b) => b.sortTime - a.sortTime);

  // Channel dates reflect actual content freshness (newest post publish/update),
  // not request time — stale-looking feeds hurt feed-reader and crawler trust.
  const newestDate = blogItems[0]?.modifiedDate ?? blogItems[0]?.pubDate ?? new Date().toUTCString();

  const rssFeed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
     xmlns:atom="http://www.w3.org/2005/Atom"
     xmlns:content="http://purl.org/rss/1.0/modules/content/"
     xmlns:dc="http://purl.org/dc/elements/1.1/"
     xmlns:media="http://search.yahoo.com/mrss/"
     xmlns:sy="http://purl.org/rss/1.0/modules/syndication/">
  <channel>
    <title>PdfPixels - Blog and Product Guides</title>
    <link>${baseUrl}</link>
    <atom:link href="${baseUrl}/feed" rel="self" type="application/rss+xml"/>
    <atom:link href="https://pubsubhubbub.appspot.com/" rel="hub"/>
    <description>Latest blog posts, tutorials, and workflow guides from PdfPixels.</description>
    <language>en-us</language>
    <copyright>Copyright ${new Date().getFullYear()} PdfPixels. All rights reserved.</copyright>
    <lastBuildDate>${newestDate}</lastBuildDate>
    <pubDate>${newestDate}</pubDate>
    <generator>PdfPixels RSS Generator</generator>
    <webMaster>support@pdfpixels.com</webMaster>
    <managingEditor>Yuvi Parmar &lt;support@pdfpixels.com&gt;</managingEditor>
    <category>Image Processing</category>
    <category>PDF Tools</category>
    <category>Tutorials</category>
    <ttl>60</ttl>
    <sy:updatePeriod>daily</sy:updatePeriod>
    <sy:updateFrequency>1</sy:updateFrequency>
    <image>
      <url>${baseUrl}/icon-512.png</url>
      <title>PdfPixels</title>
      <link>${baseUrl}</link>
      <width>512</width>
      <height>512</height>
    </image>

    ${blogItems
      .map(
        (item) => `
    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${item.link}</link>
      <description>${escapeXml(item.description)}</description>
      <category>${escapeXml(item.category)}</category>
      <pubDate>${item.pubDate}</pubDate>
      <atom:updated>${new Date(item.modifiedDate ?? item.pubDate).toISOString()}</atom:updated>
      <guid isPermaLink="true">${item.link}</guid>
      <dc:creator>${escapeXml(item.author)}</dc:creator>
      <media:content url="${baseUrl}${item.coverImage}" medium="image" width="${item.width}" height="${item.height}" type="${item.mimeType}" />
      <media:thumbnail url="${baseUrl}${item.coverImage}" width="${item.width}" height="${item.height}" />${
        item.byteLength > 0
          ? `\n      <enclosure url="${baseUrl}${item.coverImage}" length="${item.byteLength}" type="${item.mimeType}" />`
          : ''
      }
      <content:encoded><![CDATA[
        <figure><img src="${baseUrl}${item.coverImage}" alt="${escapeXml(item.title)}" width="${item.width}" height="${item.height}" /></figure>
        <p>${escapeXml(item.description)}</p>
        <p><a href="${item.link}">Read the full guide on PdfPixels</a></p>
      ]]></content:encoded>
    </item>`
      )
      .join('')}
  </channel>
</rss>`;

  return new NextResponse(rssFeed, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}

function escapeXml(str: string): string {
  return str
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
