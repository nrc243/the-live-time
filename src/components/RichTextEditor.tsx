'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Indent,
  Outdent,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Quote,
  Code,
  Table,
  Image as ImageIcon,
  Upload,
  Minus,
  Link2,
  Unlink,
  Undo2,
  Redo2,
  RemoveFormatting,
  Code2,
  Eye,
  Palette,
  Highlighter,
} from 'lucide-react';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  onUploadFile?: (file: File) => Promise<string | null>;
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
  if (/<(p|h1|h2|h3|h4|ul|ol|li|blockquote|table|pre|strong|em|b|i|u|s|br|div)\b/i.test(trimmed)) {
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
      if (block.startsWith('# ')) {
        return `<h1>${escapeHtml(block.replace(/^#\s+/, ''))}</h1>`;
      }
      return `<p>${escapeHtml(block).replace(/\n/g, '<br />')}</p>`;
    })
    .join('');
}

export function RichTextEditor({
  value,
  onChange,
  onUploadFile,
  placeholder = 'Write your article content here...',
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [sourceMode, setSourceMode] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [textColor, setTextColor] = useState('#0f172a');
  const [highlightColor, setHighlightColor] = useState('#fef08a');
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
    const nextVal =
      plainText.length === 0 && !/<(img|hr|table)\b/i.test(html) ? '' : html;
    lastEmittedRef.current = nextVal;
    onChange(nextVal);
  }

  function exec(command: string, commandValue?: string) {
    if (sourceMode || !editorRef.current) return;
    editorRef.current.focus();
    document.execCommand('styleWithCSS', false, 'true');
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

  async function handleFileUploadChange(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0];
    e.target.value = '';
    if (!picked || !onUploadFile || sourceMode || !editorRef.current) return;
    try {
      setUploadingImage(true);
      const uploadedUrl = await onUploadFile(picked);
      if (!uploadedUrl) return;
      const altText = window.prompt('Optional image alt / caption text:', picked.name.replace(/\.[^.]+$/, '')) || '';
      editorRef.current.focus();
      const imgHtml = `<p><img src="${uploadedUrl.replace(/"/g, '&quot;')}" alt="${escapeHtml(altText).replace(/"/g, '&quot;')}" /></p>`;
      document.execCommand('insertHTML', false, imgHtml);
      emitChange();
    } finally {
      setUploadingImage(false);
    }
  }

  function handleInsertImage() {
    if (sourceMode || !editorRef.current) return;
    editorRef.current.focus();
    const rawUrl = window.prompt('Enter HTTPS image URL:', 'https://');
    if (!rawUrl) return;
    const cleaned = rawUrl.trim();
    if (!/^https:\/\//i.test(cleaned)) return;
    const altText = window.prompt('Optional image caption / alt text:', '') || '';
    const imgHtml = `<p><img src="${cleaned.replace(/"/g, '&quot;')}" alt="${escapeHtml(altText).replace(/"/g, '&quot;')}" /></p>`;
    document.execCommand('insertHTML', false, imgHtml);
    emitChange();
  }

  function handleInsertTable() {
    if (sourceMode || !editorRef.current) return;
    editorRef.current.focus();
    const rowsRaw = window.prompt('Number of rows (including header, 2-12):', '3');
    if (!rowsRaw) return;
    const colsRaw = window.prompt('Number of columns (2-6):', '3');
    if (!colsRaw) return;
    const rows = Math.min(12, Math.max(2, Number(rowsRaw) || 3));
    const cols = Math.min(6, Math.max(2, Number(colsRaw) || 3));

    const headerCells = Array.from({ length: cols })
      .map((_, c) => `<th>Header ${c + 1}</th>`)
      .join('');
    const bodyRows = Array.from({ length: rows - 1 })
      .map(
        () =>
          `<tr>${Array.from({ length: cols })
            .map(() => '<td>Cell</td>')
            .join('')}</tr>`
      )
      .join('');

    const tableHtml = `<table><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table><p><br /></p>`;
    document.execCommand('insertHTML', false, tableHtml);
    emitChange();
  }

  function handleInlineCode() {
    if (sourceMode || !editorRef.current) return;
    editorRef.current.focus();
    const selection = window.getSelection();
    const selectedText = selection?.toString() || '';
    if (selectedText) {
      document.execCommand(
        'insertHTML',
        false,
        `<code>${escapeHtml(selectedText)}</code>`
      );
      emitChange();
    }
  }

  const btnClass =
    'inline-flex h-7 items-center justify-center gap-1 rounded-md px-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200/80 disabled:opacity-40 dark:text-slate-200 dark:hover:bg-white/10';
  const sepClass = 'mx-0.5 h-4 w-px bg-slate-300 dark:bg-white/15';

  return (
    <div className="mt-1 overflow-hidden rounded-xl border border-[#CBD5E1] bg-white dark:border-white/15 dark:bg-[#090D16]">
      <div className="flex flex-wrap items-center justify-between gap-1 border-b border-slate-200 bg-slate-50 px-2 py-1.5 dark:border-white/10 dark:bg-[#111827]">
        <div className="flex flex-wrap items-center gap-0.5">
          <button type="button" title="Undo" disabled={sourceMode} onClick={() => exec('undo')} className={btnClass}>
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button type="button" title="Redo" disabled={sourceMode} onClick={() => exec('redo')} className={btnClass}>
            <Redo2 className="h-3.5 w-3.5" />
          </button>

          <span className={sepClass} />

          <button type="button" title="Heading 1" disabled={sourceMode} onClick={() => exec('formatBlock', '<h1>')} className={btnClass}>
            <Heading1 className="h-3.5 w-3.5" />
          </button>
          <button type="button" title="Heading 2" disabled={sourceMode} onClick={() => exec('formatBlock', '<h2>')} className={btnClass}>
            <Heading2 className="h-3.5 w-3.5" />
          </button>
          <button type="button" title="Heading 3" disabled={sourceMode} onClick={() => exec('formatBlock', '<h3>')} className={btnClass}>
            <Heading3 className="h-3.5 w-3.5" />
          </button>
          <button type="button" title="Paragraph" disabled={sourceMode} onClick={() => exec('formatBlock', '<p>')} className={btnClass}>
            P
          </button>

          <span className={sepClass} />

          <button type="button" title="Bold" disabled={sourceMode} onClick={() => exec('bold')} className={btnClass}>
            <Bold className="h-3.5 w-3.5" />
          </button>
          <button type="button" title="Italic" disabled={sourceMode} onClick={() => exec('italic')} className={btnClass}>
            <Italic className="h-3.5 w-3.5" />
          </button>
          <button type="button" title="Underline" disabled={sourceMode} onClick={() => exec('underline')} className={btnClass}>
            <Underline className="h-3.5 w-3.5" />
          </button>
          <button type="button" title="Strikethrough" disabled={sourceMode} onClick={() => exec('strikeThrough')} className={btnClass}>
            <Strikethrough className="h-3.5 w-3.5" />
          </button>
          <button type="button" title="Inline Code" disabled={sourceMode} onClick={handleInlineCode} className={btnClass}>
            <Code className="h-3.5 w-3.5" />
          </button>

          <span className={sepClass} />

          <label
            title="Text Color"
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md px-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200/80 dark:text-slate-200 dark:hover:bg-white/10"
          >
            <Palette className="h-3.5 w-3.5" />
            <input
              type="color"
              disabled={sourceMode}
              value={textColor}
              onChange={(e) => {
                setTextColor(e.target.value);
                exec('foreColor', e.target.value);
              }}
              className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
            />
          </label>
          <label
            title="Highlight Color"
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md px-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200/80 dark:text-slate-200 dark:hover:bg-white/10"
          >
            <Highlighter className="h-3.5 w-3.5" />
            <input
              type="color"
              disabled={sourceMode}
              value={highlightColor}
              onChange={(e) => {
                setHighlightColor(e.target.value);
                exec('hiliteColor', e.target.value);
              }}
              className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
            />
          </label>

          <span className={sepClass} />

          <button type="button" title="Align Left" disabled={sourceMode} onClick={() => exec('justifyLeft')} className={btnClass}>
            <AlignLeft className="h-3.5 w-3.5" />
          </button>
          <button type="button" title="Align Center" disabled={sourceMode} onClick={() => exec('justifyCenter')} className={btnClass}>
            <AlignCenter className="h-3.5 w-3.5" />
          </button>
          <button type="button" title="Align Right" disabled={sourceMode} onClick={() => exec('justifyRight')} className={btnClass}>
            <AlignRight className="h-3.5 w-3.5" />
          </button>

          <span className={sepClass} />

          <button type="button" title="Bulleted List" disabled={sourceMode} onClick={() => exec('insertUnorderedList')} className={btnClass}>
            <List className="h-3.5 w-3.5" />
          </button>
          <button type="button" title="Numbered List" disabled={sourceMode} onClick={() => exec('insertOrderedList')} className={btnClass}>
            <ListOrdered className="h-3.5 w-3.5" />
          </button>
          <button type="button" title="Indent" disabled={sourceMode} onClick={() => exec('indent')} className={btnClass}>
            <Indent className="h-3.5 w-3.5" />
          </button>
          <button type="button" title="Outdent" disabled={sourceMode} onClick={() => exec('outdent')} className={btnClass}>
            <Outdent className="h-3.5 w-3.5" />
          </button>
          <button type="button" title="Blockquote" disabled={sourceMode} onClick={() => exec('formatBlock', '<blockquote>')} className={btnClass}>
            <Quote className="h-3.5 w-3.5" />
          </button>

          <span className={sepClass} />

          <button type="button" title="Insert Table" disabled={sourceMode} onClick={handleInsertTable} className={btnClass}>
            <Table className="h-3.5 w-3.5" />
          </button>
                    {onUploadFile && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                onChange={handleFileUploadChange}
                className="hidden"
              />
              <button
                type="button"
                title="Upload Image to articles/"
                disabled={sourceMode || uploadingImage}
                onClick={() => fileInputRef.current?.click()}
                className={btnClass}
              >
                <Upload className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>{uploadingImage ? 'Uploading...' : 'Upload'}</span>
              </button>
            </>
          )}
          <button type="button" title="Insert Image URL" disabled={sourceMode} onClick={handleInsertImage} className={btnClass}>
            <ImageIcon className="h-3.5 w-3.5" />
          </button>
          <button type="button" title="Horizontal Divider" disabled={sourceMode} onClick={() => exec('insertHorizontalRule')} className={btnClass}>
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button type="button" title="Insert Link" disabled={sourceMode} onClick={handleInsertLink} className={btnClass}>
            <Link2 className="h-3.5 w-3.5" />
          </button>
          <button type="button" title="Remove Link" disabled={sourceMode} onClick={() => exec('unlink')} className={btnClass}>
            <Unlink className="h-3.5 w-3.5" />
          </button>
          <button type="button" title="Clear Formatting" disabled={sourceMode} onClick={() => exec('removeFormat')} className={btnClass}>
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
          rows={13}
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
          className="min-h-[260px] max-h-[540px] overflow-y-auto p-4 text-sm leading-relaxed text-slate-900 focus:outline-none dark:text-slate-100 [&:empty:before]:pointer-events-none [&:empty:before]:text-slate-400 [&:empty:before]:content-[attr(data-placeholder)] [&_a]:font-semibold [&_a]:text-indigo-600 [&_a]:underline dark:[&_a]:text-indigo-400 [&_blockquote]:my-3 [&_blockquote]:border-l-4 [&_blockquote]:border-indigo-500 [&_blockquote]:bg-indigo-50/50 [&_blockquote]:py-1.5 [&_blockquote]:pl-3.5 [&_blockquote]:italic dark:[&_blockquote]:bg-indigo-950/30 [&_code]:rounded [&_code]:bg-slate-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs dark:[&_code]:bg-white/10 [&_h1]:mt-4 [&_h1]:mb-2 [&_h1]:text-xl [&_h1]:font-extrabold [&_h2]:mt-4 [&_h2]:mb-1.5 [&_h2]:text-lg [&_h2]:font-extrabold [&_h3]:mt-3 [&_h3]:mb-1 [&_h3]:text-base [&_h3]:font-bold [&_hr]:my-4 [&_hr]:border-slate-200 dark:[&_hr]:border-white/15 [&_img]:my-3 [&_img]:max-h-72 [&_img]:rounded-xl [&_img]:object-cover [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-2 [&_table]:my-3 [&_table]:w-full [&_table]:border-collapse [&_table]:text-xs [&_td]:border [&_td]:border-slate-300 [&_td]:px-2.5 [&_td]:py-1.5 dark:[&_td]:border-white/15 [&_th]:border [&_th]:border-slate-300 [&_th]:bg-slate-100 [&_th]:px-2.5 [&_th]:py-1.5 [&_th]:text-left [&_th]:font-bold dark:[&_th]:border-white/15 dark:[&_th]:bg-white/10 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-6"
        />
      )}
    </div>
  );
}
