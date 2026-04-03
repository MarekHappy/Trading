"use client";
import React, { useState, useCallback, useRef, useEffect, useLayoutEffect } from "react";
import { flushSync } from "react-dom";
import type { AppState, WfNode, WfCol, InlineLink } from "../../lib/typy";
import { PANEL_COLORS } from "../../lib/konstanty";
import { WorkflowyChangelog } from "./WorkflowyChangelog";

type NodeDrop =
  | { type: "before"; colId: string; beforeId: string | null }
  | { type: "child";  colId: string; parentId: string }
  | null;

interface WorkflowyProps {
  st: AppState;
  setSt: React.Dispatch<React.SetStateAction<AppState>>;
  schedSave: (next: AppState) => void;
  showChangelog?: boolean;
  onChangelogClose?: () => void;
  isActive?: boolean; // true = tato instance je viditelná; globální zkratky reagují jen zde
}

const MAX_COLS  = 6;
const COL_W     = 268; // px — šíře sloupce (stejná jako .wf-col-wrap)
const GRID_PAD  = 24;  // px — okraj vlevo/vpravo od krajního sloupce
const CELL_W    = COL_W + 14; // sloupec + mezera

// ===== Edge scroll (kopie vzoru z page.tsx, prefixovaná wf_) =====
const _wfEdgeScroll = {
  raf: null as number | null,
  x: 0,
  start(getVp: () => HTMLElement | null, onScroll?: () => void) {
    const ZONE = 120, SPEED = 18;
    const tick = () => {
      const vp = getVp();
      if (!vp) { this.raf = null; return; }
      const r = vp.getBoundingClientRect();
      let dx = 0;
      const dl = this.x - r.left, dr2 = r.right - this.x;
      if (dl < ZONE) dx = -Math.round(SPEED * (1 - dl / ZONE));
      if (dr2 < ZONE) dx  =  Math.round(SPEED * (1 - dr2 / ZONE));
      if (dx) { vp.scrollLeft += dx; onScroll?.(); }
      this.raf = requestAnimationFrame(tick);
    };
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(tick);
  },
  stop() { if (this.raf !== null) { cancelAnimationFrame(this.raf); this.raf = null; } },
};

// Flag: probíhá přesun bloku (Alt+Shift+↑/↓) — NodeRow onBlur ho čte, aby nevolal save
let _blockMoveInProgress = false;
let _zoomInProgress = false;

// Filtruje strom nodů — skryje done nody (zachovává rodiče, kteří mají nehotové potomky)
function filterCompleted(nodes: WfNode[], hide?: boolean): WfNode[] {
  if (!hide) return nodes;
  return nodes.reduce<WfNode[]>((acc, n) => {
    const filteredChildren = filterCompleted(n.children, hide);
    if (!n.done || filteredChildren.length > 0) {
      acc.push({ ...n, children: filteredChildren });
    }
    return acc;
  }, []);
}

// ===== Module-level pure tree helpers =====

function updateNode(nodes: WfNode[], id: string, changes: Partial<WfNode>): WfNode[] {
  return nodes.map(n =>
    n.id === id ? { ...n, ...changes } : { ...n, children: updateNode(n.children, id, changes) }
  );
}

function toggleCollapsed(nodes: WfNode[], id: string): WfNode[] {
  return nodes.map(n =>
    n.id === id ? { ...n, collapsed: !n.collapsed } : { ...n, children: toggleCollapsed(n.children, id) }
  );
}

function setDoneRecursive(nodes: WfNode[], done: boolean): WfNode[] {
  return nodes.map(n => ({ ...n, done, children: setDoneRecursive(n.children, done) }));
}
function toggleDone(nodes: WfNode[], id: string): WfNode[] {
  return nodes.map(n =>
    n.id === id
      ? { ...n, done: !n.done, children: setDoneRecursive(n.children, !n.done) }
      : { ...n, children: toggleDone(n.children, id) }
  );
}

function addChild(nodes: WfNode[], parentId: string, child: WfNode): WfNode[] {
  return nodes.map(n =>
    n.id === parentId
      ? { ...n, collapsed: false, children: [...n.children, child] }
      : { ...n, children: addChild(n.children, parentId, child) }
  );
}

function prependChild(nodes: WfNode[], parentId: string, child: WfNode): WfNode[] {
  return nodes.map(n =>
    n.id === parentId
      ? { ...n, children: [child, ...n.children] }
      : { ...n, children: prependChild(n.children, parentId, child) }
  );
}

function removeNode(nodes: WfNode[], id: string): WfNode[] {
  return nodes.filter(n => n.id !== id).map(n => ({ ...n, children: removeNode(n.children, id) }));
}

function updateColNodes(cols: WfCol[], colId: string, nodes: WfNode[]): WfCol[] {
  return cols.map(c => c.id === colId ? { ...c, nodes } : c);
}

// Vloží nový uzel bezprostředně za uzel s daným id (na stejné úrovni)
function insertAfterNode(nodes: WfNode[], afterId: string, newNode: WfNode): WfNode[] {
  const idx = nodes.findIndex(n => n.id === afterId);
  if (idx !== -1) {
    const r = [...nodes];
    r.splice(idx + 1, 0, newNode);
    return r;
  }
  return nodes.map(n => ({ ...n, children: insertAfterNode(n.children, afterId, newNode) }));
}

// Tab — přesune uzel pod předchozího sourozence (indent, WorkFlowy vzor)
function indentNode(nodes: WfNode[], id: string): WfNode[] {
  const idx = nodes.findIndex(n => n.id === id);
  if (idx > 0) {
    const prev = nodes[idx - 1];
    const node = nodes[idx];
    const result = nodes.filter((_, i) => i !== idx);
    result[idx - 1] = { ...prev, collapsed: false, children: [...prev.children, node] };
    return result;
  }
  return nodes.map(n => ({ ...n, children: indentNode(n.children, id) }));
}

// Shift+Tab — přesune uzel o úroveň výš (outdent, WorkFlowy vzor)
function outdentNode(nodes: WfNode[], id: string, parentId: string | null = null): { nodes: WfNode[]; moved: boolean; nodeToInsert?: WfNode; insertAfterId?: string } {
  const idx = nodes.findIndex(n => n.id === id);
  if (idx !== -1 && parentId !== null) {
    const nodeToInsert = nodes[idx];
    return { nodes: nodes.filter((_, i) => i !== idx), moved: true, nodeToInsert, insertAfterId: parentId };
  }
  for (let i = 0; i < nodes.length; i++) {
    const r = outdentNode(nodes[i].children, id, nodes[i].id);
    if (r.moved) {
      const updatedChildren = r.nodes;
      const newNodes = nodes.map((n, j) => j === i ? { ...n, children: updatedChildren } : n);
      if (r.nodeToInsert && r.insertAfterId) {
        return { nodes: insertAfterNode(newNodes, r.insertAfterId, r.nodeToInsert), moved: true };
      }
      // Vnitřní volání už přesun dokončilo samo — propaguj výsledek výš
      return { nodes: newNodes, moved: true };
    }
  }
  return { nodes, moved: false };
}

function genId(): string {
  return Math.random().toString(36).slice(2, 10);
}

// Vrátí rodiče uzlu (null = uzel je root), undefined = uzel nenalezen
function findParent(nodes: WfNode[], targetId: string, parent: WfNode | null = null): WfNode | null | undefined {
  for (const n of nodes) {
    if (n.id === targetId) return parent;
    const r = findParent(n.children, targetId, n);
    if (r !== undefined) return r;
  }
  return undefined;
}

// Vrátí index znaku v textu pod kurzorem (cross-browser).
// Vrací null, pokud klik není přímo na textovém uzlu — v tom případě se kurzor umístí na konec.
function caretOffsetFromPoint(x: number, y: number): number | null {
  if ("caretPositionFromPoint" in document) {
    const pos = (document as any).caretPositionFromPoint(x, y);
    if (!pos || pos.offsetNode?.nodeType !== Node.TEXT_NODE) return null;
    return pos.offset as number;
  }
  if ("caretRangeFromPoint" in document) {
    const r = (document as any).caretRangeFromPoint(x, y);
    if (!r || r.startContainer?.nodeType !== Node.TEXT_NODE) return null;
    return r.startOffset as number;
  }
  return null;
}

// DFS linearizace stromu (zachovává vizuální pořadí, přeskakuje collapsed)
function flatDFS(nodes: WfNode[]): WfNode[] {
  const out: WfNode[] = [];
  for (const n of nodes) { out.push(n); if (!n.collapsed) out.push(...flatDFS(n.children)); }
  return out;
}

// Najde uzel kdekoliv v stromě
function findNode(nodes: WfNode[], id: string): WfNode | null {
  for (const n of nodes) {
    if (n.id === id) return n;
    const f = findNode(n.children, id);
    if (f) return f;
  }
  return null;
}

// Vloží nový uzel těsně před uzel s daným id (rekurzivně)
function insertBefore(nodes: WfNode[], beforeId: string, newNode: WfNode): WfNode[] {
  const idx = nodes.findIndex(n => n.id === beforeId);
  if (idx !== -1) { const r = [...nodes]; r.splice(idx, 0, newNode); return r; }
  return nodes.map(n => ({ ...n, children: insertBefore(n.children, beforeId, newNode) }));
}

// Přesune uzel (i s podstromem) z jednoho místa/sloupce na jiné (sibling nebo child)
function dropNode(
  cols: WfCol[], fromColId: string, nodeId: string, drop: Exclude<NodeDrop, null>
): WfCol[] {
  const fromCol = cols.find(c => c.id === fromColId);
  if (!fromCol) return cols;
  const node = findNode(fromCol.nodes, nodeId);
  if (!node) return cols;
  // Odstraň ze zdroje
  const afterRemove = cols.map(c =>
    c.id === fromColId ? { ...c, nodes: removeNode(c.nodes, nodeId) } : c
  );
  if (drop.type === "before") {
    // Vlož jako sourozence
    return afterRemove.map(c => {
      if (c.id !== drop.colId) return c;
      if (drop.beforeId === null) return { ...c, nodes: [...c.nodes, node] };
      return { ...c, nodes: insertBefore(c.nodes, drop.beforeId, node) };
    });
  } else {
    // Vlož jako poslední dítě cílového uzlu
    return afterRemove.map(c => {
      if (c.id !== drop.colId) return c;
      return { ...c, nodes: addChild(c.nodes, drop.parentId, node) };
    });
  }
}

// ===== Multi-select helpers =====

// Odstraní sadu uzlů (dle id) včetně jejich podstromů
function removeNodeSet(nodes: WfNode[], ids: Set<string>): WfNode[] {
  return nodes.filter(n => !ids.has(n.id)).map(n => ({ ...n, children: removeNodeSet(n.children, ids) }));
}

// Vrátí cestu (pole uzlů) od kořene k uzlu s daným ID
function findPath(nodes: WfNode[], targetId: string, path: WfNode[] = []): WfNode[] | null {
  for (const n of nodes) {
    const cur = [...path, n];
    if (n.id === targetId) return cur;
    const found = findPath(n.children, targetId, cur);
    if (found) return found;
  }
  return null;
}

// Deep clone uzlu s novými ID
function cloneNodeDeep(node: WfNode): WfNode {
  return { ...node, id: genId(), children: node.children.map(cloneNodeDeep) };
}

// Vrátí top-level vybrané uzly — pokud je vybrán rodič, potomci se nevracejí zvlášť
function topLevelSelected(nodes: WfNode[], ids: Set<string>): WfNode[] {
  const out: WfNode[] = [];
  for (const n of nodes) {
    if (ids.has(n.id)) out.push(n);
    else out.push(...topLevelSelected(n.children, ids));
  }
  return out;
}
function topLevelSelectedFromCols(cols: WfCol[], ids: Set<string>): WfNode[] {
  const out: WfNode[] = [];
  for (const col of cols) out.push(...topLevelSelected(col.nodes, ids));
  return out;
}

// Převede vybrané uzly na prostý text (s odsazením pro poduzly)
function nodesToPlainText(nodes: WfNode[], depth = 0): string {
  return nodes.map(n => {
    const indent = "  ".repeat(depth);
    const line = indent + n.title;
    const children = n.children.length > 0 ? "\n" + nodesToPlainText(n.children, depth + 1) : "";
    return line + children;
  }).join("\n");
}

// Posune blok uzlů (dle ids) o jednu pozici nahoru mezi sourozenci
function moveBlockUp(nodes: WfNode[], ids: Set<string>): WfNode[] {
  const selectedIdxs: number[] = [];
  nodes.forEach((n, i) => { if (ids.has(n.id)) selectedIdxs.push(i); });
  if (selectedIdxs.length > 0) {
    if (selectedIdxs[0] === 0) return nodes; // blok je na vrcholu
    const r = [...nodes];
    const block = selectedIdxs.map(i => r[i]);
    for (let i = selectedIdxs.length - 1; i >= 0; i--) r.splice(selectedIdxs[i], 1);
    r.splice(selectedIdxs[0] - 1, 0, ...block);
    return r;
  }
  return nodes.map(n => ({ ...n, children: moveBlockUp(n.children, ids) }));
}

// Posune blok uzlů (dle ids) o jednu pozici dolů mezi sourozenci
function moveBlockDown(nodes: WfNode[], ids: Set<string>): WfNode[] {
  const selectedIdxs: number[] = [];
  nodes.forEach((n, i) => { if (ids.has(n.id)) selectedIdxs.push(i); });
  if (selectedIdxs.length > 0) {
    if (selectedIdxs[selectedIdxs.length - 1] === nodes.length - 1) return nodes; // blok je na konci
    const r = [...nodes];
    const block = selectedIdxs.map(i => r[i]);
    for (let i = selectedIdxs.length - 1; i >= 0; i--) r.splice(selectedIdxs[i], 1);
    r.splice(selectedIdxs[0] + 1, 0, ...block);
    return r;
  }
  return nodes.map(n => ({ ...n, children: moveBlockDown(n.children, ids) }));
}

// Vloží pole uzlů těsně před beforeId (rekurzivně)
function insertAllBefore(nodes: WfNode[], beforeId: string, inserts: WfNode[]): WfNode[] {
  const idx = nodes.findIndex(n => n.id === beforeId);
  if (idx !== -1) { const r = [...nodes]; r.splice(idx, 0, ...inserts); return r; }
  return nodes.map(n => ({ ...n, children: insertAllBefore(n.children, beforeId, inserts) }));
}

// Vloží pole uzlů těsně za afterId (rekurzivně)
function insertAllAfter(nodes: WfNode[], afterId: string, inserts: WfNode[]): WfNode[] {
  const idx = nodes.findIndex(n => n.id === afterId);
  if (idx !== -1) { const r = [...nodes]; r.splice(idx + 1, 0, ...inserts); return r; }
  return nodes.map(n => ({ ...n, children: insertAllAfter(n.children, afterId, inserts) }));
}

// Přidá pole uzlů jako poslední děti daného rodičovského uzlu
function addChildrenBatch(nodes: WfNode[], parentId: string, children: WfNode[]): WfNode[] {
  return nodes.map(n =>
    n.id === parentId
      ? { ...n, collapsed: false, children: [...n.children, ...children] }
      : { ...n, children: addChildrenBatch(n.children, parentId, children) }
  );
}

// Přesune více uzlů najednou na cílovou pozici
function dropMulti(
  cols: WfCol[],
  allIds: Set<string>,        // IDs všech přesouvaných uzlů (pro odstraňování)
  nodesToMove: WfNode[],     // top-level uzly v pořadí
  drop: Exclude<NodeDrop, null>
): WfCol[] {
  let result = cols.map(c => ({ ...c, nodes: removeNodeSet(c.nodes, allIds) }));
  if (drop.type === "before") {
    result = result.map(c => {
      if (c.id !== drop.colId) return c;
      if (drop.beforeId === null) return { ...c, nodes: [...c.nodes, ...nodesToMove] };
      return { ...c, nodes: insertAllBefore(c.nodes, drop.beforeId, nodesToMove) };
    });
  } else {
    result = result.map(c => {
      if (c.id !== drop.colId) return c;
      return { ...c, nodes: addChildrenBatch(c.nodes, drop.parentId, nodesToMove) };
    });
  }
  return result;
}

