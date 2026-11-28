import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

const GITHUB_USER = 'rezwana-tasnin';
const REPOS_URL = `https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=updated`;
const REPOS_CACHE_KEY = `gh-repos-cache:${GITHUB_USER}`;

function formatTitle(name) {
  return name
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function mapRepo(repo) {
  const tech = [];
  if (repo.language) tech.push(repo.language);
  if (repo.topics?.length) {
    tech.push(...repo.topics.slice(0, 3).map((t) => t.replace(/-/g, ' ')));
  }

  return {
    id: repo.id,
    title: formatTitle(repo.name),
    description: repo.description?.trim() || 'GitHub repository.',
    tech: [...new Set(tech)],
    href: repo.html_url,
    stars: repo.stargazers_count,
    owner: repo.owner?.login || GITHUB_USER,
    name: repo.name,
    branch: repo.default_branch || 'main',
    updatedAt: repo.updated_at || repo.pushed_at || '',
  };
}

function extractFirstMarkdownImage(markdown) {
  if (!markdown) return null;

  const mdMatch = markdown.match(
    /!\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/,
  );
  if (mdMatch?.[1]) return mdMatch[1].trim();

  const htmlMatch = markdown.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (htmlMatch?.[1]) return htmlMatch[1].trim();

  return null;
}

function resolveReadmeImage(src, owner, repo, branch) {
  if (!src) return null;

  const cleaned = src.trim().replace(/^<|>$/g, '');
  if (/^https?:\/\//i.test(cleaned)) return cleaned;
  if (cleaned.startsWith('//')) return `https:${cleaned}`;

  const path = cleaned.replace(/^\.\//, '').replace(/^\//, '');
  return `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${path}`;
}

/** README via CDN only — never hits api.github.com rate limits. */
async function fetchReadmeMarkdown(project, signal) {
  const bust = encodeURIComponent(project.updatedAt || '1');
  const files = ['README.md', 'readme.md', 'Readme.md'];
  const urls = [];

  for (const file of files) {
    urls.push(
      `https://cdn.jsdelivr.net/gh/${project.owner}/${project.name}@${project.branch}/${file}`,
    );
    urls.push(
      `https://raw.githubusercontent.com/${project.owner}/${project.name}/${project.branch}/${file}?v=${bust}`,
    );
  }

  for (const url of urls) {
    try {
      const res = await fetch(url, { signal });
      if (res.ok) return res.text();
    } catch (err) {
      if (err.name === 'AbortError') throw err;
    }
  }

  return null;
}

async function fetchReadmePreview(project, signal) {
  const markdown = await fetchReadmeMarkdown(project, signal);
  if (!markdown) return null;

  const src = extractFirstMarkdownImage(markdown);
  return resolveReadmeImage(src, project.owner, project.name, project.branch);
}

function readReposCache() {
  try {
    const raw = localStorage.getItem(REPOS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed?.repos)) return null;
    return parsed.repos;
  } catch {
    return null;
  }
}

function writeReposCache(repos) {
  try {
    localStorage.setItem(
      REPOS_CACHE_KEY,
      JSON.stringify({ savedAt: Date.now(), repos }),
    );
  } catch {
    // ignore quota errors
  }
}

function ProjectCard({ project, index }) {
  const [previewUrl, setPreviewUrl] = useState(null);
  const [imageReady, setImageReady] = useState(false);
  const cardRef = useRef(null);
  const loadingRef = useRef(false);
  const cacheRef = useRef(null);

  useEffect(() => {
    if (!previewUrl) {
      setImageReady(false);
      return undefined;
    }

    let cancelled = false;
    const img = new Image();

    function settle() {
      if (cancelled) return;
      setImageReady(img.naturalWidth > 0);
    }

    img.onload = settle;
    img.onerror = () => {
      if (!cancelled) setImageReady(false);
    };
    img.src = previewUrl;

    if (img.complete) settle();

    return () => {
      cancelled = true;
    };
  }, [previewUrl]);

  useEffect(() => {
    if (loadingRef.current || cacheRef.current !== null) return undefined;

    const controller = new AbortController();
    let cancelled = false;

    async function load() {
      loadingRef.current = true;
      try {
        const url = await fetchReadmePreview(project, controller.signal);
        if (cancelled) return;
        cacheRef.current = url;
        if (url) setPreviewUrl(url);
      } catch (err) {
        if (err.name === 'AbortError') return;
      } finally {
        loadingRef.current = false;
      }
    }

    // Load when card is near viewport — CDN only, not GitHub API
    const node = cardRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      load();
      return () => {
        cancelled = true;
        controller.abort();
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          load();
        }
      },
      { rootMargin: '200px' },
    );

    observer.observe(node);

    return () => {
      cancelled = true;
      controller.abort();
      observer.disconnect();
    };
  }, [project]);

  return (
    <motion.a
      ref={cardRef}
      href={project.href}
      target="_blank"
      rel="noreferrer"
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.05, 0.35) }}
      className={`group relative flex flex-col border border-ink/10 bg-blush/40 overflow-hidden hover:border-rose-deep/50 hover:shadow-[0_18px_40px_-28px_rgba(42,28,34,0.45)] transition-[border-color,box-shadow,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-deep min-h-[11rem]${imageReady ? ' is-preview-ready' : ''}`}
    >
      <div className="project-preview-expand">
        <div className="min-h-0 overflow-hidden">
          <div className="relative h-40 bg-blush-mid/60">
            {previewUrl && (
              <img
                src={previewUrl}
                alt=""
                decoding="async"
                className="project-preview-image absolute inset-0 size-full object-cover object-top"
              />
            )}
            <div className="project-preview-fade" aria-hidden="true" />
          </div>
        </div>
      </div>

      <div className="flex flex-col flex-1 p-5 md:p-6">
        <span className="font-display text-rose-deep text-sm tabular-nums mb-3">
          {String(index + 1).padStart(2, '0')}
        </span>
        <h3 className="font-display text-xl text-ink tracking-tight mb-2 group-hover:text-rose-deep transition-colors duration-300">
          {project.title}
        </h3>
        <p className="text-ink-soft font-light text-sm leading-relaxed mb-4 line-clamp-3 flex-1">
          {project.description}
        </p>
        <div className="flex items-end justify-between gap-3 mt-auto">
          {project.tech.length > 0 ? (
            <p className="text-[11px] tracking-wide text-ink-soft/80 line-clamp-1">
              {project.tech.join(' · ')}
            </p>
          ) : (
            <span />
          )}
          <span className="text-xs text-ink font-medium tracking-wide shrink-0 opacity-60 group-hover:opacity-100 transition-opacity duration-300">
            View →
          </span>
        </div>
      </div>
    </motion.a>
  );
}

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    const controller = new AbortController();

    async function loadRepos() {
      try {
        setStatus('loading');
        const res = await fetch(REPOS_URL, {
          signal: controller.signal,
          headers: { Accept: 'application/vnd.github+json' },
        });

        if (res.status === 403 || res.status === 429) {
          const cached = readReposCache();
          if (cached?.length) {
            setProjects(cached);
            setStatus('ready');
            return;
          }
          setStatus('rate_limited');
          return;
        }

        if (!res.ok) throw new Error(`GitHub ${res.status}`);

        const data = await res.json();
        const mapped = data
          .filter((repo) => !repo.fork && !repo.archived)
          .sort((a, b) => {
            if (b.stargazers_count !== a.stargazers_count) {
              return b.stargazers_count - a.stargazers_count;
            }
            return new Date(b.updated_at) - new Date(a.updated_at);
          })
          .map(mapRepo);

        writeReposCache(mapped);
        setProjects(mapped);
        setStatus(mapped.length ? 'ready' : 'empty');
      } catch (err) {
        if (err.name === 'AbortError') return;
        const cached = readReposCache();
        if (cached?.length) {
          setProjects(cached);
          setStatus('ready');
          return;
        }
        setStatus('error');
      }
    }

    loadRepos();
    return () => controller.abort();
  }, []);

  return (
    <section id="projects" className="bg-cream">
      <div className="max-w-6xl mx-auto section-pad py-20 md:py-28">
        <div className="mb-14 md:mb-20 max-w-xl">
          <p className="text-[12px] uppercase tracking-[0.2em] text-rose-deep mb-3">
            Selected work
          </p>
          <h2 className="font-display text-3xl md:text-5xl text-ink tracking-tight mb-4">
            Projects
          </h2>
          <p className="text-ink-soft font-light leading-relaxed">
            Live repositories from GitHub.
          </p>
        </div>

        {status === 'loading' && (
          <p className="text-ink-soft text-sm font-light border-t border-ink/10 py-10">
            Loading projects…
          </p>
        )}

        {status === 'rate_limited' && (
          <p className="text-ink-soft text-sm font-light border-t border-ink/10 py-10">
            GitHub API rate limit reached. Wait about an hour, then refresh — or{' '}
            <a
              href={`https://github.com/${GITHUB_USER}`}
              target="_blank"
              rel="noreferrer"
              className="text-ink border-b border-ink/30 hover:text-rose-deep hover:border-rose-deep transition-colors"
            >
              view projects on GitHub
            </a>
            .
          </p>
        )}

        {status === 'error' && (
          <p className="text-ink-soft text-sm font-light border-t border-ink/10 py-10">
            Could not load GitHub projects right now.{' '}
            <a
              href={`https://github.com/${GITHUB_USER}`}
              target="_blank"
              rel="noreferrer"
              className="text-ink border-b border-ink/30 hover:text-rose-deep hover:border-rose-deep transition-colors"
            >
              View on GitHub
            </a>
          </p>
        )}

        {status === 'empty' && (
          <p className="text-ink-soft text-sm font-light border-t border-ink/10 py-10">
            No public repositories yet.
          </p>
        )}

        {status === 'ready' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
            {projects.map((project, idx) => (
              <ProjectCard key={project.id} project={project} index={idx} />
            ))}
          </div>
        )}

        <div className="mt-14 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 pt-2">
          <p className="text-ink-soft text-sm font-light">
            More on GitHub.
          </p>
          <a
            href={`https://github.com/${GITHUB_USER}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex text-sm font-medium tracking-wide text-ink border-b border-ink pb-0.5 hover:text-rose-deep hover:border-rose-deep transition-colors duration-300 w-fit"
          >
            github.com/{GITHUB_USER}
          </a>
        </div>
      </div>
    </section>
  );
}
