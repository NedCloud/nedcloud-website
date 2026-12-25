import DOMPurify from 'isomorphic-dompurify'
import { marked } from 'marked'

export function sanitizeHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      'p', 'br', 'hr', 'strong', 'em', 'u', 'del', 'a',
      'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4',
      'code', 'pre', 'blockquote',
      'table', 'thead', 'tbody', 'tr', 'th', 'td',
    ],
    ALLOWED_ATTR: ['href', 'target', 'rel'],
  })
}

export function renderMarkdown(markdown: string): string {
  const rawHtml = marked.parse(markdown, { async: false, gfm: true, breaks: true })
  return sanitizeHtml(rawHtml)
}

export function sanitizePlainText(text: string): string {
  return DOMPurify.sanitize(text, { ALLOWED_TAGS: [] })
}