// Sbírá všechna ID uzlu a jeho potomků
function collectAllIds(node: WfNode, out: Set<string> = new Set()): Set<string> {
  out.add(node.id);
  for (const c of node.children) collectAllIds(c, out);
  return out;
}

// ===== INLINE LINK RENDERER =====
const LINK_SPAN_STYLE: React.CSSProperties = { color:"#38bdf8", cursor:"pointer", textDecoration:"underline", textDecorationColor:"rgba(56,189,248,.4)" };

function renderTitle(title: string, nodeUrl?: string, links?: InlineLink[]): React.ReactNode {
  // Aktivní linky: buď node.links, nebo starý node.url jako celý titulek
  const active: InlineLink[] = links && links.length > 0
    ? [...links].sort((a, b) => a.start - b.start)
    : nodeUrl ? [{ start: 0, end: title.length, url: nodeUrl }] : [];
  if (active.length === 0) return title;
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const link of active) {
    const s = Math.max(link.start, last), e = Math.min(link.end, title.length);
    if (s >= e) continue;
    if (s > last) parts.push(title.slice(last, s));
    parts.push(<span key={s} style={LINK_SPAN_STYLE} title={link.url}
      onClick={ev => { ev.stopPropagation(); if (link.url) window.open(link.url, "_blank", "noopener"); }}>
      {title.slice(s, e)}
    </span>);
    last = e;
  }
  if (last < title.length) parts.push(title.slice(last));
  return <>{parts}</>;
}

// ===== NODE ROW (rekurzivní) =====

interface NodeRowProps {
  node: WfNode; depth: number;
  editId: string | null; editTitle: string; editUrl: string; editLinks: InlineLink[];
  setEditTitle: (v: string) => void; setEditUrl: (v: string) => void; setEditLinks: (l: InlineLink[]) => void;
  startEdit: (node: WfNode, colId: string, e: React.MouseEvent) => void;
  editCursorHintRef: React.MutableRefObject<number | null>;
  colId: string;
  onSave: (id: string) => void;
  onSaveAndNext: (id: string, cursor: number) => void;
  onSaveAndPrev: (id: string) => void;
  onCancel: () => void;
  onDelete: (id: string) => void;
  onDeleteAndPrev: (id: string, colId: string) => void;
  onDeleteAndNext: (id: string, colId: string) => void;
  onMergeWithNext: (id: string, colId: string) => void;
  onMergeWithPrev: (id: string, colId: string) => void;
  onNavigatePrev: (id: string, colId: string, toEnd?: boolean) => void;
  onNavigateNext: (id: string, colId: string) => void;
  onAddChild: (parentId: string, colId: string) => void;
  onToggle: (id: string, colId: string) => void;
  onToggleDone: (id: string, colId: string) => void;
  onIndent: (id: string, colId: string) => void;
  onOutdent: (id: string, colId: string) => void;
  // drag & drop uzlů
  wfDragId: string | null;
  wfDrop: NodeDrop;
  onBulletMouseDown: (nodeId: string, colId: string, e: React.MouseEvent) => void;
  // multi-select
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  clearSelection: () => void;
  dragSelectAnchorRef: React.MutableRefObject<{ nodeId: string; colId: string } | null>;
  onSetSelection: (ids: Set<string>) => void;
  onShiftNavigate: (id: string, colId: string, dir: 'up' | 'down') => void;
  onArrowClearAndResume: (dir: 'up' | 'down') => void;
  onPaste: () => void;
  onPasteAfter: (nodeId: string, colId: string) => void;
  hasClipboard: boolean;
  clipboardIsStructural: boolean;
  ancestorSelected?: boolean;
  parentId?: string;
  isLastSibling?: boolean;
  onLiveUpdate: (id: string, newTitle: string) => void;
  filter?: boolean;
}

function NodeRow({ node, depth, editId, editTitle, editUrl, editLinks, setEditTitle, setEditUrl, setEditLinks, startEdit, editCursorHintRef, colId, onSave, onSaveAndNext, onSaveAndPrev, onCancel, onDelete, onDeleteAndPrev, onDeleteAndNext, onMergeWithNext, onMergeWithPrev, onNavigatePrev, onNavigateNext, onAddChild, onToggle, onToggleDone, onIndent, onOutdent, wfDragId, wfDrop, onBulletMouseDown, selectedIds, onToggleSelect, clearSelection, dragSelectAnchorRef, onSetSelection, onShiftNavigate, onArrowClearAndResume, onPaste, onPasteAfter, hasClipboard, clipboardIsStructural, ancestorSelected = false, parentId, isLastSibling, onLiveUpdate, filter }: NodeRowProps) {
  const isEditing   = editId === node.id;
  const skipCursorResetRef = useRef(false);
  const hasChildren = node.children.length > 0;
  const isMultiDragActive = wfDragId !== null && selectedIds.has(wfDragId);
  const isDragging  = wfDragId === node.id || (isMultiDragActive && selectedIds.has(node.id));
  const isDropBefore = wfDrop?.type === "before" && wfDrop.colId === colId && wfDrop.beforeId === node.id;
  const isDropChild  = wfDrop?.type === "child"  && wfDrop.colId === colId && wfDrop.parentId === node.id;
  const isSelected   = selectedIds.has(node.id);
  const isVisuallySelected = isSelected || ancestorSelected;
  const titleInputRef    = useRef<HTMLTextAreaElement>(null);
  const urlInputRef      = useRef<HTMLInputElement>(null);
  const skipBlurRef      = useRef(false);
  const desiredCursorRef = useRef<number | null>(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const linkSelectionRef = useRef<{ start: number; end: number } | null>(null);

  useEffect(() => {
    if (showUrlInput && urlInputRef.current) {
      urlInputRef.current.focus();
      urlInputRef.current.select();
    }
  }, [showUrlInput]);

  useEffect(() => {
    if (!isEditing) setShowUrlInput(false);
  }, [isEditing]);

  useEffect(() => {
    if (isEditing && titleInputRef.current) {
      const ta = titleInputRef.current;
      ta.scrollIntoView({ block: "nearest", behavior: "instant" } as ScrollIntoViewOptions);
      // Pokud uživatel kliknul přímo na textarea (drag-selection), neresetuj výběr
      if (skipCursorResetRef.current) { skipCursorResetRef.current = false; return; }
      ta.focus();
      // Číst hint uvnitř rAF, ne před ním — handleSaveAndNext nastavuje hint synchronně
      // před state updates, ale useEffect běží až po renderu; čtení uvnitř rAF zaručí
      // správnou hodnotu bez ohledu na pořadí React commit fází.
      requestAnimationFrame(() => {
        if (!titleInputRef.current) return;
        const t = titleInputRef.current;
        const hint = editCursorHintRef.current;
        const desired = desiredCursorRef.current;
        editCursorHintRef.current = null;
        desiredCursorRef.current = null;
        if (hint !== null) {
          t.setSelectionRange(hint, hint);
        } else if (desired !== null) {
          const pos = Math.min(desired, t.value.length);
          t.setSelectionRange(pos, pos);
        } else {
          t.setSelectionRange(t.value.length, t.value.length);
        }
      });
    }
  }, [isEditing, editCursorHintRef]);

  // Auto-výška: textarea je vždy position:absolute a výšku určuje span.
  // useLayoutEffect pro auto-resize je proto odstraněn.

  const sharedProps = { editId, editTitle, editUrl, editLinks, setEditTitle, setEditUrl, setEditLinks, startEdit, editCursorHintRef, colId,
    onSave, onSaveAndNext, onCancel, onDelete, onDeleteAndPrev, onDeleteAndNext, onMergeWithNext, onMergeWithPrev, onAddChild, onToggle, onToggleDone, onIndent, onOutdent,
    onNavigatePrev, onNavigateNext,
    wfDragId, wfDrop, onBulletMouseDown, selectedIds, onToggleSelect, clearSelection, dragSelectAnchorRef, onSetSelection, onShiftNavigate, onArrowClearAndResume, onPaste, onPasteAfter, hasClipboard, clipboardIsStructural, onLiveUpdate, filter };

  return (
    <div style={{ marginBottom: 1, position: "relative" }}>
      {/* Drop linka PŘED tímto uzlem — absolutní, nezabírá místo v layoutu */}
      {isDropBefore && (
        <div style={{ position:"absolute", top:-1, left:27, right:0, height:2, background:"#38bdf8", borderRadius:2, pointerEvents:"none", zIndex:10 }} />
      )}

      {/* data-nodewrap = wrapper pro drag ghost (řádek + rozbaleé děti) */}
      <div data-nodewrap={node.id} style={{ opacity: isDragging ? 0.3 : 1 }}>
      <div data-nodeid={node.id} data-colid={colId} data-depth={depth} data-parentid={parentId ?? ''}
        style={{ display:"flex", alignItems:"flex-start", minHeight:26, gap:2,
          cursor: isEditing ? "default" : "text",
          borderLeft: isDropChild ? "2px solid #38bdf8" : isSelected ? "2px solid rgba(56,189,248,.6)" : ancestorSelected ? "2px solid transparent" : "2px solid transparent",
          background: isDropChild ? "rgba(56,189,248,.08)" : isVisuallySelected ? "rgba(56,189,248,.1)" : undefined,
          borderRadius: isDropChild ? 3 : isSelected && !ancestorSelected ? 3 : undefined }}
        onMouseDown={e => {
          if (isEditing) return;
          if (e.button !== 0) return;
          if (e.ctrlKey || e.metaKey) return; // řeší onClick níže
          e.preventDefault();
          clearSelection();
          editCursorHintRef.current = null;
          flushSync(() => startEdit(node, colId, e));
        }}
        onMouseMove={e => {
          if ((e.buttons & 1) === 0) return;
          if (dragSelectAnchorRef.current === null) return;
          if (wfDragId !== null) return;
          const { nodeId: anchorId, colId: anchorColId } = dragSelectAnchorRef.current;
          if (anchorColId !== colId) return;
          const allEls = Array.from(
            document.querySelectorAll<HTMLElement>(`[data-nodeid][data-colid="${colId}"]`)
          ).sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) ? -1 : 1);
          const anchorIdx = allEls.findIndex(el => el.dataset.nodeid === anchorId);
          if (anchorIdx === -1) return;
          // Anchor midpoint určuje směr
          const anchorRect = allEls[anchorIdx].getBoundingClientRect();
          const anchorMid  = anchorRect.top + anchorRect.height / 2;
          let effectiveIdx = anchorIdx;
          if (e.clientY > anchorMid) {
            // Pohyb dolů: přidávej nody jejichž střed je pod kurzorem
            for (let i = anchorIdx + 1; i < allEls.length; i++) {
              const mid = allEls[i].getBoundingClientRect();
              if (e.clientY >= mid.top + mid.height / 2) effectiveIdx = i; else break;
            }
          } else if (e.clientY < anchorMid) {
            // Pohyb nahoru
            for (let i = anchorIdx - 1; i >= 0; i--) {
              const mid = allEls[i].getBoundingClientRect();
              if (e.clientY <= mid.top + mid.height / 2) effectiveIdx = i; else break;
            }
          }
          const lo = Math.min(anchorIdx, effectiveIdx);
          const hi = Math.max(anchorIdx, effectiveIdx);
          const newSel = new Set<string>(
            allEls.slice(lo, hi + 1).map(el => el.dataset.nodeid ?? '').filter(Boolean)
          );
          onSetSelection(newSel);
        }}
        onMouseLeave={e => {
          // Drag ven z řádku při držení levého tlačítka → nastavit jako anchor, vybrat nod
          if (!isEditing) return;
          if ((e.buttons & 1) === 0) return;
          skipBlurRef.current = true;
          if (editTitle.trim()) onSave(node.id); else onCancel();
          dragSelectAnchorRef.current = { nodeId: node.id, colId };
          onSetSelection(new Set([node.id]));
        }}
        onClick={e => {
          if (isEditing) return;
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault(); e.stopPropagation();
            onToggleSelect(node.id);
          }
        }}>

        {/* Toggle šipka — pouze pro uzly s dětmi */}
        <span onClick={e => { e.stopPropagation(); hasChildren && onToggle(node.id, colId); }}
          style={{ width:16, flexShrink:0, fontSize:".58rem", color:"var(--text-dim)",
            cursor: hasChildren ? "pointer" : "default", userSelect:"none",
            display:"flex", alignItems:"center", justifyContent:"center",
            marginTop:4, height:12 }}>
          {hasChildren ? (node.collapsed ? "▶" : "▼") : ""}
        </span>

        {/* Bullet — drag handle; marginTop=4 → opticky na středu prvního řádku textu (vždy, nezávisle na edit stavu) */}
        <span className="wf-bullet" style={{ marginTop:4, flexShrink:0 }}
          onMouseDown={e => { e.stopPropagation(); onBulletMouseDown(node.id, colId, e); }}>●</span>

        {/* Obsah — wrapper pro overlay pattern */}
        <div style={{ flex:1, position:"relative", minWidth:0 }}>
        {/* Span: vždy v layoutu — určuje výšku řádku, textarea je absolutní nad ním */}
        <span style={{ fontSize:".85rem", lineHeight:1.5, minHeight:"1.275em",
          color: node.done ? "var(--text-dim)" : "var(--text)",
          textDecoration: node.done ? "line-through" : "none",
          wordBreak:"break-word", display:"block", fontFamily:"inherit", fontWeight:"inherit",
          pointerEvents:"none", userSelect:"none",
          visibility: isEditing ? "hidden" : "visible" }}>
          {renderTitle(node.title, node.url, node.links)}
        </span>
        {/* Textarea: vždy přítomna — overlay (transparentní) nebo editační (viditelná) */}
        <textarea ref={titleInputRef} value={isEditing ? editTitle : node.title} onChange={e => {
            const newVal = e.target.value;
            if (newVal !== editTitle && editLinks.length > 0) {
              let diffStart = 0;
              const minLen = Math.min(editTitle.length, newVal.length);
              while (diffStart < minLen && editTitle[diffStart] === newVal[diffStart]) diffStart++;
              const delta = newVal.length - editTitle.length;
              setEditLinks(editLinks.map(lk => {
                if (lk.end <= diffStart) return lk;
                if (lk.start >= diffStart) return { ...lk, start: lk.start + delta, end: lk.end + delta };
                return { ...lk, end: Math.max(lk.end + delta, lk.start) };
              }).filter(lk => lk.end > lk.start && lk.start >= 0));
            }
            setEditTitle(newVal);
            onLiveUpdate(node.id, newVal);
          }}
            rows={1}
            onKeyDown={e => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault(); skipBlurRef.current = true;
                onToggleDone(node.id, colId);
                return;
              }
              if (e.key === "Enter" && e.shiftKey) {
                e.preventDefault();
                const ta = e.target as HTMLTextAreaElement;
                const s = ta.selectionStart ?? editTitle.length;
                const newVal = editTitle.slice(0, s) + "\n" + editTitle.slice(ta.selectionEnd ?? s);
                setEditTitle(newVal);
                requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = s + 1; });
                return;
              }
              if (e.key === "Enter") {
                e.preventDefault(); skipBlurRef.current = true;
                const ta = e.target as HTMLTextAreaElement;
                const atStart = ta.selectionStart === 0 && ta.selectionEnd === 0 && editTitle !== "";
                if (atStart) { onSaveAndPrev(node.id); } else { onSaveAndNext(node.id, ta.selectionStart); }
              }
              if (e.key === "k" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault(); skipBlurRef.current = true;
                const ta = e.target as HTMLTextAreaElement;
                const selStart = ta.selectionStart ?? 0;
                const selEnd   = ta.selectionEnd   ?? 0;
                if (selStart < selEnd) {
                  linkSelectionRef.current = { start: selStart, end: selEnd };
                  const existing = editLinks.find(l => l.start === selStart && l.end === selEnd);
                  setEditUrl(existing?.url ?? "");
                } else {
                  const cursor = selStart;
                  const existing = editLinks.find(l => l.start <= cursor && l.end >= cursor);
                  if (existing) { linkSelectionRef.current = { start: existing.start, end: existing.end }; setEditUrl(existing.url); }
                  else { linkSelectionRef.current = null; setEditUrl(""); }
                }
                setShowUrlInput(v => !v);
                return;
              }
              if (e.key === "v" && (e.ctrlKey || e.metaKey) && hasClipboard && !isEditing) {
                // Mimo editaci: interní paste (strukturovaný nebo plochý)
                e.preventDefault(); skipBlurRef.current = true;
                if (clipboardIsStructural) {
                  onPasteAfter(node.id, colId);
                } else {
                  onPaste();
                }
                return;
              }
              // V edit módu Ctrl+V vždy nechá browser vložit systémovou schránku
              if (e.key === "Backspace" && (e.ctrlKey || e.metaKey) && e.shiftKey) { e.preventDefault(); skipBlurRef.current = true; onDelete(node.id); return; }
              if (e.key === "Escape")    { if (showUrlInput) { setShowUrlInput(false); return; } onCancel(); }
              if (e.key === "Backspace" && editTitle === "") { e.preventDefault(); onDeleteAndPrev(node.id, colId); }
              if (e.key === "Backspace") {
                const ta = e.target as HTMLTextAreaElement;
                if (editTitle !== "" && ta.selectionStart === 0 && ta.selectionEnd === 0) {
                  e.preventDefault();
                  onMergeWithPrev(node.id, colId);
                }
              }
              if (e.key === "Delete") {
                const ta = e.target as HTMLTextAreaElement;
                if (editTitle === "") { e.preventDefault(); onDeleteAndNext(node.id, colId); }
                else if (ta.selectionStart === ta.value.length && ta.selectionEnd === ta.value.length) {
                  e.preventDefault();
                  const mergePos = ta.selectionStart;
                  onMergeWithNext(node.id, colId);
                  requestAnimationFrame(() => { if (titleInputRef.current) titleInputRef.current.setSelectionRange(mergePos, mergePos); });
                }
              }
              if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); skipBlurRef.current = true; onIndent(node.id, colId); }
              if (e.key === "Tab" &&  e.shiftKey) { e.preventDefault(); skipBlurRef.current = true; onOutdent(node.id, colId); }
              // Textarea má focus ale není v edit módu (selection mód) — zruš výběr a obnov editaci
              if (!isEditing && ["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key) && !e.shiftKey && !e.ctrlKey && !e.altKey) {
                e.preventDefault();
                if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                  onArrowClearAndResume(e.key === "ArrowUp" ? 'up' : 'down');
                } else {
                  clearSelection();
                }
                return;
              }
              if (isEditing && e.key === "ArrowUp" && e.shiftKey && !e.altKey) {
                const ta = e.target as HTMLTextAreaElement;
                const firstNl = ta.value.indexOf('\n');
                const isOnFirstLine = firstNl === -1 || ta.selectionStart <= firstNl;
                if (isOnFirstLine) { e.preventDefault(); skipBlurRef.current = true; onShiftNavigate(node.id, colId, 'up'); }
              }
              if (isEditing && e.key === "ArrowDown" && e.shiftKey && !e.altKey) {
                const ta = e.target as HTMLTextAreaElement;
                const isOnLastLine = ta.selectionStart > ta.value.lastIndexOf('\n');
                if (isOnLastLine) { e.preventDefault(); skipBlurRef.current = true; onShiftNavigate(node.id, colId, 'down'); }
              }
              if (isEditing && e.key === "ArrowUp" && !e.shiftKey && !e.ctrlKey && !e.altKey) {
                const ta = e.target as HTMLTextAreaElement;
                const firstNl = ta.value.indexOf('\n');
                const isOnFirstLine = firstNl === -1 || ta.selectionStart <= firstNl;
                if (isOnFirstLine) { e.preventDefault(); skipBlurRef.current = true; onNavigatePrev(node.id, colId); }
              }
              if (isEditing && e.key === "ArrowDown" && !e.shiftKey && !e.ctrlKey && !e.altKey) {
                const ta = e.target as HTMLTextAreaElement;
                const isOnLastLine = ta.selectionStart > ta.value.lastIndexOf('\n');
                if (isOnLastLine) { e.preventDefault(); skipBlurRef.current = true; onNavigateNext(node.id, colId); }
              }
              if (e.key === "ArrowLeft") {
                const ta = e.target as HTMLTextAreaElement;
                if (ta.selectionStart === 0 && ta.selectionEnd === 0) { e.preventDefault(); skipBlurRef.current = true; onNavigatePrev(node.id, colId, true); }
              }
              if (e.key === "ArrowRight") {
                const ta = e.target as HTMLTextAreaElement;
                if (ta.selectionStart === ta.value.length && ta.selectionEnd === ta.value.length) { e.preventDefault(); skipBlurRef.current = true; onNavigateNext(node.id, colId); }
              }
            }}
            onBlur={() => {
              if (!isEditing) return;
              if (skipBlurRef.current) { skipBlurRef.current = false; return; }
              if (_blockMoveInProgress || _zoomInProgress) return;
              if (editTitle.trim()) onSave(node.id); else onCancel();
            }}
            readOnly={!isEditing}
            tabIndex={isEditing ? undefined : -1}
            onMouseDown={e => {
              if (isEditing) return;
              if (e.button !== 0 || e.ctrlKey || e.metaKey) return;
              e.stopPropagation(); // outer div nesmí také volat startEdit
              clearSelection();
              editCursorHintRef.current = null;
              skipCursorResetRef.current = true; // useEffect nesmí resetovat selection
              flushSync(() => startEdit(node, colId, e));
              // Bez e.preventDefault() → browser trackuje selection od tohoto mousedown
              // Drag ven z řádku řeší onMouseLeave na outer divu
            }}
            style={{
              position:"absolute", top:0, left:0, right:0, bottom:0,
              resize:"none", background:"transparent", border:"none",
              padding:0, margin:0, overflow:"hidden",
              fontSize:".85rem", lineHeight:1.5, fontFamily:"inherit", fontWeight:"inherit",
              outline:"none", zIndex:1,
              color: node.done ? "var(--text-dim)" : "var(--text)",
              textDecoration: node.done ? "line-through" : "none",
              cursor: "text",
              opacity: isEditing ? 1 : 0,
            }} />
        </div>{/* /obsah-wrapper */}
      </div>

      {/* URL vstup — zobrazí se po Ctrl+K při editaci */}
      {isEditing && showUrlInput && (
        <div style={{ display:"flex", alignItems:"center", gap:6, padding:"4px 0 4px 30px" }}>
          <span style={{ fontSize:".7rem", color:"var(--text-dim)", flexShrink:0 }}>🔗</span>
          <input ref={urlInputRef} value={editUrl} onChange={e => setEditUrl(e.target.value)}
            placeholder="https://"
            onKeyDown={e => {
              if (e.key === "Enter") {
                e.preventDefault(); e.stopPropagation();
                const sel = linkSelectionRef.current;
                if (sel) {
                  const url = editUrl.trim();
                  if (url) {
                    const newLinks = editLinks.filter(l => !(l.start === sel.start && l.end === sel.end));
                    newLinks.push({ start: sel.start, end: sel.end, url });
                    setEditLinks(newLinks);
                  } else {
                    setEditLinks(editLinks.filter(l => !(l.start === sel.start && l.end === sel.end)));
                  }
                  setEditUrl("");
                  linkSelectionRef.current = null;
                }
                setShowUrlInput(false);
                skipBlurRef.current = true;
                requestAnimationFrame(() => { titleInputRef.current?.focus(); });
              }
              if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); linkSelectionRef.current = null; setShowUrlInput(false); requestAnimationFrame(() => { titleInputRef.current?.focus(); }); }
            }}
            onBlur={() => { linkSelectionRef.current = null; setShowUrlInput(false); }}
            style={{ flex:1, background:"rgba(255,255,255,.06)", border:"1px solid rgba(255,255,255,.15)",
              borderRadius:5, color:"var(--text)", padding:"2px 7px", fontSize:".78rem",
              outline:"none", fontFamily:"inherit" }} />
          {editUrl && (
            <button onClick={() => { const sel = linkSelectionRef.current; if (sel) setEditLinks(editLinks.filter(l => !(l.start === sel.start && l.end === sel.end))); linkSelectionRef.current = null; setEditUrl(""); setShowUrlInput(false); requestAnimationFrame(() => { titleInputRef.current?.focus(); }); }}
              style={{ background:"transparent", border:"none", color:"var(--text-dim)", cursor:"pointer",
                fontSize:".72rem", padding:"2px 5px", borderRadius:4, flexShrink:0 }}
              title="Odebrat odkaz">✕</button>
          )}
        </div>
      )}

      {hasChildren && !node.collapsed && (
        <div style={{ marginLeft:27, borderLeft:"1px solid rgba(255,255,255,.08)", paddingLeft:8, marginTop:0 }}>
          {filterCompleted(node.children, filter).map((child, idx, arr) => (
            <NodeRow key={child.id} node={child} depth={depth+1}
              {...sharedProps}
              onSave={onSave} onSaveAndNext={onSaveAndNext} onSaveAndPrev={onSaveAndPrev} onCancel={onCancel} onDelete={onDelete} onDeleteAndPrev={onDeleteAndPrev} onDeleteAndNext={onDeleteAndNext} onMergeWithNext={onMergeWithNext}
              onAddChild={onAddChild} onToggle={onToggle} onToggleDone={onToggleDone} onIndent={onIndent} onOutdent={onOutdent}
              ancestorSelected={isVisuallySelected}
              parentId={node.id} isLastSibling={idx === arr.length - 1} />
          ))}
        </div>
      )}
      {/* Drop linka ZA posledním sourozencem — pro depth-correction drop */}
      {isLastSibling && parentId && wfDrop?.type === "child" && wfDrop.colId === colId && wfDrop.parentId === parentId && (
        <div style={{ position:"absolute", bottom:-1, left:27, right:0, height:2, background:"#38bdf8", borderRadius:2, pointerEvents:"none", zIndex:10 }} />
      )}
      </div>{/* /data-nodewrap */}
    </div>
  );
}

