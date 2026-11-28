import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { projects } from '../data/projects';

const GITHUB_USER = 'rezwana-tasnin';

function ProjectCard({ project, index }) {
  const [imageReady, setImageReady] = useState(false);
  const previewUrl = project.preview || null;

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

  return (
    <motion.a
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
            Selected repositories from GitHub.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
          {projects.map((project, idx) => (
            <ProjectCard key={project.id} project={project} index={idx} />
          ))}
        </div>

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
