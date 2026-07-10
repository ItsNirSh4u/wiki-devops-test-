import { Router } from 'express';
import type { Request, Response } from 'express';
import { WikiPage } from '../models/WikiPage.js';
import { PageVersion } from '../models/PageVersion.js';
import { requireAuth } from '../middleware/auth.js';
import { marked } from 'marked';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  try {
    const filter = req.session.isAuthenticated ? {} : { published: true };
    const pages = await WikiPage.find(filter).sort({ updatedAt: -1 }).lean();
    res.json(pages);
  } catch {
    res.status(500).json({ error: 'Failed to fetch pages' });
  }
});

router.get('/:slug', async (req: Request, res: Response) => {
  try {
    const page = await WikiPage.findOne({ slug: req.params.slug }).lean();
    if (!page) return res.status(404).json({ error: 'Page not found' });
    if (!page.published && !req.session.isAuthenticated) {
      return res.status(404).json({ error: 'Page not found' });
    }
    const html = await marked.parse(page.content);
    const allPages = await WikiPage.find({}).sort({ title: 1 }).lean();
    const idx = allPages.findIndex(p => p.slug === page.slug);
    const prev = idx > 0 ? allPages[idx - 1] : null;
    const next = idx < allPages.length - 1 ? allPages[idx + 1] : null;
    res.json({ ...page, html, prev: prev ? { slug: prev.slug, title: prev.title } : null, next: next ? { slug: next.slug, title: next.title } : null });
  } catch {
    res.status(500).json({ error: 'Failed to fetch page' });
  }
});

async function saveVersion(pageId: string, title: string, content: string, userId: string) {
  const lastVersion = await PageVersion.findOne({ pageId }).sort({ version: -1 });
  const version = (lastVersion?.version ?? 0) + 1;
  await PageVersion.create({ pageId, version, title, content, updatedBy: userId });
}

router.post('/', requireAuth, async (req: Request, res: Response) => {
  try {
    const { title, content } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Title is required' });
    }
    const slug = title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const page = new WikiPage({ title: title.trim(), slug, content: content || '' });
    await page.save();
    await saveVersion(page._id.toString(), page.title, page.content, req.session.user!.id);
    res.status(201).json(page.toObject());
  } catch (err: any) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'A page with this title already exists' });
    }
    res.status(500).json({ error: 'Failed to create page' });
  }
});

router.put('/:slug', requireAuth, async (req: Request, res: Response) => {
  try {
    const { title, content } = req.body;
    const page = await WikiPage.findOne({ slug: req.params.slug });
    if (!page) return res.status(404).json({ error: 'Page not found' });

    if (title !== undefined && title.trim()) {
      page.title = title.trim();
    }
    if (content !== undefined) {
      page.content = content;
    }
    await page.save();
    await saveVersion(page._id.toString(), page.title, page.content, req.session.user!.id);
    res.json(page.toObject());
  } catch (err: any) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'A page with this title already exists' });
    }
    res.status(500).json({ error: 'Failed to update page' });
  }
});

router.delete('/:slug', requireAuth, async (req: Request, res: Response) => {
  try {
    const page = await WikiPage.findOneAndDelete({ slug: req.params.slug });
    if (!page) return res.status(404).json({ error: 'Page not found' });
    await PageVersion.deleteMany({ pageId: page._id });
    res.json({ message: 'Page deleted' });
  } catch {
    res.status(500).json({ error: 'Failed to delete page' });
  }
});

router.post('/:slug/publish', requireAuth, async (req: Request, res: Response) => {
  try {
    const page = await WikiPage.findOne({ slug: req.params.slug });
    if (!page) return res.status(404).json({ error: 'Page not found' });
    page.published = !page.published;
    await page.save();
    res.json(page.toObject());
  } catch {
    res.status(500).json({ error: 'Failed to toggle publish status' });
  }
});

router.get('/:slug/history', async (req: Request, res: Response) => {
  try {
    const page = await WikiPage.findOne({ slug: req.params.slug });
    if (!page) return res.status(404).json({ error: 'Page not found' });
    if (!page.published && !req.session.isAuthenticated) {
      return res.status(404).json({ error: 'Page not found' });
    }
    const versions = await PageVersion.find({ pageId: page._id })
      .sort({ version: -1 })
      .populate('updatedBy', 'username')
      .lean();
    res.json(versions.map(v => ({
      version: v.version,
      title: v.title,
      updatedBy: (v.updatedBy as any)?.username || 'unknown',
      createdAt: v.createdAt,
    })));
  } catch {
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

router.get('/:slug/history/:version', async (req: Request, res: Response) => {
  try {
    const page = await WikiPage.findOne({ slug: req.params.slug });
    if (!page) return res.status(404).json({ error: 'Page not found' });
    const version = await PageVersion.findOne({ pageId: page._id, version: Number(req.params.version) }).lean();
    if (!version) return res.status(404).json({ error: 'Version not found' });
    const html = await marked.parse(version.content);
    res.json({ ...version, html, _id: page._id, slug: page.slug, published: page.published });
  } catch {
    res.status(500).json({ error: 'Failed to fetch version' });
  }
});

router.post('/:slug/restore/:version', requireAuth, async (req: Request, res: Response) => {
  try {
    const page = await WikiPage.findOne({ slug: req.params.slug });
    if (!page) return res.status(404).json({ error: 'Page not found' });
    const version = await PageVersion.findOne({ pageId: page._id, version: Number(req.params.version) }).lean();
    if (!version) return res.status(404).json({ error: 'Version not found' });

    page.title = version.title;
    page.content = version.content;
    await page.save();
    await saveVersion(page._id.toString(), page.title, page.content, req.session.user!.id);
    res.json(page.toObject());
  } catch {
    res.status(500).json({ error: 'Failed to restore version' });
  }
});

export default router;