// ===== HLAVNÍ KOMPONENTA =====

export function Workflowy({ st, setSt, schedSave, showChangelog = false, onChangelogClose, isActive = true }: WorkflowyProps) {
  const [editId, setEditId]         = useState<string | null>(null);
  const [editTitle, setEditTitle]   = useState("");
  const [editUrl, setEditUrl]       = useState("");
  const [editLinks, setEditLinks]   = useState<InlineLink[]>([]);
  const editCursorHintRef   = useRef<number | null>(null);
  const [editColId, setEditColId]   = useState<string | null>(null);
  const [colRenameId, setColRenameId]   = useState<string | null>(null);
  const [floatMmColorPicker, setFloatMmColorPicker] = useState<{ colId: string; x: number; y: number } | null>(null);
  const [colRenameVal, setColRenameVal] = useState("");
  const colRenameValRef = useRef("");
  const colRenameInputRef = useRef<HTMLInputElement>(null);
  const colRenameCaretRef = useRef<number | null>(null);
  const blockNextEditRef  = useRef(false);
  const isNewIdRef        = useRef<string | null>(null);
  const editTitleRef      = useRef(editTitle);
  const handleSaveRef     = useRef<(id: string) => void>(() => {});
  const handleCancelRef   = useRef<() => void>(() => {});
  editTitleRef.current    = editTitle;
  // ── Multi-select ──
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const selectedIdsRef = useRef<Set<string>>(new Set());
  // Clipboard je v AppState → přežije přepnutí WF instance (cross-category copy/paste)
  const wfClipboardRef = useRef<WfNode[]>(st.wfClipboard ?? []);
  useEffect(() => { wfClipboardRef.current = st.wfClipboard ?? []; }, [st.wfClipboard]);
  const setClipboard = useCallback((nodes: WfNode[]) => {
    setSt(s => { const n = { ...s, wfClipboard: nodes }; schedSave(n); return n; });
  }, [setSt, schedSave]);

  // ── Rubber band výběr ──
  const wfBandRef = useRef({ pending:false, active:false, startX:0, startY:0 });

  // ── Undo stack (Ctrl+Z) ──
  type UndoEntry = { wfNodes: WfCol[]; editId: string | null; editColId: string | null };
  const undoStackRef  = useRef<(UndoEntry | WfCol[])[]>([]);
  const isUndoingRef  = useRef(false);
  const prevMapsRef   = useRef<WfCol[]>(st.wfNodes ?? []);

  // Zachytí každou změnu wfCols a uloží ji do stacku (včetně pozice kurzoru)
  useEffect(() => {
    const current = st.wfNodes ?? [];
    if (isUndoingRef.current) { isUndoingRef.current = false; prevMapsRef.current = current; return; }
    if (current !== prevMapsRef.current) {
      undoStackRef.current.push({ wfNodes: prevMapsRef.current, editId: editIdRef.current, editColId: editColIdRef.current });
      if (undoStackRef.current.length > 40) undoStackRef.current.shift();
      prevMapsRef.current = current;
    }
  }, [st.wfNodes]);

  // Ctrl+Z, Ctrl+A, Ctrl+C, Ctrl+V, Delete, Escape
  const isActiveRef = useRef(isActive);
  useEffect(() => { isActiveRef.current = isActive; }, [isActive]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Globální zkratky zpracovává jen aktivní (viditelná) instance
      if (!isActiveRef.current) return;
      const ctrl = e.ctrlKey || e.metaKey;
      // Ctrl+Z — undo
      if (ctrl && e.key === "z" && !e.shiftKey) {
        const entry = undoStackRef.current.pop();
        if (!entry) return;
        e.preventDefault();
        // Ochrana: starý formát (plain pole) nebo poškozený záznam
        let wfNodes: WfCol[];
        let undoEditId: string | null = null;
        let undoEditColId: string | null = null;
        if (Array.isArray(entry)) {
          // Starý formát: plain WfCol[]
          wfNodes = entry;
        } else if (entry && typeof entry === "object" && Array.isArray((entry as any).wfNodes)) {
          wfNodes = (entry as any).wfNodes;
          undoEditId = (entry as any).editId ?? null;
          undoEditColId = (entry as any).editColId ?? null;
        } else {
          return; // poškozený záznam
        }
        isUndoingRef.current = true;
        setSt(s => { const next = { ...s, wfNodes }; schedSave(next); return next; });
        // Obnov kurzor na pozici před změnou
        if (undoEditId && undoEditColId) {
          const node = findNode(wfNodes, undoEditId);
          if (node) {
            editCursorHintRef.current = 0;
            setEditTitle(node.title); setEditUrl(node.url ?? ""); setEditLinks(node.links ?? []);
            setEditId(undoEditId); setEditColId(undoEditColId);
          } else {
            setEditId(null); setEditColId(null);
          }
        } else {
          setEditId(null); setEditColId(null);
        }
        return;
      }
      // Ctrl+A — vyber vše (mimo editaci)
      if (ctrl && e.key === "a" && !editIdRef.current) {
        e.preventDefault();
        const allIds = new Set<string>();
        (wfRef.current ?? []).forEach(col => flatDFS(col.nodes).forEach(n => allIds.add(n.id)));
        setSelectedIds(allIds); selectedIdsRef.current = allIds; return;
      }
      // Ctrl+C — kopírovat výběr (interní clipboard + systémový)
      if (ctrl && e.key === "c" && selectedIdsRef.current.size > 0) {
        e.preventDefault();
        const nodes = topLevelSelectedFromCols(wfRef.current ?? [], selectedIdsRef.current);
        setClipboard(nodes);
        const text = nodesToPlainText(nodes);
        navigator.clipboard.writeText(text).catch(() => {
          // Fallback pro prostředí bez clipboard-write permission
          const ta = document.createElement("textarea");
          ta.value = text;
          ta.style.cssText = "position:fixed;opacity:0;top:0;left:0";
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          document.body.removeChild(ta);
        });
        return;
      }
      // Ctrl+V — vložit
      if (ctrl && e.key === "v" && !editIdRef.current) {
        e.preventDefault();
        pasteClipboardRef.current?.(); return;
      }
      // Alt+Shift+↑/↓ — posun nodu / bloku nahoru nebo dolů
      if (e.altKey && e.shiftKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
        e.preventDefault();
        const dir = e.key === "ArrowUp" ? "up" : "down";
        const ids = selectedIdsRef.current.size > 0
          ? selectedIdsRef.current
          : editIdRef.current ? new Set([editIdRef.current]) : null;
        if (ids) {
          const activeEl = document.activeElement as HTMLTextAreaElement | null;
          const cursorPos = activeEl?.tagName === "TEXTAREA" ? activeEl.selectionStart : null;
          // Nastavit editCursorHintRef PŘED přesunem — při pohybu dolů React
          // přeřadí DOM element a znovu spustí useEffect v NodeRow, který
          // v rAF nastavuje kurzor; bez hintu spadne do fallbacku (konec textu)
          if (cursorPos !== null) editCursorHintRef.current = cursorPos;
          _blockMoveInProgress = true;
          setSt(prev => {
            const newCols = (prev.wfNodes ?? []).map(c => ({
              ...c, nodes: dir === "up" ? moveBlockUp(c.nodes, ids) : moveBlockDown(c.nodes, ids)
            }));
            const s = { ...prev, wfNodes: newCols };
            schedSave(s); return s;
          });
          // Flag vyčistit až po React commitu (blur z DOM přeřazení musí vidět true)
          requestAnimationFrame(() => { _blockMoveInProgress = false; });
        }
        return;
      }
      // Ctrl+↑/↓ — sbal (↑) / rozbal (↓) children aktuálního uzlu
      if (ctrl && !e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
        const targetId = editIdRef.current ?? (selectedIdsRef.current.size === 1 ? [...selectedIdsRef.current][0] : null);
        if (targetId) {
          e.preventDefault();
          setSt(prev => {
            const newCols = (prev.wfNodes ?? []).map(c => ({
              ...c, nodes: updateNode(c.nodes, targetId, { collapsed: e.key === "ArrowUp" })
            }));
            const s = { ...prev, wfNodes: newCols };
            schedSave(s); return s;
          });
          return;
        }
      }
      // Alt+↑/↓ — zoom in (↓) / zoom out (↑)
      if (e.altKey && !e.shiftKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
        e.preventDefault();
        _zoomInProgress = true;
        const cols = wfRef.current ?? [];
        if (e.key === "ArrowDown") {
          const targetId = editIdRef.current ?? (selectedIdsRef.current.size === 1 ? [...selectedIdsRef.current][0] : null);
          if (targetId) {
            const col = cols.find(c => !!findNode(c.nodes, targetId));
            if (col) handleSetFocusRef.current?.(col.id, targetId);
          }
        } else {
          // Zoom out: jdi na parenta aktuálního focusu (nebo smaž focus)
          for (const col of cols) {
            if (col.focusId) {
              const parent = findParent(col.nodes, col.focusId);
              handleSetFocusRef.current?.(col.id, parent?.id ?? null);
              break;
            }
          }
        }
        requestAnimationFrame(() => { _zoomInProgress = false; });
        return;
      }
      // Delete / Backspace — smaž výběr (mimo editaci)
      if ((e.key === "Delete" || e.key === "Backspace") && selectedIdsRef.current.size > 0 && !editIdRef.current) {
        e.preventDefault();
        multiDeleteRef.current?.(); return;
      }
      // Escape nebo prostá šipka — zruš výběr
      if (!editIdRef.current && selectedIdsRef.current.size > 0) {
        const clearKeys = ["Escape", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
        if (clearKeys.includes(e.key) && !e.shiftKey) {
          e.preventDefault();
          const anchor = shiftAnchorRef.current;
          const extent = shiftExtentRef.current;
          shiftAnchorRef.current = null; shiftExtentRef.current = null;
          setSelectedIds(new Set()); selectedIdsRef.current = new Set();
          // ArrowUp/Down: otevři editaci na hraničním uzlu selectionu
          if ((e.key === "ArrowUp" || e.key === "ArrowDown") && (anchor || extent)) {
            const ref = e.key === "ArrowUp" ? (anchor ?? extent!) : (extent ?? anchor!);
            const col = (wfRef.current ?? []).find(c => c.id === ref.colId);
            if (col) {
              const flat = flatDFS(col.nodes);
              const idx = flat.findIndex(n => n.id === ref.nodeId);
              if (idx >= 0) {
                const target = flat[idx];
                isNewIdRef.current = null;
                editCursorHintRef.current = e.key === "ArrowUp" ? target.title.length : 0;
                setEditTitle(target.title); setEditLinks(target.links ?? []);
                setEditId(target.id); setEditColId(ref.colId);
              }
            }
          }
          return;
        }
      }
      // Shift+ArrowDown/Up — rozšíř/zmenši výběr (mimo editaci)
      if (e.shiftKey && (e.key === "ArrowDown" || e.key === "ArrowUp") && !editIdRef.current && shiftExtentRef.current) {
        if (shiftHandledByTextareaRef.current) { shiftHandledByTextareaRef.current = false; return; }
        e.preventDefault();
        const { nodeId: extentId, colId } = shiftExtentRef.current;
        const col = (wfRef.current ?? []).find(c => c.id === colId);
        if (!col) return;
        const flat = flatDFS(col.nodes);
        const extentIdx = flat.findIndex(n => n.id === extentId);
        if (extentIdx < 0) return;
        const newExtentIdx = e.key === "ArrowDown" ? extentIdx + 1 : extentIdx - 1;
        if (newExtentIdx < 0 || newExtentIdx >= flat.length) return;
        shiftExtentRef.current = { nodeId: flat[newExtentIdx].id, colId };
        const anchorIdx = flat.findIndex(n => n.id === (shiftAnchorRef.current?.nodeId ?? extentId));
        const minIdx = Math.min(anchorIdx >= 0 ? anchorIdx : extentIdx, newExtentIdx);
        const maxIdx = Math.max(anchorIdx >= 0 ? anchorIdx : extentIdx, newExtentIdx);
        const newSel = new Set<string>(flat.slice(minIdx, maxIdx + 1).map(n => n.id));
        setSelectedIds(newSel); selectedIdsRef.current = newSel;
        return;
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [setSt, schedSave]);

  // Refs pro use v keydown handleru (vyhýbáme se closure-stale problémům)
  const editIdRef         = useRef<string | null>(null);
  const editColIdRef      = useRef<string | null>(null);
  const wfRef       = useRef<typeof st.wfNodes>(st.wfNodes);
  const pasteClipboardRef = useRef<(() => void) | null>(null);
  const multiDeleteRef    = useRef<(() => void) | null>(null);
  const handleSetFocusRef = useRef<((colId: string, focusId: string | null) => void) | null>(null);
  useEffect(() => { editIdRef.current = editId; }, [editId]);
  useEffect(() => { editColIdRef.current = editColId; }, [editColId]);
  useEffect(() => { wfRef.current = st.wfNodes; }, [st.wfNodes]);

  // Column drag state
  const wfDragRef = useRef<{
    active: boolean; pending: boolean; colId: string | null;
    colEl: HTMLElement | null; ghost: HTMLElement | null;
    ghostOffX: number; ghostOffY: number; startX: number; lastSwapTime: number;
  }>({ active:false, pending:false, colId:null, colEl:null, ghost:null, ghostOffX:0, ghostOffY:0, startX:0, lastSwapTime:0 });

  // Node drag state
  const wfNodeDragRef = useRef<{
    active: boolean; pending: boolean;
    nodeId: string | null; colId: string | null;
    startX: number; startY: number;
    blockedIds: Set<string>; // uzel + všichni potomci — nesmí být drop target
    ghost: HTMLElement | null; ghostOffX: number; ghostOffY: number;
  }>({ active:false, pending:false, nodeId:null, colId:null, startX:0, startY:0, blockedIds: new Set(), ghost:null, ghostOffX:0, ghostOffY:0 });
  const [wfDrop, setMmNodeDrop] = useState<NodeDrop>(null);
  const wfDropRef = useRef<NodeDrop>(null);
  const [wfDragId, setMmNodeDragId] = useState<string | null>(null);

  // Ochrana: Firebase může vrátit objekt místo pole (po poškozeném undo)
  const wfCols = Array.isArray(st.wfNodes) ? st.wfNodes
    : (st.wfNodes && typeof st.wfNodes === "object" && Array.isArray((st.wfNodes as any).wfNodes)) ? (st.wfNodes as any).wfNodes as WfCol[]
    : [];

  // ── Column drag (vzor z page.tsx) ──

  const onMmColHeaderMouseDown = useCallback((e: React.MouseEvent, colId: string) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest(".wf-col-del, .wf-col-filter, .wf-col-title-input, .wf-add, .wf-btn")) return;
    const colWrap = (e.currentTarget as HTMLElement).closest<HTMLElement>(".wf-col-wrap");
    if (!colWrap) return;
    const dr = wfDragRef.current;
    dr.colId = colId; dr.colEl = colWrap; dr.startX = e.clientX;
    dr.active = false; dr.pending = true; dr.lastSwapTime = 0;

    const getVp = () => document.querySelector<HTMLElement>(".wf-viewport");

    const onMove = (ev: MouseEvent) => {
      _wfEdgeScroll.x = ev.clientX;
      if (dr.pending) {
        if (Math.abs(ev.clientX - dr.startX) < 6) return;
        dr.pending = false; dr.active = true; ev.preventDefault();
        // Ghost — klon sloupce, fixed position
        const colBox = colWrap.querySelector<HTMLElement>(".wf-col");
        if (!colBox) return;
        const rect = colBox.getBoundingClientRect();
        const ghost = colBox.cloneNode(true) as HTMLElement;
        ghost.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;` +
          `opacity:.85;pointer-events:none;z-index:9999;transform:scale(1.02);transform-origin:top left;` +
          `box-shadow:0 2px 8px rgba(0,0,0,.4);border-radius:12px;overflow:hidden;transition:none;`;
        document.body.appendChild(ghost);
        dr.ghost = ghost;
        dr.ghostOffX = ev.clientX - rect.left;
        dr.ghostOffY = ev.clientY - rect.top;
        colWrap.classList.add("wf-drag-slot");
        _wfEdgeScroll.start(getVp);
      }
      if (!dr.active || !dr.ghost) return;
      dr.ghost.style.left = (ev.clientX - dr.ghostOffX) + "px";

      // Swap detection — max jednou za 180 ms
      const now = Date.now();
      if (now - dr.lastSwapTime < 180) return;
      const allWraps = Array.from(document.querySelectorAll<HTMLElement>(".wf-col-wrap[data-wfcolid]"));
      const dragIdx  = allWraps.findIndex(el => el.dataset.wfcolid === dr.colId);
      if (dragIdx === -1) return;

      const doSwap = (dir: -1 | 1) => {
        dr.lastSwapTime = Date.now();
        document.querySelectorAll(".wf-drag-slot").forEach(el => el.classList.remove("wf-drag-slot"));
        flushSync(() => {
          setSt(prev => {
            const maps = [...(prev.wfNodes ?? [])];
            const i = maps.findIndex(c => c.id === dr.colId);
            if (dir === -1 && i <= 0) return prev;
            if (dir === 1 && i >= maps.length - 1) return prev;
            [maps[i], maps[i + dir]] = [maps[i + dir], maps[i]];
            const s = { ...prev, wfNodes: maps };
            schedSave(s); return s;
          });
        });
        // flushSync = DOM je synchronně aktualizovaný → ihned přidej class
        const el = document.querySelector<HTMLElement>(`.wf-col-wrap[data-wfcolid="${dr.colId}"]`);
        if (el) el.classList.add("wf-drag-slot");
      };

      // Levý soused
      if (dragIdx > 0) {
        const r = allWraps[dragIdx - 1].getBoundingClientRect();
        if (ev.clientX < r.left + r.width / 2) { doSwap(-1); return; }
      }
      // Pravý soused
      if (dragIdx < allWraps.length - 1) {
        const r = allWraps[dragIdx + 1].getBoundingClientRect();
        if (ev.clientX > r.left + r.width / 2) { doSwap(1); }
      }
    };

    const onUp = () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
      _wfEdgeScroll.stop();
      if (dr.ghost) { try { document.body.removeChild(dr.ghost); } catch {} dr.ghost = null; }
      document.querySelectorAll(".wf-drag-slot").forEach(el => el.classList.remove("wf-drag-slot"));
      if (dr.active) {
        // Ulož finální pořadí
        setSt(prev => { const s = { ...prev }; schedSave(s); return s; });
      }
      dr.active = false; dr.pending = false; dr.colId = null; dr.colEl = null;
    };

    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  }, [setSt, schedSave]);

  // ── Node drag ──

  const onBulletMouseDown = useCallback((nodeId: string, fromColId: string, e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const dr = wfNodeDragRef.current;
    dr.nodeId = nodeId; dr.colId = fromColId;
    dr.startX = e.clientX; dr.startY = e.clientY;
    dr.active = false; dr.pending = true;

    // Multi-drag: pokud je táhnutý uzel součástí výběru (a výběr > 1)
    const curSelected = selectedIdsRef.current;
    const isMultiDrag = curSelected.size >= 1 && curSelected.has(nodeId);
    const multiNodes = isMultiDrag ? topLevelSelectedFromCols(wfRef.current ?? [], curSelected) : null;

    // Sestaví sadu zakázaných ID
    const blocked = new Set<string>();
    const addBlocked = (nid: string) => {
      blocked.add(nid);
      const wrap = document.querySelector<HTMLElement>(`[data-nodewrap="${nid}"]`);
      if (wrap) wrap.querySelectorAll<HTMLElement>("[data-nodeid]").forEach(el => { if (el.dataset.nodeid) blocked.add(el.dataset.nodeid); });
    };
    if (isMultiDrag && multiNodes) { multiNodes.forEach(n => { collectAllIds(n).forEach(id => blocked.add(id)); }); }
    else addBlocked(nodeId);
    dr.blockedIds = blocked;

    const getVp = () => document.querySelector<HTMLElement>(".wf-viewport");

    const onMove = (ev: MouseEvent) => {
      _wfEdgeScroll.x = ev.clientX;
      if (dr.pending) {
        if (Math.abs(ev.clientX - dr.startX) < 5 && Math.abs(ev.clientY - dr.startY) < 5) return;
        dr.pending = false; dr.active = true;
        document.body.classList.add("wf-node-dragging");
        setMmNodeDragId(nodeId);
        _wfEdgeScroll.start(getVp);
        // Drag musí být nezávislý na výběru — vymažeme selectedIds
        const empty = new Set<string>();
        setSelectedIds(empty); selectedIdsRef.current = empty;
        shiftAnchorRef.current = null; shiftExtentRef.current = null;
        // Ghost
        if (isMultiDrag && multiNodes) {
          // Multi-drag ghost: plovoucí pill s počtem
          const ghost = document.createElement("div");
          ghost.textContent = `${multiNodes.length} uzl${multiNodes.length < 5 ? "y" : "ů"}`;
          ghost.style.cssText = `position:fixed;left:${ev.clientX + 14}px;top:${ev.clientY - 12}px;` +
            `background:#1e2028;border:1px solid rgba(56,189,248,.5);border-radius:20px;` +
            `padding:4px 14px;font-size:.8rem;color:#e2e8f0;pointer-events:none;z-index:9999;` +
            `box-shadow:0 2px 12px rgba(0,0,0,.5);white-space:nowrap;`;
          document.body.appendChild(ghost);
          dr.ghost = ghost; dr.ghostOffX = -14; dr.ghostOffY = 12;
        }
      }
      if (!dr.active) return;
      if (dr.ghost) { dr.ghost.style.left = (ev.clientX - dr.ghostOffX) + "px"; dr.ghost.style.top = (ev.clientY - dr.ghostOffY) + "px"; }

      // Zjisti cílový sloupec (podle X kurzoru)
      const colWraps = Array.from(document.querySelectorAll<HTMLElement>(".wf-col-wrap[data-wfcolid]"));
      let targetColId: string | null = null;
      for (const wrap of colWraps) {
        const r = wrap.getBoundingClientRect();
        if (ev.clientX >= r.left && ev.clientX <= r.right) { targetColId = wrap.dataset.wfcolid ?? null; break; }
      }
      if (!targetColId) {
        wfDropRef.current = null;
        setMmNodeDrop(null);
        return;
      }

      // Zjisti pozici v sloupci — vyloučí sebe i všechny potomky (nelze vložit otce mezi vlastní děti)
      const nodeEls = Array.from(document.querySelectorAll<HTMLElement>(`[data-nodeid][data-colid="${targetColId}"]`))
        .filter(el => !dr.blockedIds.has(el.dataset.nodeid ?? ""));
      nodeEls.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);

      // Pravá část sloupce (>55% šířky) = child drop
      const colWrap2 = colWraps.find(w => w.dataset.wfcolid === targetColId);
      const colRect2 = colWrap2?.getBoundingClientRect();
      const isChildZone = colRect2 ? (ev.clientX - colRect2.left) > colRect2.width * 0.55 : false;

      if (isChildZone) {
        // Najdi uzel, nad kterým je kurzor (Y)
        let targetNodeId: string | null = null;
        for (const el of nodeEls) {
          const r = el.getBoundingClientRect();
          if (ev.clientY >= r.top && ev.clientY <= r.bottom) { targetNodeId = el.dataset.nodeid ?? null; break; }
        }
        if (targetNodeId) {
          const drop: NodeDrop = { type: "child", colId: targetColId, parentId: targetNodeId };
          wfDropRef.current = drop;
          setMmNodeDrop(drop);
          return;
        }
      }

      // Levá část — "before" drop (sourozenci)
      // Zahrneme i táhnuté uzly samotné (single: dr.nodeId, multi: top-level výběr) —
      // jejich středy slouží jako hranice, aby linka správně skočila nad táhnutý blok.
      const topLevelIds = isMultiDrag && multiNodes ? new Set(multiNodes.map(n => n.id)) : null;
      const beforeEls = Array.from(document.querySelectorAll<HTMLElement>(`[data-nodeid][data-colid="${targetColId}"]`))
        .filter(el => {
          const id = el.dataset.nodeid ?? "";
          return topLevelIds ? (topLevelIds.has(id) || !dr.blockedIds.has(id)) : (id === dr.nodeId || !dr.blockedIds.has(id));
        })
        .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
      let beforeId: string | null = null;
      let betweenSelected = false;
      for (let i = 0; i < beforeEls.length; i++) {
        const el = beforeEls[i];
        const r = el.getBoundingClientRect();
        if (ev.clientY < r.top + r.height / 2) {
          beforeId = el.dataset.nodeid ?? null;
          // Zkontroluj, zda jsme mezi dvěma vybranými uzly (multi-drag) — tam linka nedává smysl
          if (topLevelIds && beforeId && topLevelIds.has(beforeId) && i > 0) {
            const prevId = beforeEls[i - 1].dataset.nodeid ?? "";
            if (topLevelIds.has(prevId)) betweenSelected = true;
          }
          break;
        }
      }
      if (betweenSelected) {
        wfDropRef.current = null;
        setMmNodeDrop(null);
        return;
      }

      // Depth correction: when cursor is between a deeper node and a shallower node (beforeId),
      // offer "append as last child of common parent" instead of placing at shallower depth.
      if (beforeId !== null) {
        const draggedEl = document.querySelector<HTMLElement>(`[data-nodeid="${dr.nodeId}"][data-colid]`);
        const draggedDepth = draggedEl ? parseInt(draggedEl.dataset.depth ?? '0') : 0;
        if (draggedDepth > 0) {
          const beforeEl = document.querySelector<HTMLElement>(`[data-nodeid="${beforeId}"][data-colid="${targetColId}"]`);
          const beforeDepth = beforeEl ? parseInt(beforeEl.dataset.depth ?? '0') : 0;
          if (beforeDepth < draggedDepth) {
            // Scan beforeEls in reverse to find the closest node with depth >= draggedDepth above cursor
            let depthParentId: string | null = null;
            for (let j = beforeEls.length - 1; j >= 0; j--) {
              const el = beforeEls[j];
              const r = el.getBoundingClientRect();
              if (r.top + r.height / 2 > ev.clientY) continue;
              const d = parseInt(el.dataset.depth ?? '0');
              if (d >= draggedDepth) { depthParentId = el.dataset.parentid ?? null; break; }
            }
            if (depthParentId) {
              const drop: NodeDrop = { type: "child", colId: targetColId, parentId: depthParentId };
              wfDropRef.current = drop;
              setMmNodeDrop(drop);
              return;
            }
          }
        }
      }

      const drop: NodeDrop = { type: "before", colId: targetColId, beforeId };
      wfDropRef.current = drop;
      setMmNodeDrop(drop);
    };

    const onUp = () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
      _wfEdgeScroll.stop();
      // Klik (bez pohybu) = zoom do uzlu
      if (dr.pending) {
        _zoomInProgress = true;
        handleSetFocusRef.current?.(fromColId, nodeId);
        requestAnimationFrame(() => { _zoomInProgress = false; });
        dr.pending = false;
        return;
      }
      const drop = wfDropRef.current;
      if (dr.active && drop) {
        if (isMultiDrag && multiNodes && multiNodes.length > 0) {
          // Multi-drag: přesuň všechny vybrané — přeskoč no-op (dropping before one of selected)
          const topIds = new Set(multiNodes.map(n => n.id));
          if (drop.type === "before" && drop.beforeId !== null && topIds.has(drop.beforeId)) {
            // no-op
          } else {
          const allIds = new Set<string>();
          multiNodes.forEach(n => collectAllIds(n).forEach(id => allIds.add(id)));
          setSt(s => {
            const next = { ...s, wfNodes: dropMulti(s.wfNodes ?? [], allIds, multiNodes, drop) };
            schedSave(next); return next;
          });
          setSelectedIds(new Set()); selectedIdsRef.current = new Set();
          }
        } else if (dr.nodeId && dr.colId) {
          // Single-drag — přeskoč no-op (dropping before yourself = žádná změna)
          if (drop.type !== "before" || drop.beforeId !== dr.nodeId) {
            setSt(s => {
              const next = { ...s, wfNodes: dropNode(s.wfNodes ?? [], dr.colId!, dr.nodeId!, drop) };
              schedSave(next); return next;
            });
          }
        }
      }
      document.body.classList.remove("wf-node-dragging");
      if (dr.ghost) { try { document.body.removeChild(dr.ghost); } catch {} dr.ghost = null; }
      wfDropRef.current = null;
      setMmNodeDragId(null);
      setMmNodeDrop(null);
      dr.active = false; dr.pending = false; dr.nodeId = null; dr.colId = null;
    };

    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  }, [setSt, schedSave]);

  // ── Column management ──

  useEffect(() => {
    if (colRenameId) {
      const inp = colRenameInputRef.current;
      if (!inp) return;
      setTimeout(() => {
        inp.focus();
        const pos = colRenameCaretRef.current ?? inp.value.length;
        colRenameCaretRef.current = null;
        inp.setSelectionRange(pos, pos);
      }, 20);
    }
  }, [colRenameId]);

  const handleAddCol = useCallback(() => {
    if ((st.wfNodes ?? []).length >= MAX_COLS) return;
    const newCol: WfCol = { id: genId(), title: `Nový panel`, nodes: [], color: PANEL_COLORS[PANEL_COLORS.length - 1] };
    setSt(prev => { const s = { ...prev, wfNodes: [...(prev.wfNodes ?? []), newCol] }; schedSave(s); return s; });
    setColRenameId(newCol.id);
    setColRenameVal(newCol.title);
  }, [st.wfNodes, setSt, schedSave]);

  const handleDeleteCol = useCallback((colId: string) => {
    setSt(prev => { const s = { ...prev, wfNodes: (prev.wfNodes ?? []).filter(c => c.id !== colId) }; schedSave(s); return s; });
    if (editColId === colId) { setEditId(null); setEditColId(null); isNewIdRef.current = null; }
    if (colRenameId === colId) setColRenameId(null);
  }, [setSt, schedSave, editColId, colRenameId]);

  const handleToggleCompleted = useCallback((colId: string) => {
    setSt(prev => {
      const s = { ...prev, wfNodes: (prev.wfNodes ?? []).map(c =>
        c.id === colId ? { ...c, hideCompleted: !c.hideCompleted } : c
      )};
      schedSave(s); return s;
    });
  }, [setSt, schedSave]);

  const handleColRenameStart = useCallback((col: WfCol, e: React.MouseEvent) => {
    e.preventDefault();
    if (blockNextEditRef.current) { blockNextEditRef.current = false; return; }
    if (editId) {
      if (isNewIdRef.current && editColId) {
        const idToDel = isNewIdRef.current;
        setSt(prev => {
          const col2 = (prev.wfNodes ?? []).find(c => c.id === editColId);
          if (!col2) return prev;
          return { ...prev, wfNodes: updateColNodes(prev.wfNodes ?? [], editColId, removeNode(col2.nodes, idToDel)) };
        });
        isNewIdRef.current = null;
      }
      setEditId(null); setEditColId(null);
    }
    setColRenameId(col.id);
    setColRenameVal(col.title);
    colRenameValRef.current = col.title;
  }, [editId, editColId, setSt]);

  const handleColRenameCommit = useCallback(() => {
    if (!colRenameId) return;
    const title = colRenameValRef.current.trim();
    if (title) {
      setSt(prev => {
        const s = { ...prev, wfNodes: (prev.wfNodes ?? []).map(c => c.id === colRenameId ? { ...c, title } : c) };
        schedSave(s); return s;
      });
    }
    setColRenameId(null);
  }, [colRenameId, setSt, schedSave]);

  // ── Node mutations ──

  // Pravý klik ruší aktivní editaci (CLAUDE.md vzor)
  useEffect(() => {
    if (!editId && !colRenameId) return;
    const handler = (e: MouseEvent) => {
      if (e.button !== 2) return;
      blockNextEditRef.current = true;
      if (editId) {
        if (isNewIdRef.current && editColId) {
          const idToDel = isNewIdRef.current;
          setSt(prev => {
            const col = (prev.wfNodes ?? []).find(c => c.id === editColId);
            if (!col) return prev;
            return { ...prev, wfNodes: updateColNodes(prev.wfNodes ?? [], editColId, removeNode(col.nodes, idToDel)) };
          });
          isNewIdRef.current = null;
        }
        setEditId(null); setEditColId(null);
      }
      if (colRenameId) handleColRenameCommit();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [editId, colRenameId, editColId, setSt, schedSave, handleColRenameCommit]);

  const startEdit = useCallback((node: WfNode, colId: string, e: React.MouseEvent) => {
    if (colRenameId) handleColRenameCommit();
    setEditTitle(node.title); setEditUrl("");
    setEditLinks(node.links ?? []);
    setEditId(node.id); setEditColId(colId);
  }, [colRenameId, handleColRenameCommit]);

  const handleCancel = useCallback(() => {
    if (isNewIdRef.current && editColId) {
      if (!editTitleRef.current.trim()) {
        // Prázdný nový uzel — smazat
        const idToDel = isNewIdRef.current;
        setSt(prev => {
          const col = (prev.wfNodes ?? []).find(c => c.id === editColId);
          if (!col) return prev;
          const s = { ...prev, wfNodes: updateColNodes(prev.wfNodes ?? [], editColId, removeNode(col.nodes, idToDel)) };
          schedSave(s); return s;
        });
      }
      // Neprázdný nový uzel — live-update ho už uložil do stavu, jen zavřít
      isNewIdRef.current = null;
    }
    setEditId(null); setEditColId(null);
  }, [editColId, setSt, schedSave]);

  const handleSave = useCallback((id: string) => {
    const title = editTitle.trim();
    if (!title || !editColId) { handleCancel(); return; }
    const links = editLinks.length > 0 ? editLinks : undefined;
    const col  = wfCols.find(c => c.id === editColId);
    if (!col) return;
    setSt(prev => {
      const c = (prev.wfNodes ?? []).find(x => x.id === editColId);
      if (!c) return prev;
      const s = { ...prev, wfNodes: updateColNodes(prev.wfNodes ?? [], editColId, updateNode(c.nodes, id, { title, links, url: undefined })) };
      schedSave(s); return s;
    });
    isNewIdRef.current = null;
    setEditId(null); setEditColId(null);
  }, [editTitle, editLinks, editColId, wfCols, setSt, schedSave, handleCancel]);

  // Live-update: každé písmenko → okamžitě do stavu (bez schedSave — Firebase sync proběhne při explicit uložení)
  const handleLiveUpdate = useCallback((id: string, newTitle: string) => {
    if (!editColId) return;
    setSt(prev => {
      const c = (prev.wfNodes ?? []).find(x => x.id === editColId);
      if (!c) return prev;
      return { ...prev, wfNodes: updateColNodes(prev.wfNodes ?? [], editColId, updateNode(c.nodes, id, { title: newTitle })) };
    });
  }, [editColId, setSt]);

  // Aktualizuj refs vždy po definici callbacků
  handleSaveRef.current   = handleSave;
  handleCancelRef.current = handleCancel;

  // Levý klik mimo aktivní uzel → uložit/zrušit editaci
  useEffect(() => {
    if (!editId) return;
    const id = editId;
    const onDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      const t = e.target as HTMLElement;
      if (t.closest(`[data-nodeid="${id}"]`)) return;
      if (t.closest("[data-nodeid]")) return; // klik na jiný uzel — blur textarey to zpracuje
      if (editTitleRef.current.trim()) handleSaveRef.current(id);
      else handleCancelRef.current();
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [editId]);

  // Enter v title inputu — Workflowy logika:
  //   • uzel má viditelné děti (children > 0 && !collapsed) → nový child na prvním místě
  //   • jinak → nový sourozenec za aktuálním uzlem
  const handleSaveAndNext = useCallback((id: string, cursor: number) => {
    if (!editColId) { handleCancel(); return; }
    const leftText  = editTitle.slice(0, cursor);
    const rightText = editTitle.slice(cursor);
    const leftLinks  = editLinks.filter(l => l.end   <= cursor);
    const rightLinks = editLinks.filter(l => l.start >= cursor).map(l => ({ ...l, start: l.start - cursor, end: l.end - cursor }));
    const newNode: WfNode = { id: genId(), title: rightText, children: [], collapsed: false, ...(rightLinks.length > 0 ? { links: rightLinks } : {}) };

    // Zjisti, jestli aktuální uzel má viditelné (rozbalené) děti
    const col = wfCols.find(c => c.id === editColId);
    const currentNode = col ? findNode(col.nodes, id) : null;
    const hasVisibleChildren = currentNode ? (currentNode.children.length > 0 && !currentNode.collapsed) : false;

    setSt(prev => {
      const c = (prev.wfNodes ?? []).find(x => x.id === editColId);
      if (!c) return prev;
      const saved = updateNode(c.nodes, id, { title: leftText, links: leftLinks.length > 0 ? leftLinks : undefined, url: undefined });
      const withNew = hasVisibleChildren
        ? prependChild(saved, id, newNode)     // vloží jako první dítě
        : insertAfterNode(saved, id, newNode); // vloží jako sourozenec za
      const s = { ...prev, wfNodes: updateColNodes(prev.wfNodes ?? [], editColId, withNew) };
      schedSave(s); return s;
    });
    isNewIdRef.current = newNode.id;
    editCursorHintRef.current = 0;
    const newNodeId = newNode.id;
    setEditTitle(rightText); setEditUrl(""); setEditLinks(rightLinks); setEditId(newNode.id); setEditColId(editColId);
    // Double-rAF: spustí se ve snímku PO všech StrictMode useEffect rAFech → vždy nastaví kurzor na začátek
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const ta = document.querySelector(`[data-nodeid="${newNodeId}"] textarea`) as HTMLTextAreaElement | null;
      if (ta && document.activeElement === ta) ta.setSelectionRange(0, 0);
    }));
  }, [editTitle, editLinks, editColId, wfCols, setSt, schedSave, handleCancel, editCursorHintRef]);

  const handleSaveAndPrev = useCallback((id: string) => {
    if (!editColId) { handleCancel(); return; }
    const newNode: WfNode = { id: genId(), title: "", children: [], collapsed: false };
    setSt(prev => {
      const c = (prev.wfNodes ?? []).find(x => x.id === editColId);
      if (!c) return prev;
      const withNew = insertBefore(c.nodes, id, newNode);
      const s = { ...prev, wfNodes: updateColNodes(prev.wfNodes ?? [], editColId, withNew) };
      schedSave(s); return s;
    });
    isNewIdRef.current = newNode.id;
    setEditTitle(""); setEditUrl(""); setEditLinks([]); setEditId(newNode.id); setEditColId(editColId);
  }, [editColId, setSt, schedSave, handleCancel]);

  // Tab — přesune uzel pod předchozího sourozence (indent)
  const handleIndent = useCallback((id: string, colId: string) => {
    setSt(prev => {
      const col = (prev.wfNodes ?? []).find(c => c.id === colId);
      if (!col) return prev;
      const newNodes = indentNode(col.nodes, id);
      if (newNodes === col.nodes) return prev; // žádná změna
      const s = { ...prev, wfNodes: updateColNodes(prev.wfNodes ?? [], colId, newNodes) };
      schedSave(s); return s;
    });
  }, [setSt, schedSave]);

  // Shift+Tab — přesune uzel o úroveň výš (outdent)
  const handleOutdent = useCallback((id: string, colId: string) => {
    setSt(prev => {
      const col = (prev.wfNodes ?? []).find(c => c.id === colId);
      if (!col) return prev;
      // V zoom view: zablokuj outdent přímého dítěte focused nodu (uniklo by ze scope)
      if (col.focusId) {
        const fn = findNode(col.nodes, col.focusId);
        if (fn && fn.children.some(c => c.id === id)) return prev;
      }
      const result = outdentNode(col.nodes, id);
      if (!result.moved) return prev;
      const s = { ...prev, wfNodes: updateColNodes(prev.wfNodes ?? [], colId, result.nodes) };
      schedSave(s); return s;
    });
  }, [setSt, schedSave]);

  const handleDelete = useCallback((id: string) => {
    if (!editColId) return;
    const col = (st.wfNodes ?? []).find(c => c.id === editColId);
    if (!col) return;
    // Najdi nejbližšího bratra (sibling) — ne child v DFS
    const zoomRoot = col.focusId ? findNode(col.nodes, col.focusId) : null;
    const parent = findParent(col.nodes, id);
    const siblings = parent ? parent.children : (zoomRoot ? zoomRoot.children : col.nodes);
    const sibIdx = siblings.findIndex(n => n.id === id);
    // Předchozí sourozenec, nebo následující, nebo parent
    const prevSibling = sibIdx > 0 ? siblings[sibIdx - 1]
      : sibIdx < siblings.length - 1 ? siblings[sibIdx + 1]
      : parent ?? null;
    setSt(prev => {
      const c = (prev.wfNodes ?? []).find(x => x.id === editColId);
      if (!c) return prev;
      const s = { ...prev, wfNodes: updateColNodes(prev.wfNodes ?? [], editColId, removeNode(c.nodes, id)) };
      schedSave(s); return s;
    });
    isNewIdRef.current = null;
    if (prevSibling) {
      editCursorHintRef.current = 0;
      setEditTitle(prevSibling.title); setEditUrl(prevSibling.url ?? ""); setEditLinks(prevSibling.links ?? []);
      setEditId(prevSibling.id); setEditColId(editColId);
    } else {
      // Poslední nod smazán → vytvoř nový prázdný na jeho místě
      const emptyNode: WfNode = { id: genId(), title: "", children: [], collapsed: false };
      setSt(prev => {
        const c = (prev.wfNodes ?? []).find(x => x.id === editColId);
        if (!c) return prev;
        // Vlož prázdný nod na místo kde byl smazaný (do parenta nebo do rootu)
        const parentNode = findParent(c.nodes, id);
        let nodes: WfNode[];
        if (parentNode) {
          nodes = addChild(c.nodes, parentNode.id, emptyNode);
        } else {
          const zr = c.focusId ? findNode(c.nodes, c.focusId) : null;
          if (zr) {
            nodes = addChild(c.nodes, zr.id, emptyNode);
          } else {
            nodes = [...c.nodes, emptyNode];
          }
        }
        const s = { ...prev, wfNodes: updateColNodes(prev.wfNodes ?? [], editColId, nodes) };
        schedSave(s); return s;
      });
      isNewIdRef.current = emptyNode.id;
      editCursorHintRef.current = 0;
      setEditTitle(""); setEditUrl(""); setEditLinks([]);
      setEditId(emptyNode.id); setEditColId(editColId);
    }
  }, [editColId, st.wfNodes, setSt, schedSave]);

  // Delete na prázdném uzlu — smaže uzel a přesune focus na následující
  const handleDeleteAndNext = useCallback((id: string, colId: string) => {
    setSt(prev => {
      const col = (prev.wfNodes ?? []).find(c => c.id === colId);
      if (!col) return prev;
      const zoomRoot = col.focusId ? findNode(col.nodes, col.focusId) : null;
      const flat = zoomRoot ? [zoomRoot, ...flatDFS(zoomRoot.children)] : flatDFS(col.nodes);
      const idx  = flat.findIndex(n => n.id === id);
      const nextNode = idx >= 0 && idx < flat.length - 1 ? flat[idx + 1] : null;
      const s = { ...prev, wfNodes: updateColNodes(prev.wfNodes ?? [], colId, removeNode(col.nodes, id)) };
      schedSave(s);
      const prevNode = idx > 0 ? flat[idx - 1] : null;
      const target = nextNode ?? prevNode;
      if (target) {
        setTimeout(() => {
          editCursorHintRef.current = nextNode ? 0 : target.title.length;
          setEditTitle(target.title); setEditUrl(""); setEditLinks(target.links ?? []);
          setEditId(target.id); setEditColId(colId);
        }, 0);
      } else {
        // Jediný uzel v mapě — přesuň focus do názvu mapy
        setEditId(null); setEditColId(null);
        const colTitle = col.title;
        setTimeout(() => { setColRenameId(colId); setColRenameVal(colTitle); }, 0);
      }
      isNewIdRef.current = null;
      return s;
    });
  }, [setSt, schedSave]);

  const handleMergeWithNext = useCallback((id: string, colId: string) => {
    const col = wfCols.find(c => c.id === colId);
    if (!col) return;
    const zoomRoot = col.focusId ? findNode(col.nodes, col.focusId) : null;
    const flat = zoomRoot ? [zoomRoot, ...flatDFS(zoomRoot.children)] : flatDFS(col.nodes);
    const idx = flat.findIndex(n => n.id === id);
    if (idx < 0 || idx >= flat.length - 1) return;
    const curr = flat[idx];
    const next = flat[idx + 1];
    const offset = editTitle.length;
    const mergedTitle = editTitle + next.title;
    const mergedLinks = [
      ...editLinks,
      ...(next.links ?? []).map(l => ({ ...l, start: l.start + offset, end: l.end + offset })),
    ];
    const mergedChildren = [...curr.children, ...next.children];
    setSt(prev => {
      const c = (prev.wfNodes ?? []).find(x => x.id === colId);
      if (!c) return prev;
      let nodes = updateNode(c.nodes, id, { title: mergedTitle, links: mergedLinks.length > 0 ? mergedLinks : undefined, children: mergedChildren });
      nodes = removeNode(nodes, next.id);
      const s = { ...prev, wfNodes: updateColNodes(prev.wfNodes ?? [], colId, nodes) };
      schedSave(s); return s;
    });
    setEditTitle(mergedTitle); setEditLinks(mergedLinks);
    isNewIdRef.current = null;
  }, [wfCols, editTitle, editLinks, setSt, schedSave]);

  const handleMergeWithPrev = useCallback((id: string, colId: string) => {
    const col = wfCols.find(c => c.id === colId);
    if (!col) return;
    const zoomRoot = col.focusId ? findNode(col.nodes, col.focusId) : null;
    const flat = zoomRoot ? [zoomRoot, ...flatDFS(zoomRoot.children)] : flatDFS(col.nodes);
    const idx = flat.findIndex(n => n.id === id);
    if (idx <= 0) return;
    const prev = flat[idx - 1];
    const curr = flat[idx];
    const mergePoint = prev.title.length;
    const mergedTitle = prev.title + editTitle;
    const mergedLinks = [
      ...(prev.links ?? []),
      ...editLinks.map(l => ({ ...l, start: l.start + mergePoint, end: l.end + mergePoint })),
    ];
    const mergedChildren = [...prev.children, ...curr.children];
    setSt(prevSt => {
      const c = (prevSt.wfNodes ?? []).find(x => x.id === colId);
      if (!c) return prevSt;
      let nodes = updateNode(c.nodes, prev.id, { title: mergedTitle, links: mergedLinks.length > 0 ? mergedLinks : undefined, children: mergedChildren });
      nodes = removeNode(nodes, id);
      const s = { ...prevSt, wfNodes: updateColNodes(prevSt.wfNodes ?? [], colId, nodes) };
      schedSave(s); return s;
    });
    editCursorHintRef.current = mergePoint;
    setEditTitle(mergedTitle); setEditUrl(""); setEditLinks(mergedLinks); setEditId(prev.id); setEditColId(colId);
    isNewIdRef.current = null;
  }, [wfCols, editTitle, editLinks, setSt, schedSave, editCursorHintRef]);

  // Backspace na prázdném uzlu — smaže uzel a přesune focus na předchozí
  const handleDeleteAndPrev = useCallback((id: string, colId: string) => {
    setSt(prev => {
      const col = (prev.wfNodes ?? []).find(c => c.id === colId);
      if (!col) return prev;
      // Najdi předchozí uzel v DFS pořadí (v zoom view jen v rámci subtree)
      const zoomRoot = col.focusId ? findNode(col.nodes, col.focusId) : null;
      const flat = zoomRoot ? [zoomRoot, ...flatDFS(zoomRoot.children)] : flatDFS(col.nodes);
      const idx  = flat.findIndex(n => n.id === id);
      const prevNode = idx > 0 ? flat[idx - 1] : null;
      const s = { ...prev, wfNodes: updateColNodes(prev.wfNodes ?? [], colId, removeNode(col.nodes, id)) };
      schedSave(s);
      // Nastav editaci na předchozí uzel (po renderu)
      if (prevNode) {
        setTimeout(() => {
          editCursorHintRef.current = prevNode.title.length; // kurzor na konec předchozího uzlu
          setEditTitle(prevNode.title); setEditUrl(""); setEditLinks(prevNode.links ?? []);
          setEditId(prevNode.id); setEditColId(colId);
        }, 0);
      } else {
        // Poslední uzel v mapě — přesuň focus do názvu mapy
        setEditId(null); setEditColId(null);
        const colTitle = col.title;
        setTimeout(() => { setColRenameId(colId); setColRenameVal(colTitle); }, 0);
      }
      isNewIdRef.current = null;
      return s;
    });
  }, [setSt, schedSave]);

  const handleNavigatePrev = useCallback((id: string, colId: string, toEnd?: boolean) => {
    const col = wfCols.find(c => c.id === colId);
    if (!col) return;
    // V zoom view naviguj jen v rámci focused subtree (včetně samotného zoom uzlu)
    const zoomRoot = col.focusId ? findNode(col.nodes, col.focusId) : null;
    const flat = zoomRoot ? [zoomRoot, ...flatDFS(zoomRoot.children)] : flatDFS(col.nodes);
    const idx = flat.findIndex(n => n.id === id);

    let target: WfNode | null = null;
    let targetColId = colId;

    if (idx > 0) {
      // Předchozí uzel v DFS pořadí (ArrowUp i ArrowLeft)
      target = flat[idx - 1];
    } else {
      // První root-level uzel → přejdi na nadpis aktuálního sloupce (waypoint)
      const title = editTitle.trim();
      const links = editLinks.length > 0 ? editLinks : undefined;
      if (title) {
        setSt(prev => {
          const c = (prev.wfNodes ?? []).find(x => x.id === colId);
          if (!c) return prev;
          const s = { ...prev, wfNodes: updateColNodes(prev.wfNodes ?? [], colId, updateNode(c.nodes, id, { title, links, url: undefined })) };
          schedSave(s); return s;
        });
      }
      isNewIdRef.current = null;
      const colTitle = col.title;
      setEditId(null); setEditColId(null);
      setTimeout(() => { setColRenameId(colId); setColRenameVal(colTitle); }, 0);
      return;
    }
    if (!target) {
      // Žádný předchozí uzel ani sloupec — přejdi na název aktuální mapy
      const title = editTitle.trim();
      const links = editLinks.length > 0 ? editLinks : undefined;
      if (title) {
        setSt(prev => {
          const c = (prev.wfNodes ?? []).find(x => x.id === colId);
          if (!c) return prev;
          const s = { ...prev, wfNodes: updateColNodes(prev.wfNodes ?? [], colId, updateNode(c.nodes, id, { title, links, url: undefined })) };
          schedSave(s); return s;
        });
      }
      isNewIdRef.current = null;
      const colTitle = col.title;
      setEditId(null); setEditColId(null);
      setTimeout(() => { setColRenameId(colId); setColRenameVal(colTitle); }, 0);
      return;
    }

    const title = editTitle.trim();
    const links = editLinks.length > 0 ? editLinks : undefined;
    if (title) {
      setSt(prev => {
        const c = (prev.wfNodes ?? []).find(x => x.id === colId);
        if (!c) return prev;
        const s = { ...prev, wfNodes: updateColNodes(prev.wfNodes ?? [], colId, updateNode(c.nodes, id, { title, links, url: undefined })) };
        schedSave(s); return s;
      });
    }
    isNewIdRef.current = null;
    editCursorHintRef.current = toEnd ? target.title.length : 0;
    setEditTitle(target.title); setEditUrl(""); setEditLinks(target.links ?? []);
    setEditId(target.id); setEditColId(targetColId);
  }, [editTitle, editLinks, wfCols, setSt, schedSave, editCursorHintRef]);

  const handleNavigateNext = useCallback((id: string, colId: string) => {
    const col = wfCols.find(c => c.id === colId);
    if (!col) return;
    const zoomRoot = col.focusId ? findNode(col.nodes, col.focusId) : null;
    const flat = zoomRoot ? [zoomRoot, ...flatDFS(zoomRoot.children)] : flatDFS(col.nodes);
    const idx = flat.findIndex(n => n.id === id);
    if (idx < 0) return;

    let target: WfNode | null = null;
    let targetColId = colId;

    if (idx < flat.length - 1) {
      target = flat[idx + 1];
    } else {
      // Přechod na další sloupec — vždy přes nadpis sloupce
      const colIdx = wfCols.findIndex(c => c.id === colId);
      if (colIdx >= 0 && colIdx < wfCols.length - 1) {
        const nextCol = wfCols[colIdx + 1];
        const title = editTitle.trim();
        const links = editLinks.length > 0 ? editLinks : undefined;
        if (title) {
          setSt(prev => {
            const c = (prev.wfNodes ?? []).find(x => x.id === colId);
            if (!c) return prev;
            const s = { ...prev, wfNodes: updateColNodes(prev.wfNodes ?? [], colId, updateNode(c.nodes, id, { title, links, url: undefined })) };
            schedSave(s); return s;
          });
        }
        isNewIdRef.current = null;
        const nextColTitle = nextCol.title;
        setEditId(null); setEditColId(null);
        colRenameCaretRef.current = 0;
        setTimeout(() => { setColRenameId(nextCol.id); setColRenameVal(nextColTitle); }, 0);
        return;
      }
    }
    if (!target) return;

    const title = editTitle.trim();
    const links = editLinks.length > 0 ? editLinks : undefined;
    if (title) {
      setSt(prev => {
        const c = (prev.wfNodes ?? []).find(x => x.id === colId);
        if (!c) return prev;
        const s = { ...prev, wfNodes: updateColNodes(prev.wfNodes ?? [], colId, updateNode(c.nodes, id, { title, links, url: undefined })) };
        schedSave(s); return s;
      });
    }
    isNewIdRef.current = null;
    editCursorHintRef.current = 0;
    setEditTitle(target.title); setEditUrl(""); setEditLinks(target.links ?? []);
    setEditId(target.id); setEditColId(targetColId);
  }, [editTitle, editLinks, wfCols, setSt, schedSave, editCursorHintRef]);

  const handleAddChild = useCallback((parentId: string, colId: string) => {
    const col = wfCols.find(c => c.id === colId);
    if (!col) return;
    const child: WfNode = { id: genId(), title: "", children: [], collapsed: false };
    setSt(prev => {
      const c = (prev.wfNodes ?? []).find(x => x.id === colId);
      if (!c) return prev;
      const s = { ...prev, wfNodes: updateColNodes(prev.wfNodes ?? [], colId, addChild(c.nodes, parentId, child)) };
      schedSave(s); return s;
    });
    isNewIdRef.current = child.id;
    setEditTitle(""); setEditUrl(""); setEditLinks([]); setEditId(child.id); setEditColId(colId);
  }, [wfCols, setSt, schedSave]);

  const handleToggle = useCallback((id: string, colId: string) => {
    setSt(prev => {
      const col = (prev.wfNodes ?? []).find(c => c.id === colId);
      if (!col) return prev;
      const s = { ...prev, wfNodes: updateColNodes(prev.wfNodes ?? [], colId, toggleCollapsed(col.nodes, id)) };
      schedSave(s); return s;
    });
  }, [setSt, schedSave]);

  const handleToggleDone = useCallback((id: string, colId: string) => {
    const col = wfCols.find(c => c.id === colId);
    if (!col) return;
    // Toggle done + přesun kurzoru na dalšího nezaškrtnutého bratra, nebo parenta
    const currentNode = findNode(col.nodes, id);
    const willBeDone = currentNode ? !currentNode.done : true;
    const parent = findParent(col.nodes, id);
    const zoomRoot = col.focusId ? findNode(col.nodes, col.focusId) : null;
    const siblings = parent ? parent.children : (zoomRoot ? zoomRoot.children : col.nodes);
    const sibIdx = siblings.findIndex(n => n.id === id);
    // Hledej dalšího nezaškrtnutého bratra (dopředu, pak dozadu)
    let nextTarget: WfNode | null = null;
    if (willBeDone) {
      // Zaškrtáváme → hledej nezaškrtnutého
      for (let i = sibIdx + 1; i < siblings.length; i++) { if (!siblings[i].done) { nextTarget = siblings[i]; break; } }
      if (!nextTarget) for (let i = sibIdx - 1; i >= 0; i--) { if (!siblings[i].done) { nextTarget = siblings[i]; break; } }
      // Všichni bratři zaškrtnutí → parent
      if (!nextTarget) nextTarget = parent ?? (zoomRoot ?? null);
    } else {
      // Odškrtáváme → zůstaň na místě
      nextTarget = null;
    }
    // Ulož aktuální editaci před přesunem
    const title = editTitle.trim();
    const links = editLinks.length > 0 ? editLinks : undefined;
    setSt(prev => {
      const c = (prev.wfNodes ?? []).find(x => x.id === colId);
      if (!c) return prev;
      let nodes = toggleDone(c.nodes, id);
      if (title) nodes = updateNode(nodes, id, { title, links, url: undefined });
      const s = { ...prev, wfNodes: updateColNodes(prev.wfNodes ?? [], colId, nodes) };
      schedSave(s); return s;
    });
    if (nextTarget && nextTarget.id !== id) {
      isNewIdRef.current = null;
      editCursorHintRef.current = 0;
      setEditTitle(nextTarget.title); setEditUrl(nextTarget.url ?? ""); setEditLinks(nextTarget.links ?? []);
      setEditId(nextTarget.id); setEditColId(colId);
    }
  }, [wfCols, editTitle, editLinks, setSt, schedSave, editCursorHintRef]);

  // ── Multi-select callbacks ──

  const handleToggleSelect = useCallback((id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      selectedIdsRef.current = next;
      return next;
    });
  }, []);

  const handleClearSelection = useCallback(() => {
    shiftAnchorRef.current = null;
    shiftExtentRef.current = null;
    setSelectedIds(prev => {
      if (prev.size === 0) return prev;
      selectedIdsRef.current = new Set();
      return new Set();
    });
  }, []);

  const handleShiftNavigate = useCallback((id: string, colId: string, dir: 'up' | 'down') => {
    const col = wfCols.find(c => c.id === colId);
    if (!col) return;
    const flat = flatDFS(col.nodes);
    const curIdx = flat.findIndex(n => n.id === id);
    if (curIdx < 0) return;

    // Vždy začni čerstvě – tato funkce se volá pouze z editačního stavu
    // První stisk = vyber jen aktuální uzel, extent zůstane na něm
    // Každý další Shift+↓/↑ (přes globální handler) posune extent o 1
    shiftAnchorRef.current = { nodeId: id, colId };
    shiftExtentRef.current = { nodeId: id, colId };

    const newSel = new Set<string>([id]);
    setSelectedIds(newSel);
    selectedIdsRef.current = newSel;

    shiftHandledByTextareaRef.current = true;
    setEditId(null); setEditColId(null);
  }, [wfCols, setEditId, setEditColId]);

  // Volá se z textarea když !isEditing + prostá šipka nahoru/dolů — zruší výběr a obnoví editaci
  const handleArrowClearAndResume = useCallback((dir: 'up' | 'down') => {
    const anchor = shiftAnchorRef.current;
    const extent = shiftExtentRef.current;
    shiftAnchorRef.current = null;
    shiftExtentRef.current = null;
    setSelectedIds(new Set()); selectedIdsRef.current = new Set();
    const ref = dir === 'up' ? (anchor ?? extent) : (extent ?? anchor);
    if (!ref) return;
    const col = (wfRef.current ?? []).find(c => c.id === ref.colId);
    if (!col) return;
    const flat = flatDFS(col.nodes);
    const target = flat.find(n => n.id === ref.nodeId);
    if (!target) return;
    isNewIdRef.current = null;
    editCursorHintRef.current = 0;
    setEditTitle(target.title); setEditLinks(target.links ?? []);
    setEditId(target.id); setEditColId(ref.colId);
  }, [setEditId, setEditColId, setEditTitle, setEditLinks]);

  const dragSelectAnchorRef = useRef<{ nodeId: string; colId: string } | null>(null);
  const shiftAnchorRef = useRef<{ nodeId: string; colId: string } | null>(null);
  const shiftExtentRef = useRef<{ nodeId: string; colId: string } | null>(null);
  const shiftHandledByTextareaRef = useRef(false);

  const handleSetSelection = useCallback((ids: Set<string>) => {
    setSelectedIds(ids);
    selectedIdsRef.current = ids;
  }, []);

  // Vymazat anchor při puštění tlačítka
  useEffect(() => {
    const onUp = () => { dragSelectAnchorRef.current = null; };
    document.addEventListener('mouseup', onUp);
    return () => document.removeEventListener('mouseup', onUp);
  }, []);

  const startBandSelect = useCallback((startX: number, startY: number) => {
    const dr = wfBandRef.current;
    dr.pending = true; dr.active = false;
    dr.startX = startX; dr.startY = startY;
    const onMove = (ev: MouseEvent) => {
      if (ev.buttons === 0) { onUp(); return; }
      if (dr.pending) {
        if (Math.abs(ev.clientX - dr.startX) < 5 && Math.abs(ev.clientY - dr.startY) < 5) return;
        dr.pending = false; dr.active = true;
        ev.preventDefault();
        const empty = new Set<string>();
        setSelectedIds(empty); selectedIdsRef.current = empty;
      }
      if (!dr.active) return;
      const x1 = Math.min(ev.clientX, dr.startX), y1 = Math.min(ev.clientY, dr.startY);
      const x2 = Math.max(ev.clientX, dr.startX), y2 = Math.max(ev.clientY, dr.startY);
      const newSel = new Set<string>();
      document.querySelectorAll<HTMLElement>("[data-nodeid]").forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.left < x2 && r.right > x1 && r.top < y2 && r.bottom > y1) newSel.add(el.dataset.nodeid!);
      });
      setSelectedIds(newSel); selectedIdsRef.current = newSel;
    };
    const onUp = () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
      dr.pending = false; dr.active = false;
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  }, []);

  const onColBodyMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest(".wf-bullet, button, input, textarea, .wf-col-header")) return;

    const nodeEl = target.closest<HTMLElement>("[data-nodeid]");
    if (nodeEl) {
      // Klik na uzel — sleduj tažení; pokud vyjede z bounds uzlu, přepni na band-select
      const nodeRect = nodeEl.getBoundingClientRect();
      const startX = e.clientX, startY = e.clientY;
      let escaped = false;
      const cleanupEscape = () => {
        document.removeEventListener("mousemove", onEscapeMove);
        document.removeEventListener("mouseup", onEscapeUp);
      };
      const onEscapeMove = (ev: MouseEvent) => {
        if (escaped) return;
        if (ev.clientY < nodeRect.top || ev.clientY > nodeRect.bottom) {
          escaped = true;
          cleanupEscape();
          // Deaktivuj editaci (bez explicitního uložení — blur handler to zvládne)
          setEditId(null); setEditColId(null);
          isNewIdRef.current = null;
          startBandSelect(startX, startY);
        }
      };
      const onEscapeUp = () => { cleanupEscape(); };
      document.addEventListener("mousemove", onEscapeMove);
      document.addEventListener("mouseup", onEscapeUp);
      return;
    }

    e.stopPropagation();
    startBandSelect(e.clientX, e.clientY);
  }, [startBandSelect]);

  const handleMultiDelete = useCallback(() => {
    const ids = selectedIdsRef.current;
    if (ids.size === 0) return;
    setSt(prev => {
      const s = { ...prev, wfNodes: (prev.wfNodes ?? []).map(c => ({ ...c, nodes: removeNodeSet(c.nodes, ids) })) };
      schedSave(s); return s;
    });
    if (editIdRef.current && ids.has(editIdRef.current)) { setEditId(null); setEditColId(null); }
    setSelectedIds(new Set()); selectedIdsRef.current = new Set();
  }, [setSt, schedSave]);

  const handleCopy = useCallback(() => {
    const ids = selectedIdsRef.current;
    if (ids.size === 0) return;
    setClipboard(topLevelSelectedFromCols(wfRef.current ?? [], ids));
  }, []);

  const handlePaste = useCallback(() => {
    const cb = wfClipboardRef.current;
    if (cb.length === 0) return;
    // Přednost: 1) editovaný sloupec, 2) sloupec vybraných uzlů, 3) první sloupec
    let targetColId: string | undefined = editColId ?? undefined;
    if (!targetColId && selectedIdsRef.current.size > 0) {
      const cols = wfRef.current ?? [];
      for (const col of cols) {
        if (flatDFS(col.nodes).some(n => selectedIdsRef.current.has(n.id))) {
          targetColId = col.id; break;
        }
      }
    }
    targetColId = targetColId ?? (wfRef.current ?? [])[0]?.id;
    if (!targetColId) return;
    const toInsert = cb.map(cloneNodeDeep);
    setSt(prev => {
      const s = { ...prev, wfNodes: (prev.wfNodes ?? []).map(c =>
        c.id === targetColId ? { ...c, nodes: [...c.nodes, ...toInsert] } : c
      )};
      schedSave(s); return s;
    });
    // clipboard zůstane — lze vkládat opakovaně
  }, [editColId, setSt, schedSave]);

  const handlePasteAfter = useCallback((afterNodeId: string, targetColId: string) => {
    const cb = wfClipboardRef.current;
    if (cb.length === 0) return;
    const toInsert = cb.map(cloneNodeDeep);
    setSt(prev => {
      const newCols = (prev.wfNodes ?? []).map(c => {
        if (c.id !== targetColId) return c;
        return { ...c, nodes: insertAllAfter(c.nodes, afterNodeId, toInsert) };
      });
      const s = { ...prev, wfNodes: newCols };
      schedSave(s); return s;
    });
  }, [setSt, schedSave]);

  const clipboardIsStructural = React.useMemo(() => {
    const cb = st.wfClipboard ?? [];
    return cb.length > 1 || cb.some(n => n.children.length > 0);
  }, [st.wfClipboard]);

  // Synchronizuj refs s callbacky
  useEffect(() => { multiDeleteRef.current = handleMultiDelete; }, [handleMultiDelete]);
  useEffect(() => { pasteClipboardRef.current = handlePaste; }, [handlePaste]);


  const handleSetFocus = useCallback((colId: string, focusId: string | null) => {
    // Zjisti cílový uzel pro kurzor PŘED state updatem
    const cols = wfRef.current ?? [];
    const col = cols.find(c => c.id === colId);
    let cursorNodeId: string | null = null;
    if (focusId && col) {
      // Zoom-in: kurzor na fokusovaný uzel (jeho header)
      cursorNodeId = focusId;
    } else if (!focusId && col?.focusId) {
      // Zoom-out: kurzor na uzel, ze kterého jsme odskočili
      cursorNodeId = col.focusId;
    }
    setSt(s => {
      const next = { ...s, wfNodes: (s.wfNodes ?? []).map(c =>
        c.id === colId ? { ...c, focusId: focusId ?? undefined } : c
      )};
      schedSave(next); return next;
    });
    // Nastav kurzor na cílový uzel
    if (cursorNodeId) {
      const node = col ? findNode(col.nodes, cursorNodeId) : null;
      if (node) {
        editCursorHintRef.current = 0;
        setEditTitle(node.title); setEditUrl(node.url ?? ""); setEditLinks(node.links ?? []);
        setEditId(node.id); setEditColId(colId);
      }
    }
  }, [setSt, schedSave]);
  useEffect(() => { handleSetFocusRef.current = handleSetFocus; }, [handleSetFocus]);

  const saveMmColColor = useCallback((colId: string, color: string) => {
    setSt(prev => {
      const wfCols = (prev.wfNodes ?? []).map(c => c.id === colId ? { ...c, color } : c);
      const next = { ...prev, wfNodes: wfCols };
      schedSave(next); return next;
    });
    setFloatMmColorPicker(null);
  }, [setSt, schedSave]);

  const handleAddRoot = useCallback((colId: string) => {
    const node: WfNode = { id: genId(), title: "", children: [], collapsed: false };
    setSt(prev => {
      const col = (prev.wfNodes ?? []).find(c => c.id === colId);
      if (!col) return prev;
      const s = { ...prev, wfNodes: updateColNodes(prev.wfNodes ?? [], colId, [node, ...col.nodes]) };
      schedSave(s); return s;
    });
    isNewIdRef.current = node.id;
    setEditTitle(""); setEditUrl(""); setEditLinks([]); setEditId(node.id); setEditColId(colId);
  }, [setSt, schedSave]);

  // ── Canvas pan ──

  const viewportRef = useRef<HTMLDivElement>(null);
  const panRef = useRef<{ active: boolean; startX: number; scrollStart: number }>({ active: false, startX: 0, scrollStart: 0 });

  const onBoardContextMenu = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest(".wf-col-wrap")) return;
    e.preventDefault();
    if (wfCols.length < MAX_COLS) handleAddCol();
  }, [wfCols.length, handleAddCol]);

  const onBoardMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest(".wf-col-wrap")) return;
    e.preventDefault(); // zabrání nativnímu drag (červený zákaz)
    const vp = viewportRef.current;
    if (!vp) return;
    panRef.current = { active: true, startX: e.clientX, scrollStart: vp.scrollLeft };
    vp.style.cursor = "grabbing";
    const onMove = (ev: MouseEvent) => {
      if (!panRef.current.active) return;
      vp.scrollLeft = panRef.current.scrollStart - (ev.clientX - panRef.current.startX);
    };
    const onUp = () => {
      panRef.current.active = false;
      vp.style.cursor = "";
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  }, []);

  // ── Render ──

  if (showChangelog) {
    return (
      <div style={{ height:"100%", overflowY:"auto", padding:"28px 28px 60px" }}>
        <WorkflowyChangelog onClose={() => onChangelogClose?.()} />
      </div>
    );
  }

  return (
    <div className="wf-viewport" ref={viewportRef} onMouseDown={onBoardMouseDown} onContextMenu={onBoardContextMenu} onDragStart={e => e.preventDefault()}>
      <div className="wf-board">

        {wfCols.map(col => {
          const colFocusPath = col.focusId ? findPath(col.nodes, col.focusId) : null;
          return (
          <div key={col.id} className="wf-col-wrap" data-wfcolid={col.id}>
            {/* Drobečková navigace — nad panelem */}
            {colFocusPath && (
              <div className="wf-breadcrumb">
                <span className="wf-bc-home" onClick={() => { _zoomInProgress = true; handleSetFocus(col.id, null); requestAnimationFrame(() => { _zoomInProgress = false; }); }} title="Zpět na celý strom">⌂</span>
                {colFocusPath.map((node, i) => (
                  <span key={node.id} style={{ display:"flex", alignItems:"center", gap:2 }}>
                    <span style={{ opacity:.35, fontSize:".68rem" }}>›</span>
                    {i < colFocusPath.length - 1 ? (
                      <span className="wf-bc-item" onClick={() => { _zoomInProgress = true; handleSetFocus(col.id, node.id); requestAnimationFrame(() => { _zoomInProgress = false; }); }}>{node.title || "(bez názvu)"}</span>
                    ) : (
                      <span className="wf-bc-current">{node.title || "(bez názvu)"}</span>
                    )}
                  </span>
                ))}
              </div>
            )}
            <div className="wf-col"
              style={col.color ? { border: `1px solid ${col.color}88`, boxShadow: `0 2px 18px ${col.color}35` } : undefined}>

              {/* Header — drag na mousedown */}
              <div className="wf-col-header" onMouseDown={e => onMmColHeaderMouseDown(e, col.id)}
                onContextMenu={e => { e.preventDefault(); e.stopPropagation(); const rect = (e.currentTarget as HTMLElement).getBoundingClientRect(); setFloatMmColorPicker({ colId: col.id, x: rect.left, y: rect.bottom + 4 }); }}
                style={col.color ? { background: `${col.color}40`, borderBottom: `1px solid ${col.color}88`, borderTop: `3px solid ${col.color}cc` } : undefined}>
                <span style={{ fontSize:".78rem", color:"var(--text-dim)", flexShrink:0 }}>⠿</span>
                {colRenameId === col.id ? (
                  <input
                    ref={colRenameInputRef}
                    className="wf-col-title-input"
                    value={colRenameVal}
                    onChange={e => { setColRenameVal(e.target.value); colRenameValRef.current = e.target.value; }}
                    onKeyDown={e => {
                      if (e.key === "Escape") { setColRenameId(null); }
                      if (e.key === "Enter")  { e.preventDefault(); handleColRenameCommit(); handleAddRoot(col.id); }
                      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
                        const inp = e.target as HTMLInputElement;
                        if (inp.selectionStart === inp.value.length) {
                          e.preventDefault();
                          const zr = col.focusId ? findNode(col.nodes, col.focusId) : null;
                          const flat = zr ? [zr, ...flatDFS(zr.children)] : flatDFS(col.nodes);
                          if (flat.length > 0) {
                            handleColRenameCommit();
                            const first = flat[0];
                            editCursorHintRef.current = 0;
                            setTimeout(() => { setEditTitle(first.title); setEditUrl(first.url ?? ""); setEditLinks(first.links ?? []); setEditId(first.id); setEditColId(col.id); }, 0);
                          }
                        }
                      }
                      if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
                        const inp = e.target as HTMLInputElement;
                        if (inp.selectionStart === 0) {
                          e.preventDefault();
                          const colIdx = wfCols.findIndex(c => c.id === col.id);
                          if (colIdx > 0) {
                            const prevCol = wfCols[colIdx - 1];
                            const prevZr = prevCol.focusId ? findNode(prevCol.nodes, prevCol.focusId) : null;
                            const prevFlat = prevZr ? [prevZr, ...flatDFS(prevZr.children)] : flatDFS(prevCol.nodes);
                            handleColRenameCommit();
                            if (prevFlat.length > 0) {
                              const last = prevFlat[prevFlat.length - 1];
                              editCursorHintRef.current = last.title.length;
                              setTimeout(() => { setEditTitle(last.title); setEditUrl(last.url ?? ""); setEditLinks(last.links ?? []); setEditId(last.id); setEditColId(prevCol.id); }, 0);
                            } else {
                              setTimeout(() => { setColRenameId(prevCol.id); setColRenameVal(prevCol.title); }, 0);
                            }
                          }
                        }
                      }
                    }}
                    onBlur={handleColRenameCommit}
                    onMouseDown={e => e.stopPropagation()}
                  />
                ) : (
                  <span className="wf-col-title"
                    onMouseDown={e => {
                      e.stopPropagation();
                      if (e.button === 0) {
                        const range = document.caretRangeFromPoint
                          ? document.caretRangeFromPoint(e.clientX, e.clientY)
                          : (document as any).caretPositionFromPoint?.(e.clientX, e.clientY);
                        colRenameCaretRef.current = range
                          ? ("startOffset" in range ? range.startOffset : (range as any).offset ?? null)
                          : null;
                      }
                    }}
                    onClick={e => { e.stopPropagation(); handleColRenameStart(col, e); }}
                    style={{ cursor:"text" }}>
                    {col.title}
                  </span>
                )}
                <button className={`wf-col-filter${col.hideCompleted ? " wf-col-filter-active" : ""}`}
                  onClick={() => handleToggleCompleted(col.id)}
                  title={col.hideCompleted ? "Hotové skryty" : "Zobrazit vše"}
                  onMouseDown={e => e.stopPropagation()}
                  style={{ color: col.hideCompleted ? "var(--text-dim)" : "#4ade80" }}>
                  ✓
                </button>
                <button className="wf-col-del" onClick={() => handleDeleteCol(col.id)}
                  title="Smazat mapu" onMouseDown={e => e.stopPropagation()}>🗑</button>
              </div>

              {/* Body */}
              <div className="wf-col-body" onMouseDown={onColBodyMouseDown}>
                {col.focusId && findNode(col.nodes, col.focusId) ? (() => {
                  /* ── Zoom view ── */
                  const fn = findNode(col.nodes, col.focusId)!;
                  return (
                    <>
                      {/* Zaměřený uzel — plnohodnotný NodeRow s oddělovací linkou */}
                      <div style={{ borderBottom:"1px solid rgba(255,255,255,.07)", marginBottom:4, paddingBottom:2 }}>
                        <NodeRow key={fn.id} node={fn} depth={0}
                          editId={editId} editTitle={editTitle} editUrl={editUrl} editLinks={editLinks}
                          setEditTitle={setEditTitle} setEditUrl={setEditUrl} setEditLinks={setEditLinks}
                          startEdit={startEdit} editCursorHintRef={editCursorHintRef} colId={col.id}
                          onSave={handleSave} onSaveAndNext={handleSaveAndNext} onSaveAndPrev={handleSaveAndPrev} onCancel={handleCancel}
                          onDelete={handleDelete} onDeleteAndPrev={handleDeleteAndPrev} onDeleteAndNext={handleDeleteAndNext} onMergeWithNext={handleMergeWithNext} onMergeWithPrev={handleMergeWithPrev}
                          onNavigatePrev={handleNavigatePrev} onNavigateNext={handleNavigateNext}
                          onAddChild={handleAddChild} onToggle={handleToggle} onToggleDone={handleToggleDone}
                          onIndent={handleIndent} onOutdent={handleOutdent}
                          wfDragId={wfDragId} wfDrop={wfDrop}
                          onBulletMouseDown={onBulletMouseDown}
                          selectedIds={selectedIds} onToggleSelect={handleToggleSelect} clearSelection={handleClearSelection}
                          dragSelectAnchorRef={dragSelectAnchorRef} onSetSelection={handleSetSelection}
                          onShiftNavigate={handleShiftNavigate}
                          onArrowClearAndResume={handleArrowClearAndResume}
                          onPaste={handlePaste} onPasteAfter={handlePasteAfter}
                          hasClipboard={(st.wfClipboard ?? []).length > 0} clipboardIsStructural={clipboardIsStructural}
                          onLiveUpdate={handleLiveUpdate} filter={col.hideCompleted} />
                      </div>
                      {wfDrop?.type === "before" && wfDrop?.colId === col.id && wfDrop?.beforeId === null && (
                        <div style={{ height:2, background:"#38bdf8", borderRadius:2, margin:"2px 0 2px 27px", pointerEvents:"none" }} />
                      )}
                    </>
                  );
                })() : (
                  /* ── Normální view ── */
                  col.nodes.length === 0 && editColId !== col.id ? (
                    <div style={{ marginBottom:1 }}>
                      <div onClick={() => handleAddRoot(col.id)}
                        style={{ display:"flex", alignItems:"flex-start", minHeight:26, gap:2,
                          cursor:"pointer", opacity:.4, transition:"opacity .15s",
                          borderLeft:"2px solid transparent" }}
                        onMouseEnter={e => (e.currentTarget.style.opacity = "1")}
                        onMouseLeave={e => (e.currentTarget.style.opacity = ".4")}>
                        <span style={{ width:16, flexShrink:0, marginTop:4 }} />
                        <span className="wf-bullet" style={{ pointerEvents:"none", marginTop:4, flexShrink:0 }}>●</span>
                        <span style={{ flex:1, fontSize:".85rem", lineHeight:1.5, color:"var(--text-dim)", userSelect:"none", display:"block", fontFamily:"inherit" }}>Nová položka</span>
                      </div>
                    </div>
                  ) : (
                    <>
                      {filterCompleted(col.nodes, col.hideCompleted).map(node => (
                        <NodeRow key={node.id} node={node} depth={0}
                          editId={editId} editTitle={editTitle} editUrl={editUrl} editLinks={editLinks}
                          setEditTitle={setEditTitle} setEditUrl={setEditUrl} setEditLinks={setEditLinks}
                          startEdit={startEdit} editCursorHintRef={editCursorHintRef} colId={col.id}
                          onSave={handleSave} onSaveAndNext={handleSaveAndNext} onSaveAndPrev={handleSaveAndPrev} onCancel={handleCancel}
                          onDelete={handleDelete} onDeleteAndPrev={handleDeleteAndPrev} onDeleteAndNext={handleDeleteAndNext} onMergeWithNext={handleMergeWithNext} onMergeWithPrev={handleMergeWithPrev}
                          onNavigatePrev={handleNavigatePrev} onNavigateNext={handleNavigateNext}
                          onAddChild={handleAddChild} onToggle={handleToggle} onToggleDone={handleToggleDone}
                          onIndent={handleIndent} onOutdent={handleOutdent}
                          wfDragId={wfDragId} wfDrop={wfDrop}
                          onBulletMouseDown={onBulletMouseDown}
                          selectedIds={selectedIds} onToggleSelect={handleToggleSelect} clearSelection={handleClearSelection}
                          dragSelectAnchorRef={dragSelectAnchorRef} onSetSelection={handleSetSelection}
                          onShiftNavigate={handleShiftNavigate}
                          onArrowClearAndResume={handleArrowClearAndResume}
                          onPaste={handlePaste} onPasteAfter={handlePasteAfter}
                          hasClipboard={(st.wfClipboard ?? []).length > 0} clipboardIsStructural={clipboardIsStructural}
                          onLiveUpdate={handleLiveUpdate} filter={col.hideCompleted} />
                      ))}
                      {wfDrop?.type === "before" && wfDrop?.colId === col.id && wfDrop?.beforeId === null && (
                        <div style={{ height:2, background:"#38bdf8", borderRadius:2, margin:"2px 0 2px 27px", pointerEvents:"none" }} />
                      )}
                    </>
                  )
                )}
              </div>
            </div>
          </div>
          );
        })}

        {wfCols.length === 0 && (
          <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column",
            alignItems:"center", justifyContent:"center", pointerEvents:"none",
            color:"var(--text-dim)", fontSize:".82rem", textAlign:"center", gap:6 }}>
            <div>Pravý klik na prázdnou plochu → přidat novou mapu.</div>
          </div>
        )}

      </div>


      {floatMmColorPicker && (() => {
        const currentColor = (st.wfNodes ?? []).find(c => c.id === floatMmColorPicker.colId)?.color;
        const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
        const vh = typeof window !== "undefined" ? window.innerHeight : 800;
        const pw = 186, ph = 80;
        const left = Math.min(floatMmColorPicker.x, vw - pw - 8);
        const top  = Math.min(floatMmColorPicker.y, vh - ph - 8);
        return (
          <>
            <div style={{ position:"fixed", inset:0, zIndex:9998 }} onClick={() => setFloatMmColorPicker(null)} onContextMenu={e => { e.preventDefault(); setFloatMmColorPicker(null); }} />
            <div onClick={e => e.stopPropagation()} style={{ position:"fixed", left, top, zIndex:9999, background:"var(--surface2)", border:"1px solid var(--border)", borderRadius:10, padding:10, boxShadow:"0 8px 32px rgba(0,0,0,.5)" }}>
              <div style={{ fontSize:".55rem", color:"var(--text-dim)", fontFamily:"'Space Mono',monospace", textTransform:"uppercase", letterSpacing:".08em", marginBottom:6 }}>Barva panelu</div>
              <div style={{ display:"grid", gridTemplateColumns:"repeat(6, 24px)", gap:6 }}>
                {PANEL_COLORS.map(c => (
                  <div key={c}
                    onMouseDown={e => { e.preventDefault(); saveMmColColor(floatMmColorPicker.colId, c); }}
                    style={{ width:24, height:24, borderRadius:"50%", background:c, cursor:"pointer", flexShrink:0,
                      border: c === currentColor ? "2px solid var(--text)" : "2px solid transparent",
                      boxShadow: c === currentColor ? `0 0 0 1px ${c}` : "none",
                      transition:"transform .1s" }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform="scale(1.2)"; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform="scale(1)"; }}
                  />
                ))}
              </div>
            </div>
          </>
        );
      })()}

    </div>
  );
}
