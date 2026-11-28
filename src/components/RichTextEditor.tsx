"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyle } from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import { Table } from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableHeader from "@tiptap/extension-table-header";
import TableCell from "@tiptap/extension-table-cell";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTx } from "@/components/AppLocale";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  RemoveFormatting,
  SeparatorHorizontal,
  Undo2,
  Redo2,
  List,
  ListOrdered,
  Quote,
  AlignLeft,
  AlignCenter,
  AlignRight,
  LinkIcon,
  Unlink,
  Table as TableIcon,
  Palette,
  Highlighter,
} from "lucide-react";

type BlockType = "p" | "h2" | "h3";

const TABLE_GRID_SIZE = 10;

// Pickers float over the text instead of pushing it down. The table grid
// sits under its own button; the wider ones span the toolbar so they never
// run off the edge of a phone screen.
const TABLE_PICKER_WIDTH = 200;
const POPOVER = "absolute top-full z-30 mt-1 rounded-md border border-line bg-surface p-2 shadow-lg";
const POPOVER_WIDE = "absolute inset-x-2 top-full z-30 mt-1 rounded-md border border-line bg-surface p-2 shadow-lg";

const TEXT_COLORS = [
  { label: "Zwart", value: "#1a1a1a" },
  { label: "Rood", value: "#dc2626" },
  { label: "Blauw", value: "#2563eb" },
  { label: "Groen", value: "#16a34a" },
];

const HIGHLIGHT_COLORS = [
  { label: "Geel", value: "#fef08a" },
  { label: "Groen", value: "#bbf7d0" },
  { label: "Roze", value: "#fbcfe8" },
];

// "www.site.nl" or "site.nl/pagina" becomes "https://…"; an address that
// already has a scheme (https:, http:, mailto:) is left alone.
export function normalizeLinkUrl(input: string): string {
  const url = input.trim();
  if (!url) return "";
  return /^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `https://${url.replace(/^\/+/, "")}`;
}


// Engels voor klanten met Engels als taal; de admin blijft Nederlands.
const EN: Record<string, string> = {
  "Ongedaan maken": "Undo",
  "Opnieuw": "Redo",
  "Tekststijl": "Text style",
  "Vet": "Bold",
  "Cursief": "Italic",
  "Onderstrepen": "Underline",
  "Doorhalen": "Strikethrough",
  "Opmaak wissen": "Clear formatting",
  "Opsomming": "Bullet list",
  "Genummerde lijst": "Numbered list",
  "Citaat": "Quote",
  "Links uitlijnen": "Align left",
  "Centreren": "Centre",
  "Rechts uitlijnen": "Align right",
  "Tekstkleur": "Text colour",
  "Markeren": "Highlight",
  "Horizontale lijn": "Horizontal line",
  "Tabel invoegen": "Insert table",
  "Link invoegen": "Insert link",
  "Link verwijderen": "Remove link",
  "Paragraaf": "Paragraph",
  "Kop 2": "Heading 2",
  "Kop 3": "Heading 3",
  "Tekstkleur:": "Text colour:",
  "Markeren:": "Highlight:",
  "Toepassen": "Apply",
  "Annuleren": "Cancel",
  "www.voorbeeld.nl": "www.example.com",
};

