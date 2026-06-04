import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import Link from 'next/link';
import React from 'react';
import type { Components } from 'react-markdown';

interface MarkdownRendererProps {
  content: string;
  glossaryTerms?: string[];
}

// Helper to generate slug IDs for headings
const slugify = (text: string) => 
  text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

export function MarkdownRenderer({ content, glossaryTerms = [] }: MarkdownRendererProps) {
  // Pre-process glossary terms
  let processedContent = content;
  if (glossaryTerms.length > 0) {
    glossaryTerms.forEach(term => {
      // Regex to match term (case insensitive, whole word), wrap in temporary token
      // This is basic and might need refinement to avoid replacing inside existing links/code
      const regex = new RegExp(`\\b(${term})\\b`, 'i');
      processedContent = processedContent.replace(regex, `[**$1**](/glossary/${term.toLowerCase().replace(/\s+/g, '-')})`);
    });
  }

  return (
    <div className="prose prose-invert max-w-none">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => {
            const id = slugify(String(children));
            return <h1 id={id} className="text-3xl font-heading font-bold mt-8 mb-4">{children}</h1>;
          },
          h2: ({ children }) => {
            const id = slugify(String(children));
            return <h2 id={id} className="text-2xl font-heading font-bold mt-8 mb-4 border-b border-[var(--color-vintage-grape-700)]/40 pb-2">{children}</h2>;
          },
          h3: ({ children }) => {
            const id = slugify(String(children));
            return <h3 id={id} className="text-xl font-heading font-bold mt-6 mb-3">{children}</h3>;
          },
          a: ({ href, children }) => (
            <Link href={href || '#'} className="text-[var(--color-muted-teal-400)] hover:text-[var(--color-muted-teal-300)] underline decoration-[var(--color-muted-teal-700)] hover:decoration-[var(--color-muted-teal-400)] transition-ui">
              {children}
            </Link>
          ),
        code: (({ children, ...props }) => {
            const isBlock = String(children).includes('\n')
            if (!isBlock) {
                return (
                <code className="font-mono text-[13px] bg-[var(--color-vintage-grape-900)] text-[var(--color-dusty-lavender-100)] px-1.5 py-0.5 rounded-[4px] border border-[var(--color-vintage-grape-700)]/50" {...props}>
                    {children}
                </code>
                )
            }
            return (
                <div className="relative group my-4">
                <pre className="font-mono text-[14px] bg-[var(--color-dusty-lavender-900)] p-4 rounded-[8px] border border-[var(--color-vintage-grape-700)]/40 overflow-x-auto">
                    <code>{children}</code>
                </pre>
                </div>
            )
        }) as Components['code'],
          table: ({ children }) => (
            <div className="overflow-x-auto my-6">
              <table className="w-full text-left border-collapse">{children}</table>
            </div>
          ),
          th: ({ children }) => <th className="border border-[var(--color-vintage-grape-700)] bg-[var(--color-dusty-lavender-900)] px-4 py-2 font-medium">{children}</th>,
          td: ({ children }) => <td className="border border-[var(--color-vintage-grape-700)] px-4 py-2 text-[var(--color-dusty-lavender-200)]">{children}</td>,
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-[var(--color-vintage-grape-600)] pl-4 italic text-[var(--color-slate-grey-300)] my-6">
              {children}
            </blockquote>
          )
        }}
      >
        {processedContent}
      </ReactMarkdown>
    </div>
  );
}