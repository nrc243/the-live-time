'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Italic,
  Underline,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Link2,
  Unlink,
  RemoveFormatting,
  Code2,
  Eye,
} from 'lucide-react';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function normalizeInitialHtml(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (/<(p|h2|h3|ul|ol|li|blockquote|strong|em|b|i|br|div)\b/i.test(trimmed)) {
    return trimmed;
  }
  return trimmed
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      if (block.startsWith('### ')) {
        return `<h3>${escapeHtml(block.replace(/^###\s+/, ''))}</h3>`;
      }
      if (block.startsWith('## ')) {
        return `<h2>${escapeHtml(block.replace(/^##\s+/, ''))}</h2>`;
      }
      return `<p>${escapeHtml(block).replace(/\n/g, '<br />')}</p>`;
    })
    .join('');
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = 'Write your article content here...',
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const [sourceMode, setSourceMode] = useState(false);
  const lastEmittedRef = useRef<string>('');

  useEffect(() => {
    const normalized = normalizeInitialHtml(value);
    if (editorRef.current && !sourceMode && normalized !== lastEmittedRef.current) {
      if (editorRef.current.innerHTML !== normalized) {
        editorRef.current.innerHTML = normalized;
      }
      lastEmittedRef.current = normalized;
    }
  }, [value, sourceMode]);

  function emitChange() {
    if (!editorRef.current) return;
    const html = editorRef.current.innerHTML;
    const plainText = editorRef.current.textContent?.trim() || '';
    const nextVal = plainText.length === 0 && !/<img|<hr/i.test(html) ? '' : html;
    lastEmittedRef.current = nextVal;
    onChange(nextVal);
  }

  function exec(command: string, commandValue?: string) {
    if (sourceMode || !editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(command, false, commandValue);
    emitChange();
  }

  function handleInsertLink() {
    if (sourceMode || !editorRef.current) return;
    editorRef.current.focus();
    const rawUrl = window.prompt('Enter destination HTTPS URL:', 'https://');
    if (!rawUrl) return;
    const cleaned = rawUrl.trim();
    if (!/^https?:\/\//i.test(cleaned)) return;
    document.execCommand('createLink', false, cleaned);
    emitChange();
  }

  const btnClass =
    'inline-flex h-7 items-center justify-center gap-1 rounded-md px-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200/80 dark:text-slate-200 dark:hover:bg-white/10';

  return (
    <div className="mt-1 overflow-hidden rounded-xl border border-[#CBD5E1] bg-white dark:border-white/15 dark:bg-[#090D16]">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-1 border-b border-slate-200 bg-slate-50 px-2 py-1.5 dark:border-white/10 dark:bg-[#111827]">
        <div className="flex flex-wrap items-center gap-0.5">
          <button
            type="button"
            title="Heading 2"
            disabled={sourceMode}
            onClick={() => exec('formatBlock', '<h2>')}
            className={btnClass}
          >
            <Heading2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Heading 3"
            disabled={sourceMode}
            onClick={() => exec('formatBlock', '<h3>')}
            className={btnClass}
          >
            <Heading3 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Paragraph"
            disabled={sourceMode}
            onClick={() => exec('formatBlock', '<p>')}
            className={btnClass}
          >
            P
          </button>

          <span className="mx-1 h-4 w-px bg-slate-300 dark:bg-white/15" />

          <button
            type="button"
            title="Bold"
            disabled={sourceMode}
            onClick={() => exec('bold')}
            className={btnClass}
          >
            <Bold className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Italic"
            disabled={sourceMode}
            onClick={() => exec('italic')}
            className={btnClass}
          >
            <Italic className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Underline"
            disabled={sourceMode}
            onClick={() => exec('underline')}
            className={btnClass}
          >
            <Underline className="h-3.5 w-3.5" />
          </button>

          <span className="mx-1 h-4 w-px bg-slate-300 dark:bg-white/15" />

          <button
            type="button"
            title="Bulleted List"
            disabled={sourceMode}
            onClick={() => exec('insertUnorderedList')}
            className={btnClass}
          >
            <List className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Numbered List"
            disabled={sourceMode}
            onClick={() => exec('insertOrderedList')}
            className={btnClass}
          >
            <ListOrdered className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Blockquote"
            disabled={sourceMode}
            onClick={() => exec('formatBlock', '<blockquote>')}
            className={btnClass}
          >
            <Quote className="h-3.5 w-3.5" />
          </button>

          <span className="mx-1 h-4 w-px bg-slate-300 dark:bg-white/15" />

          <button
            type="button"
            title="Insert Link"
            disabled={sourceMode}
            onClick={handleInsertLink}
            className={btnClass}
          >
            <Link2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Remove Link"
            disabled={sourceMode}
            onClick={() => exec('unlink')}
            className={btnClass}
          >
            <Unlink className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Clear Formatting"
            disabled={sourceMode}
            onClick={() => exec('removeFormat')}
            className={btnClass}
          >
            <RemoveFormatting className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setSourceMode((prev) => !prev)}
          className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:bg-[#090D16] dark:text-slate-200"
        >
          {sourceMode ? (
            <>
              <Eye className="h-3 w-3 text-indigo-500" />
              <span>Visual</span>
            </>
          ) : (
            <>
              <Code2 className="h-3 w-3 text-indigo-500" />
              <span>HTML</span>
            </>
          )}
        </button>
      </div>

      {sourceMode ? (
        <textarea
          rows={11}
          value={value}
          onChange={(e) => {
            lastEmittedRef.current = e.target.value;
            onChange(e.target.value);
          }}
          placeholder={placeholder}
          className="w-full bg-transparent p-3 font-mono text-xs text-slate-900 focus:outline-none dark:text-slate-100"
        />
      ) : (
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={emitChange}
          data-placeholder={placeholder}
          className="min-h-[220px] max-h-[460px] overflow-y-auto p-3.5 text-sm leading-relaxed text-slate-900 focus:outline-none dark:text-slate-100 [&:empty:before]:pointer-events-none [&:empty:before]:text-slate-400 [&:empty:before]:content-[attr(data-placeholder)] [&_a]:font-semibold [&_a]:text-indigo-600 [&_a]:underline dark:[&_a]:text-indigo-400 [&_blockquote]:my-2 [&_blockquote]:border-l-4 [&_blockquote]:border-indigo-500 [&_blockquote]:pl-3 [&_blockquote]:italic [&_h2]:mt-4 [&_h2]:mb-1.5 [&_h2]:text-lg [&_h2]:font-extrabold [&_h3]:mt-3 [&_h3]:mb-1 [&_h3]:text-base [&_h3]:font-bold [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-2 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5"
        />
      )}
    </div>
  );
}