export default function RichTextEditor({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}) {
  const tx = useTx(EN);
  const [linkPromptOpen, setLinkPromptOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const linkInputRef = useRef<HTMLInputElement>(null);
  const [colorPickerOpen, setColorPickerOpen] = useState(false);
  const [highlightPickerOpen, setHighlightPickerOpen] = useState(false);
  const [tablePickerOpen, setTablePickerOpen] = useState(false);
  const [tableSize, setTableSize] = useState({ rows: 1, cols: 1 });
  const [tablePickerLeft, setTablePickerLeft] = useState(8);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const anyPopoverOpen = linkPromptOpen || colorPickerOpen || highlightPickerOpen || tablePickerOpen;

  // The pickers float over the text instead of pushing it down, so close
  // them on a click anywhere outside the toolbar, or on Escape.
  useEffect(() => {
    if (!anyPopoverOpen) return;
    function closeAll() {
      setLinkPromptOpen(false);
      setLinkUrl("");
      setColorPickerOpen(false);
      setHighlightPickerOpen(false);
      setTablePickerOpen(false);
    }
    function onPointerDown(e: PointerEvent) {
      if (!toolbarRef.current?.contains(e.target as Node)) closeAll();
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") closeAll();
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [anyPopoverOpen]);

  const editor = useEditor({
    immediatelyRender: false,
    // Re-render on every change, including just moving the cursor, so the
    // toolbar (active buttons, the heading dropdown) always matches where
    // the cursor is.
    shouldRerenderOnTransaction: true,
    extensions: [
      // No H1: the article title is already the page's H1 on the site, and a
      // second one in the body hurts SEO. A pasted H1 becomes a paragraph.
      StarterKit.configure({ heading: { levels: [2, 3] } }),
      Link.configure({ openOnClick: false, autolink: false }),
      Placeholder.configure({ placeholder: placeholder ?? "" }),
      Underline,
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: value,
    editorProps: {
      attributes: {
        class: "prose-editor focus:outline-none min-h-[160px] px-3 py-2 text-sm text-ink",
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });

  // This component is always used inside another <form> (the order form),
  // so the editor's own content must stay in sync when its `value` prop
  // changes from OUTSIDE a keystroke here — e.g. a draft restored from
  // localStorage after a refresh. Tiptap only reads `content` once, at
  // creation, so without this the restored text would show in every plain
  // input but never in the rich text body itself.
  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value, { emitUpdate: false });
    }
  }, [value, editor]);

  // The input is always in the DOM (only hidden via CSS, via the "hidden"
  // class below, never unmounted) so it's a real, focusable element the
  // moment this fires. Focusing it right inside openLinkPrompt() below
  // doesn't work: at that point in the click handler the div still carries
  // last render's "hidden" class (React hasn't committed the state update
  // yet), and a display:none element can't receive focus at all — the
  // call silently no-ops. useLayoutEffect runs after React has already
  // applied the DOM update (div now visible) but before the browser
  // paints, which is early enough to still count as part of the tap's
  // "user activation" window on mobile — so the on-screen keyboard
  // actually pops open, instead of leaving the field there but untappable.
  useLayoutEffect(() => {
    if (linkPromptOpen) linkInputRef.current?.focus();
  }, [linkPromptOpen]);

  if (!editor) return null;

  const blockType: BlockType = editor.isActive("heading", { level: 2 })
    ? "h2"
    : editor.isActive("heading", { level: 3 })
      ? "h3"
      : "p";

  function setBlockType(type: BlockType) {
    const chain = editor!.chain().focus();
    if (type === "p") chain.setParagraph().run();
    else chain.setHeading({ level: type === "h2" ? 2 : 3 }).run();
  }

  function openLinkPrompt() {
    setColorPickerOpen(false);
    setHighlightPickerOpen(false);
    setTablePickerOpen(false);
    setLinkUrl(editor!.getAttributes("link").href ?? "");
    setLinkPromptOpen(true);
  }

  // Deliberately not a <form> — this editor is always rendered inside the
  // order form's own <form>, and a nested <form> is invalid HTML: the
  // browser silently restructures the DOM around it, which is what made
  // clicking "Toepassen" appear to wipe the whole page instead of just
  // applying the link.
  function applyLink() {
    const url = normalizeLinkUrl(linkUrl);
    if (url) {
      editor!.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
    }
    setLinkPromptOpen(false);
    setLinkUrl("");
  }

  const barBtn = (active: boolean) =>
    `p-1.5 rounded-md transition-colors ${active ? "bg-brand text-white" : "text-inkSoft hover:bg-brandSoft hover:text-ink"}`;

  return (
    <div className="border border-line rounded-md focus-within:ring-2 focus-within:ring-brand">
      <div ref={toolbarRef} className="relative flex items-center gap-1 rounded-t-md border-b border-line bg-brandSoft/40 px-2 py-1.5 flex-wrap">
        <button
          type="button"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
          className={`${barBtn(false)} disabled:opacity-40`}
          aria-label={tx("Ongedaan maken")} title={tx("Ongedaan maken")}
        >
          <Undo2 size={15} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
          className={`${barBtn(false)} disabled:opacity-40`}
          aria-label={tx("Opnieuw")} title={tx("Opnieuw")}
        >
          <Redo2 size={15} />
        </button>
        <div className="w-px h-4 bg-line mx-1" />
        <select
          value={blockType}
          onChange={(e) => setBlockType(e.target.value as BlockType)}
          aria-label={tx("Tekststijl")} title={tx("Tekststijl")}
          className="text-sm text-ink bg-surface border border-line rounded-md px-1.5 py-1 focus:outline-none focus:ring-2 focus:ring-brand"
        >
          <option value="p">{tx("Paragraaf")}</option>
          <option value="h2">{tx("Kop 2")}</option>
          <option value="h3">{tx("Kop 3")}</option>
        </select>
        <div className="w-px h-4 bg-line mx-1" />
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={barBtn(editor.isActive("bold"))}
          aria-label={tx("Vet")} title={tx("Vet")}
        >
          <Bold size={15} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={barBtn(editor.isActive("italic"))}
          aria-label={tx("Cursief")} title={tx("Cursief")}
        >
          <Italic size={15} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={barBtn(editor.isActive("underline"))}
          aria-label={tx("Onderstrepen")} title={tx("Onderstrepen")}
        >
          <UnderlineIcon size={15} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleStrike().run()}
          className={barBtn(editor.isActive("strike"))}
          aria-label={tx("Doorhalen")} title={tx("Doorhalen")}
        >
          <Strikethrough size={15} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
          className={barBtn(false)}
          aria-label={tx("Opmaak wissen")} title={tx("Opmaak wissen")}
        >
          <RemoveFormatting size={15} />
        </button>
        <div className="w-px h-4 bg-line mx-1" />
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={barBtn(editor.isActive("bulletList"))}
          aria-label={tx("Opsomming")} title={tx("Opsomming")}
        >
          <List size={15} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={barBtn(editor.isActive("orderedList"))}
          aria-label={tx("Genummerde lijst")} title={tx("Genummerde lijst")}
        >
          <ListOrdered size={15} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={barBtn(editor.isActive("blockquote"))}
          aria-label={tx("Citaat")} title={tx("Citaat")}
        >
          <Quote size={15} />
        </button>
        <div className="w-px h-4 bg-line mx-1" />
        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign("left").run()}
          className={barBtn(editor.isActive({ textAlign: "left" }))}
          aria-label={tx("Links uitlijnen")} title={tx("Links uitlijnen")}
        >
          <AlignLeft size={15} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign("center").run()}
          className={barBtn(editor.isActive({ textAlign: "center" }))}
          aria-label={tx("Centreren")} title={tx("Centreren")}
        >
          <AlignCenter size={15} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign("right").run()}
          className={barBtn(editor.isActive({ textAlign: "right" }))}
          aria-label={tx("Rechts uitlijnen")} title={tx("Rechts uitlijnen")}
        >
          <AlignRight size={15} />
        </button>
        <div className="w-px h-4 bg-line mx-1" />
        <div>
          <button
            type="button"
            onClick={() => {
              setHighlightPickerOpen(false);
              setTablePickerOpen(false);
              setColorPickerOpen((open) => !open);
            }}
            className={barBtn(colorPickerOpen)}
            aria-label={tx("Tekstkleur")} title={tx("Tekstkleur")}
          >
            <Palette size={15} />
          </button>
          {colorPickerOpen && (
            <div className={`${POPOVER_WIDE} flex flex-wrap items-center gap-2`}>
              <span className="text-xs text-inkSoft">{tx("Tekstkleur:")}</span>
              {TEXT_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  title={c.label}
                  onClick={() => {
                    editor.chain().focus().setColor(c.value).run();
                    setColorPickerOpen(false);
                  }}
                  className="w-5 h-5 rounded-full border border-line"
                  style={{ backgroundColor: c.value }}
                />
              ))}
              <button
                type="button"
                onClick={() => {
                  editor.chain().focus().unsetColor().run();
                  setColorPickerOpen(false);
                }}
                className="text-xs text-inkSoft hover:underline"
              >
                Standaard
              </button>
            </div>
          )}
        </div>
        <div>
          <button
            type="button"
            onClick={() => {
              setColorPickerOpen(false);
              setTablePickerOpen(false);
              setHighlightPickerOpen((open) => !open);
            }}
            className={barBtn(highlightPickerOpen)}
            aria-label={tx("Markeren")} title={tx("Markeren")}
          >
            <Highlighter size={15} />
          </button>
          {highlightPickerOpen && (
            <div className={`${POPOVER_WIDE} flex flex-wrap items-center gap-2`}>
              <span className="text-xs text-inkSoft">{tx("Markeren:")}</span>
              {HIGHLIGHT_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  title={c.label}
                  onClick={() => {
                    editor.chain().focus().toggleHighlight({ color: c.value }).run();
                    setHighlightPickerOpen(false);
                  }}
                  className="w-5 h-5 rounded-full border border-line"
                  style={{ backgroundColor: c.value }}
                />
              ))}
              <button
                type="button"
                onClick={() => {
                  editor.chain().focus().unsetHighlight().run();
                  setHighlightPickerOpen(false);
                }}
                className="text-xs text-inkSoft hover:underline"
              >
                Geen
              </button>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
          className={barBtn(false)}
          aria-label={tx("Horizontale lijn")} title={tx("Horizontale lijn")}
        >
          <SeparatorHorizontal size={15} />
        </button>
        <div>
          <button
            type="button"
            onClick={(e) => {
              setColorPickerOpen(false);
              setHighlightPickerOpen(false);
              // Under the button, but shifted left when it's near the
              // toolbar's right edge so the grid never runs off-screen.
              const toolbarWidth = toolbarRef.current?.clientWidth ?? 0;
              setTablePickerLeft(Math.max(8, Math.min(e.currentTarget.offsetLeft, toolbarWidth - TABLE_PICKER_WIDTH - 8)));
              setTableSize({ rows: 1, cols: 1 });
              setTablePickerOpen((open) => !open);
            }}
            className={barBtn(tablePickerOpen)}
            aria-label={tx("Tabel invoegen")} title={tx("Tabel invoegen")}
          >
            <TableIcon size={15} />
          </button>
          {tablePickerOpen && (
            <div className={POPOVER} style={{ left: tablePickerLeft }}>
              <div
                className="inline-grid gap-0.5"
                style={{ gridTemplateColumns: `repeat(${TABLE_GRID_SIZE}, 1rem)` }}
                onMouseLeave={() => setTableSize({ rows: 1, cols: 1 })}
              >
                {Array.from({ length: TABLE_GRID_SIZE * TABLE_GRID_SIZE }, (_, i) => {
                  const rows = Math.floor(i / TABLE_GRID_SIZE) + 1;
                  const cols = (i % TABLE_GRID_SIZE) + 1;
                  const selected = rows <= tableSize.rows && cols <= tableSize.cols;
                  return (
                    <button
                      key={i}
                      type="button"
                      aria-label={`${rows} × ${cols}`}
                      onMouseEnter={() => setTableSize({ rows, cols })}
                      onFocus={() => setTableSize({ rows, cols })}
                      onClick={() => {
                        editor.chain().focus().insertTable({ rows, cols, withHeaderRow: true }).run();
                        setTablePickerOpen(false);
                      }}
                      className={`h-4 w-4 rounded-sm border ${
                        selected ? "border-brand bg-brandSoft" : "border-line bg-surface"
                      }`}
                    />
                  );
                })}
              </div>
              <div className="text-xs text-inkSoft mt-1">
                {tableSize.rows} × {tableSize.cols}
              </div>
            </div>
          )}
        </div>
        <div className="w-px h-4 bg-line mx-1" />
        <div>
          <button type="button" onClick={openLinkPrompt} className={barBtn(editor.isActive("link"))} aria-label={tx("Link invoegen")} title={tx("Link invoegen")}>
            <LinkIcon size={15} />
          </button>
          <div
            className={`${POPOVER_WIDE} flex items-center gap-2 ${linkPromptOpen ? "" : "hidden"}`}
          >
            <input
              ref={linkInputRef}
              // Plain text, not type="url": this field sits inside the order
              // form, and a half-typed "www.site.nl" left in a url field
              // silently blocks that whole form from saving.
              type="text"
              inputMode="url"
              placeholder={tx("www.voorbeeld.nl")}
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  applyLink();
                }
                if (e.key === "Escape") {
                  e.preventDefault();
                  setLinkPromptOpen(false);
                  setLinkUrl("");
                }
              }}
              className="flex-1 border border-line rounded-md px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            />
            <button type="button" onClick={applyLink} className="text-sm text-brand font-medium px-2 py-1 hover:underline">
              {tx("Toepassen")}
            </button>
            <button
              type="button"
              onClick={() => {
                setLinkPromptOpen(false);
                setLinkUrl("");
              }}
              className="text-sm text-inkSoft px-2 py-1 hover:underline"
            >
              {tx("Annuleren")}
            </button>
          </div>
        </div>
        {editor.isActive("link") && (
          <button
            type="button"
            onClick={() => editor.chain().focus().unsetLink().run()}
            className={barBtn(false)}
            aria-label={tx("Link verwijderen")} title={tx("Link verwijderen")}
          >
            <Unlink size={15} />
          </button>
        )}
      </div>

      <EditorContent editor={editor} />
    </div>
  );
}
