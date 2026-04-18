import React, { useState, useCallback, useEffect } from 'react';
import {
  DndContext,
  closestCenter,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  useDroppable,
  DragOverlay,
  defaultDropAnimationSideEffects,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { v4 as uuidv4 } from 'uuid';
import { Monitor, Tablet, Smartphone, Download, Trash, Plus, Settings, Layers, Code, Play, Bookmark, Search, Undo2, Redo2, ArrowUp, ArrowDown, Move, Maximize, RotateCw } from 'lucide-react';
import { ComponentInstance, ComponentType, ViewportType, LibraryComponent } from './types';
import { COMPONENT_PALETTE, DEFAULT_PROPS } from './constants';
import { PaletteItem } from './components/PaletteItem';
import { LibraryItem } from './components/LibraryItem';
import { SortableComponent } from './components/SortableComponent';
import { ComponentRenderer } from './components/ComponentRenderer';
import { cn } from './lib/utils';

import { Tooltip } from './components/Tooltip';

const VIEWPORTS: ViewportType[] = [
  { name: 'Desktop', width: '100%', icon: 'Monitor' },
  { name: 'Tablet', width: '768px', icon: 'Tablet' },
  { name: 'Mobile', width: '375px', icon: 'Smartphone' },
];

export default function App() {
  const [history, setHistory] = useState<{
    past: ComponentInstance[][];
    present: ComponentInstance[];
    future: ComponentInstance[][];
  }>({
    past: [],
    present: [],
    future: [],
  });

  const components = history.present;

  const updateComponents = useCallback((newPresent: ComponentInstance[] | ((prev: ComponentInstance[]) => ComponentInstance[])) => {
    setHistory(prev => {
      const resolvedNext = typeof newPresent === 'function' ? newPresent(prev.present) : newPresent;
      if (JSON.stringify(resolvedNext) === JSON.stringify(prev.present)) return prev;
      
      // Limit history size to 50 steps
      const newPast = [...prev.past, prev.present].slice(-50);
      
      return {
        past: newPast,
        present: resolvedNext,
        future: [],
      };
    });
  }, []);

  const undo = useCallback(() => {
    setHistory(prev => {
      if (prev.past.length === 0) return prev;
      const previous = prev.past[prev.past.length - 1];
      const newPast = prev.past.slice(0, prev.past.length - 1);
      return {
        past: newPast,
        present: previous,
        future: [prev.present, ...prev.future],
      };
    });
  }, []);

  const redo = useCallback(() => {
    setHistory(prev => {
      if (prev.future.length === 0) return prev;
      const next = prev.future[0];
      const newFuture = prev.future.slice(1);
      return {
        past: [...prev.past, prev.present],
        present: next,
        future: newFuture,
      };
    });
  }, []);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [viewport, setViewport] = useState<ViewportType>(VIEWPORTS[0]);
  const [activePaletteItem, setActivePaletteItem] = useState<ComponentType | null>(null);
  const [library, setLibrary] = useState<LibraryComponent[]>([]);
  const [activeTab, setActiveTab] = useState<'palette' | 'library'>('palette');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showJson, setShowJson] = useState(false);
  const [isPreview, setIsPreview] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Persistence: Load library from localStorage
  useEffect(() => {
    const savedLibrary = localStorage.getItem('nexus_component_library');
    if (savedLibrary) {
      try {
        setLibrary(JSON.parse(savedLibrary));
      } catch (e) {
        console.error('Failed to parse library', e);
      }
    }
  }, []);

  // Persistence: Save library to localStorage
  useEffect(() => {
    localStorage.setItem('nexus_component_library', JSON.stringify(library));
  }, [library]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isPreview) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo, isPreview]);

  const { setNodeRef: setCanvasRef } = useDroppable({
    id: 'canvas',
  });

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 3,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const selectedComponent = components.find((c) => c.id === selectedId);
  const activeComponent = components.find((c) => c.id === activeId);

  const handleDragStart = (event: any) => {
    const { active } = event;
    setActiveId(active.id);
    if (active.data.current?.isPalette) {
      setActivePaletteItem(active.data.current.type);
    }
  };

  const handleDragEnd = (event: any) => {
    const { active, over } = event;
    setActivePaletteItem(null);
    setActiveId(null);

    if (!over) return;

    // Case 1: Dragging from palette or library to canvas
    if (active.data.current?.isPalette) {
      const type = active.data.current.type as ComponentType;
      const props = active.data.current.isLibrary 
        ? active.data.current.props 
        : { ...DEFAULT_PROPS[type] };

      const newComponent: ComponentInstance = {
        id: uuidv4(),
        type,
        props,
      };

      // If dropped over a specific component, insert at that position
      if (over.id !== 'canvas') {
        const overIndex = components.findIndex((c) => c.id === over.id);
        if (overIndex !== -1) {
          updateComponents((prev) => {
            const next = [...prev];
            // Split detection: drop in upper half or lower half
            // For now, simple insert before
            next.splice(overIndex, 0, newComponent);
            return next;
          });
          setSelectedId(newComponent.id);
          return;
        }
      }

      // Default: append to end if dropped on canvas root or failed to find index
      updateComponents((prev) => [...prev, newComponent]);
      setSelectedId(newComponent.id);
      return;
    }

    // Case 2: Reordering existing components
    if (active.id !== over.id && over.id !== 'canvas') {
      updateComponents((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over.id);
        if (oldIndex !== -1 && newIndex !== -1) {
          return arrayMove(items, oldIndex, newIndex);
        }
        return items;
      });
    }
  };

  const updateProp = (key: string, value: any) => {
    if (!selectedId) return;
    updateComponents((prev) =>
      prev.map((c) =>
        c.id === selectedId
          ? { ...c, props: { ...c.props, [key]: value } }
          : c
      )
    );
  };

  const removeComponent = (id: string) => {
    updateComponents((prev) => prev.filter((c) => c.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const addComponent = (type: ComponentType, props?: any) => {
    const newComponent: ComponentInstance = {
      id: uuidv4(),
      type,
      props: props || { ...DEFAULT_PROPS[type] },
    };
    updateComponents((prev) => [...prev, newComponent]);
    setSelectedId(newComponent.id);
  };

  const saveToLibrary = (component: ComponentInstance) => {
    const name = prompt('Enter a name for this template:', `${component.type} - Saved`);
    if (!name) return;

    const newLibraryItem: LibraryComponent = {
      id: uuidv4(),
      name,
      type: component.type,
      props: JSON.parse(JSON.stringify(component.props)), // Deep clone
      savedAt: Date.now(),
    };

    setLibrary(prev => [newLibraryItem, ...prev]);
    setActiveTab('library');
  };

  const removeFromLibrary = (id: string) => {
    setLibrary(prev => prev.filter(item => item.id !== id));
  };

  const duplicateComponent = (id: string) => {
    const component = components.find(c => c.id === id);
    if (!component) return;
    
    const newComponent = {
      ...JSON.parse(JSON.stringify(component)),
      id: uuidv4()
    };
    
    const index = components.findIndex(c => c.id === id);
    updateComponents(prev => {
      const next = [...prev];
      next.splice(index + 1, 0, newComponent);
      return next;
    });
    setSelectedId(newComponent.id);
  };

  const filteredPalette = COMPONENT_PALETTE.filter(item => 
    item.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredLibrary = library.filter(item =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const exportJson = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({ components }, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href",     dataStr);
    downloadAnchorNode.setAttribute("download", "nexus-page-design.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex flex-col h-screen overflow-hidden bg-canvas">
        {/* Top Banner / Navbar */}
        <header className="h-14 border-b border-line bg-canvas flex items-center justify-between px-6 z-50">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-ink rounded-full flex items-center justify-center">
                <span className="text-canvas text-xs font-black">N</span>
              </div>
              <h1 className="font-black uppercase tracking-tighter text-sm">Nexus.Builder</h1>
            </div>
            <div className="h-4 w-[1px] bg-line mx-2" />
            <nav className="flex items-center gap-1">
              {VIEWPORTS.map((v) => (
                <Tooltip key={v.name} content={`Switch to ${v.name} View`}>
                  <button
                    onClick={() => setViewport(v)}
                    className={cn(
                      "p-2 transition-colors",
                      viewport.name === v.name ? "text-ink bg-line/10" : "text-ink/40 hover:text-ink"
                    )}
                  >
                    {v.name === 'Desktop' && <Monitor size={16} />}
                    {v.name === 'Tablet' && <Tablet size={16} />}
                    {v.name === 'Mobile' && <Smartphone size={16} />}
                  </button>
                </Tooltip>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1 border-r border-line pr-4 mr-2">
              <Tooltip content="Undo action (Cmd+Z)">
                <button
                  onClick={undo}
                  disabled={history.past.length === 0}
                  className={cn(
                    "p-2 rounded-sm transition-all hover:bg-line/10",
                    history.past.length === 0 ? "opacity-20 cursor-not-allowed" : "text-ink"
                  )}
                >
                  <Undo2 size={16} />
                </button>
              </Tooltip>
              <Tooltip content="Redo action (Cmd+Shift+Z)">
                <button
                  onClick={redo}
                  disabled={history.future.length === 0}
                  className={cn(
                    "p-2 rounded-sm transition-all hover:bg-line/10",
                    history.future.length === 0 ? "opacity-20 cursor-not-allowed" : "text-ink"
                  )}
                >
                  <Redo2 size={16} />
                </button>
              </Tooltip>
            </div>
            <Tooltip content={isPreview ? "Exit Preview" : "Enter Interactive Preview"}>
              <button 
                onClick={() => setIsPreview(!isPreview)}
                className={cn(
                  "nexus-button",
                  isPreview ? "bg-blue-500 text-white border-blue-500" : "nexus-button-secondary"
                )}
              >
                <Play size={14} className={isPreview ? "fill-current" : ""} />
                {isPreview ? 'Back to Editor' : 'Preview'}
              </button>
            </Tooltip>
            {!isPreview && (
              <Tooltip content="Toggle Serialized Source">
                <button 
                  onClick={() => setShowJson(!showJson)}
                  className="nexus-button-secondary"
                >
                  <Code size={14} />
                  {showJson ? 'Back to Editor' : 'View JSON'}
                </button>
              </Tooltip>
            )}
            <Tooltip content="Download Design File">
              <button 
                onClick={exportJson}
                className="nexus-button-primary"
              >
                <Download size={14} />
                Export
              </button>
            </Tooltip>
          </div>
        </header>

        <div className="flex-1 flex overflow-hidden">
          {/* Left Sidebar: Components Palette & Library */}
          {!isPreview && (
            <aside className="w-72 border-r border-line bg-canvas flex flex-col z-40">
              <div className="flex border-b border-line">
                <Tooltip content="Component Blocks Palette">
                  <button 
                    onClick={() => setActiveTab('palette')}
                    className={cn(
                      "flex-1 p-3 flex flex-col items-center gap-1 transition-all border-r border-line",
                      activeTab === 'palette' ? "bg-surface border-b-2 border-b-ink" : "opacity-40 hover:opacity-100"
                    )}
                  >
                    <Layers size={14} />
                    <span className="label-caps">Blocks</span>
                  </button>
                </Tooltip>
                <Tooltip content="Saved Templates Library">
                  <button 
                    onClick={() => setActiveTab('library')}
                    className={cn(
                      "flex-1 p-3 flex flex-col items-center gap-1 transition-all",
                      activeTab === 'library' ? "bg-surface border-b-2 border-b-ink" : "opacity-40 hover:opacity-100"
                    )}
                  >
                    <Bookmark size={14} />
                    <span className="label-caps">Library</span>
                  </button>
                </Tooltip>
              </div>

              <div className="px-4 py-3 border-b border-line bg-surface/30">
                <div className="relative flex items-center">
                  <Search size={12} className="absolute left-3 text-ink/30" />
                  <input 
                    type="text"
                    placeholder={`Filter ${activeTab}...`}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-white/50 label-caps pl-8 pr-8 py-2 border transition-all placeholder:text-muted focus:bg-white"
                  />
                  {searchTerm && (
                    <Tooltip content="Clear Search">
                      <button 
                        onClick={() => setSearchTerm('')}
                        className="absolute right-3 text-ink/30 hover:text-ink transition-colors"
                      >
                        <Trash size={10} />
                      </button>
                    </Tooltip>
                  )}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                {activeTab === 'palette' ? (
                  <div className="grid grid-cols-1 gap-1">
                    {filteredPalette.length > 0 ? (
                      filteredPalette.map((item) => (
                        <PaletteItem key={item.type} {...item} onAdd={() => addComponent(item.type as ComponentType)} />
                      ))
                    ) : (
                      <div className="py-12 text-center opacity-20 text-[10px] font-black uppercase tracking-widest">
                        No blocks found
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col gap-1">
                    {library.length === 0 ? (
                      <div className="py-12 text-center opacity-20 flex flex-col items-center gap-4">
                        <Bookmark size={24} />
                        <div className="text-[10px] font-black uppercase tracking-widest leading-tight">
                          Your saved templates<br/>will appear here
                        </div>
                      </div>
                    ) : filteredLibrary.length > 0 ? (
                      filteredLibrary.map((item) => (
                        <LibraryItem 
                          key={item.id} 
                          item={item} 
                          onAdd={() => addComponent(item.type, item.props)}
                          onRemove={removeFromLibrary}
                        />
                      ))
                    ) : (
                      <div className="py-12 text-center opacity-20 text-[10px] font-black uppercase tracking-widest">
                        No items found in library
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="p-4 border-t border-line">
                 <div className="text-[9px] font-mono text-ink/40 uppercase leading-tight">
                   Nexus Engine v1.0.4<br/>
                   {library.length} items in library
                 </div>
              </div>
            </aside>
          )}

          {/* Main Canvas Area */}
          <main className={cn(
            "flex-1 overflow-y-auto custom-scrollbar relative transition-colors duration-500",
            isPreview ? "bg-white p-0" : "bg-stone-300 p-8"
          )}>
            <div 
              ref={setCanvasRef}
              className={cn(
                "mx-auto transition-all duration-500 overflow-x-hidden",
                isPreview ? "bg-white shadow-none" : "bg-white shadow-2xl min-h-[120vh]"
              )}
              style={{ width: viewport.width, maxWidth: '100%' }}
              onClick={() => !isPreview && setSelectedId(null)}
            >
              <SortableContext items={components.map(c => c.id)} strategy={verticalListSortingStrategy} disabled={isPreview}>
                {components.length === 0 ? (
                  <div className="h-[120vh] flex flex-col items-center justify-center p-12 text-center text-ink/10">
                    <Plus size={32} className="mb-6 opacity-20" />
                    <h2 className="text-2xl font-black uppercase tracking-tighter">Start dragging blocks here</h2>
                    <p className="text-xs font-mono uppercase mt-2 tracking-widest">Build your vision from the library on the left</p>
                  </div>
                ) : (
                  components.map((c) => (
                    <SortableComponent 
                      key={c.id} 
                      component={c} 
                      isSelected={!isPreview && selectedId === c.id}
                      onSelect={(id) => !isPreview && setSelectedId(id)}
                      onRemove={(id) => !isPreview && removeComponent(id)}
                      onDuplicate={duplicateComponent}
                      onSaveToLibrary={saveToLibrary}
                    />
                  ))
                )}
              </SortableContext>
            </div>

            {/* JSON Overlay */}
            {showJson && (
              <div className="absolute inset-0 z-50 bg-ink p-8 flex flex-col gap-4 text-canvas overflow-hidden">
                <div className="flex justify-between items-center text-canvas border-b border-white/10 pb-4">
                  <h2 className="text-xs font-black uppercase tracking-widest">Serialized Page State (JSON)</h2>
                  <button onClick={() => setShowJson(false)} className="text-[10px] font-black uppercase tracking-widest hover:opacity-50">Close [ESC]</button>
                </div>
                <pre className="flex-1 overflow-auto text-green-400 font-mono text-xs bg-black/40 p-6 border border-white/10 leading-relaxed custom-scrollbar max-h-full">
                  {JSON.stringify({ components }, null, 2)}
                </pre>
              </div>
            )}
          </main>

          {/* Right Sidebar: Properties */}
          {!isPreview && (
            <aside className="w-80 border-l border-line bg-canvas flex flex-col z-40">
              <Tooltip content="Component Properties and Settings">
                <div className="p-4 border-b border-line flex items-center gap-2 cursor-help">
                  <Settings size={14} className="opacity-50" />
                  <span className="text-[10px] font-black uppercase tracking-widest opacity-50">Property Inspector</span>
                </div>
              </Tooltip>
              
              <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                {selectedComponent ? (
                  <div className="flex flex-col gap-8">
                    <div>
                      <div className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-1">Entity ID</div>
                      <div className="text-[10px] font-mono uppercase bg-line/5 p-2 border border-line">{selectedId}</div>
                    </div>

                    {/* Navbar Specific */}
                    {selectedComponent.type === 'navbar' && (
                      <>
                         <SelectInput 
                            label="Layout Variant" 
                            value={selectedComponent.props.variant} 
                            options={['default', 'centered', 'minimal']} 
                            onChange={(v) => updateProp('variant', v)} 
                          />
                         <PropInput label="Brand Name" value={selectedComponent.props.brand} onChange={(v) => updateProp('brand', v)} />
                         <ColorInput label="Background" value={selectedComponent.props.backgroundColor} onChange={(v) => updateProp('backgroundColor', v)} />
                         <ColorInput label="Text Color" value={selectedComponent.props.textColor} onChange={(v) => updateProp('textColor', v)} />
                      </>
                    )}

                    {/* Hero Specific */}
                    {(selectedComponent.type === 'hero' || selectedComponent.type === 'cta') && (
                      <>
                         <SelectInput 
                            label="Layout Variant" 
                            value={selectedComponent.props.variant} 
                            options={selectedComponent.type === 'hero' ? ['standard', 'split', 'minimal'] : ['standard', 'banner']} 
                            onChange={(v) => updateProp('variant', v)} 
                          />
                         <PropInput label="Headline" value={selectedComponent.props.title} onChange={(v) => updateProp('title', v)} isTextArea />
                         {selectedComponent.type === 'hero' && (
                           <PropInput label="Sub-headline" value={selectedComponent.props.subtitle} onChange={(v) => updateProp('subtitle', v)} isTextArea />
                         )}
                         <PropInput label="Button Label" value={selectedComponent.props.buttonText} onChange={(v) => updateProp('buttonText', v)} />
                         <ColorInput label="Background" value={selectedComponent.props.backgroundColor} onChange={(v) => updateProp('backgroundColor', v)} />
                         <ColorInput label="Text Color" value={selectedComponent.props.textColor} onChange={(v) => updateProp('textColor', v)} />
                         {selectedComponent.type === 'hero' && (
                            <SelectInput 
                              label="Alignment" 
                              value={selectedComponent.props.alignment} 
                              options={['left', 'center', 'right']} 
                              onChange={(v) => updateProp('alignment', v)} 
                            />
                         )}
                      </>
                    )}

                    {/* Features Specific */}
                    {selectedComponent.type === 'features' && (
                      <>
                          <SelectInput 
                            label="Layout Variant" 
                            value={selectedComponent.props.variant} 
                            options={['grid', 'cards', 'list']} 
                            onChange={(v) => updateProp('variant', v)} 
                          />
                         <PropInput label="Section Title" value={selectedComponent.props.title} onChange={(v) => updateProp('title', v)} />
                          {selectedComponent.props.variant !== 'list' && (
                            <RangeInput 
                              label="Grid Gap" 
                              value={selectedComponent.props.gridGap || 32} 
                              min={0} 
                              max={128} 
                              onChange={(v: number) => updateProp('gridGap', v)} 
                            />
                          )}
                          <ColorInput label="Background" value={selectedComponent.props.backgroundColor} onChange={(v) => updateProp('backgroundColor', v)} />
                      </>
                    )}

                    {/* Text Specific */}
                    {selectedComponent.type === 'text' && (
                      <>
                         <SelectInput 
                            label="Layout Variant" 
                            value={selectedComponent.props.variant} 
                            options={['standard', 'columned', 'quote']} 
                            onChange={(v) => updateProp('variant', v)} 
                          />
                         <PropInput label="Content" value={selectedComponent.props.content} onChange={(v) => updateProp('content', v)} isTextArea />
                         <SelectInput 
                            label="Font Size" 
                            value={selectedComponent.props.fontSize} 
                            options={['0.875rem', '1rem', '1.25rem', '1.5rem', '2rem']} 
                            onChange={(v) => updateProp('fontSize', v)} 
                          />
                         <SelectInput 
                            label="Alignment" 
                            value={selectedComponent.props.alignment} 
                            options={['left', 'center', 'right']} 
                            onChange={(v) => updateProp('alignment', v)} 
                          />
                      </>
                    )}

                    {/* Image Specific */}
                    {selectedComponent.type === 'image' && (
                      <>
                         <SelectInput 
                            label="Layout Variant" 
                            value={selectedComponent.props.variant} 
                            options={['contained', 'full']} 
                            onChange={(v) => updateProp('variant', v)} 
                          />
                         <PropInput label="Image URL" value={selectedComponent.props.url} onChange={(v) => updateProp('url', v)} />
                         <PropInput label="Caption" value={selectedComponent.props.caption} onChange={(v) => updateProp('caption', v)} />
                      </>
                    )}

                    {/* Spacer Specific */}
                    {selectedComponent.type === 'spacer' && (
                      <>
                         <SelectInput 
                            label="Height" 
                            value={selectedComponent.props.height} 
                            options={['16px', '32px', '64px', '128px', '256px']} 
                            onChange={(v) => updateProp('height', v)} 
                          />
                      </>
                    )}

                    {/* Footer Specific */}
                    {selectedComponent.type === 'footer' && (
                      <>
                         <SelectInput 
                            label="Layout Variant" 
                            value={selectedComponent.props.variant} 
                            options={['standard', 'minimal', 'socials']} 
                            onChange={(v) => updateProp('variant', v)} 
                          />
                         <PropInput label="Footer Text" value={selectedComponent.props.text} onChange={(v) => updateProp('text', v)} />
                         <ColorInput label="Background" value={selectedComponent.props.backgroundColor} onChange={(v) => updateProp('backgroundColor', v)} />
                         <ColorInput label="Text Color" value={selectedComponent.props.textColor} onChange={(v) => updateProp('textColor', v)} />
                      </>
                    )}

                    <div className="pt-8 border-t border-line flex flex-col gap-8">
                       <div className="text-[10px] font-black uppercase tracking-widest opacity-40">Advanced Styling</div>
                       
                       <div className="flex flex-col gap-5 p-4 bg-surface border border-line rounded-lg">
                         <div className="flex flex-col gap-4">
                           <div className="flex items-center justify-between">
                             <label className="label-caps !mb-0 opacity-100">Padding</label>
                             <IconGroup icons={['ArrowUp', 'ArrowDown']} />
                           </div>
                           <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                             <RangeInput label="Top" value={selectedComponent.props.paddingTop} max={200} onChange={(v: number) => updateProp('paddingTop', v)} hideLabel compact />
                             <RangeInput label="Bottom" value={selectedComponent.props.paddingBottom} max={200} onChange={(v: number) => updateProp('paddingBottom', v)} hideLabel compact />
                           </div>
                         </div>

                         <div className="h-[1px] bg-line w-full" />

                         <div className="flex flex-col gap-4">
                           <div className="flex items-center justify-between">
                             <label className="label-caps !mb-0 opacity-100">Margin</label>
                             <IconGroup icons={['ArrowUp', 'ArrowDown']} />
                           </div>
                           <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                             <RangeInput label="Top" value={selectedComponent.props.marginTop} max={200} onChange={(v: number) => updateProp('marginTop', v)} hideLabel compact />
                             <RangeInput label="Bottom" value={selectedComponent.props.marginBottom} max={200} onChange={(v: number) => updateProp('marginBottom', v)} hideLabel compact />
                           </div>
                         </div>
                       </div>

                       <div className="flex flex-col gap-4 p-4 bg-surface border border-line rounded-lg">
                          <RangeInput label="Corner Radius" value={selectedComponent.props.borderRadius} max={100} onChange={(v: number) => updateProp('borderRadius', v)} />
                          <ShadowPicker label="Box Elevation" value={selectedComponent.props.shadow} onChange={(v: string) => updateProp('shadow', v)} />
                       </div>

                       <div className="flex flex-col gap-5 p-4 bg-surface border border-line rounded-lg">
                         <div className="flex flex-col gap-4">
                            <div className="flex items-center justify-between">
                              <label className="label-caps !mb-0 opacity-100">Transforms</label>
                              <IconGroup icons={['Maximize', 'RotateCw', 'Move']} />
                            </div>
                            
                            <RangeInput 
                              label="Scale" 
                              value={selectedComponent.props.scale ?? 1} 
                              min={0.5} 
                              max={2} 
                              step={0.01} 
                              unit="" 
                              onChange={(v: number) => updateProp('scale', v)} 
                            />

                            <RangeInput 
                              label="Rotation" 
                              value={selectedComponent.props.rotate ?? 0} 
                              min={-180} 
                              max={180} 
                              unit="°" 
                              onChange={(v: number) => updateProp('rotate', v)} 
                            />

                            <div className="grid grid-cols-2 gap-4">
                              <RangeInput label="Move X" value={selectedComponent.props.translateX ?? 0} min={-100} max={100} onChange={(v: number) => updateProp('translateX', v)} compact />
                              <RangeInput label="Move Y" value={selectedComponent.props.translateY ?? 0} min={-100} max={100} onChange={(v: number) => updateProp('translateY', v)} compact />
                            </div>
                         </div>
                       </div>
                    </div>
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center opacity-10 text-center gap-4">
                    <Settings size={48} />
                    <div className="text-[10px] font-black uppercase tracking-widest">Select a component<br/>to inspect properties</div>
                  </div>
                )}
              </div>
            </aside>
          )}
        </div>

        {/* Drag Overlays */}
        <DragOverlay dropAnimation={{
          sideEffects: defaultDropAnimationSideEffects({
            styles: {
              active: {
                opacity: '0.4',
              },
            },
          }),
        }}>
          {activePaletteItem ? (
            <div className="p-4 bg-ink text-canvas border border-line flex items-center gap-4 opacity-90 scale-105 shadow-2xl z-[100]">
              <div className="p-2 border border-white/20">
                 <Plus size={18} />
              </div>
              <div className="text-[11px] font-black uppercase tracking-widest">{activePaletteItem}</div>
            </div>
          ) : activeComponent ? (
            <div className="opacity-90 scale-[1.02] shadow-2xl border-2 border-blue-500 bg-white pointer-events-none z-[100] overflow-hidden">
               <ComponentRenderer component={activeComponent} isSelected={true} />
            </div>
          ) : null}
        </DragOverlay>

        <style dangerouslySetInnerHTML={{ __html: `
          .custom-scrollbar::-webkit-scrollbar {
            width: 4px;
          }
          .custom-scrollbar::-webkit-scrollbar-track {
            background: transparent;
          }
          .custom-scrollbar::-webkit-scrollbar-thumb {
            background: #14141422;
          }
          .custom-scrollbar::-webkit-scrollbar-thumb:hover {
            background: #14141444;
          }
        `}} />
      </div>
    </DndContext>
  );
}

// Helper Components for the Property Editor
const PropInput = ({ label, value, onChange, isTextArea = false }: any) => (
  <div className="flex flex-col gap-2">
    <label className="label-caps">{label}</label>
    {isTextArea ? (
      <textarea 
        value={value} 
        onChange={(e) => onChange(e.target.value)}
        className="text-xs font-medium p-3 border border-line bg-transparent outline-none focus:border-ink min-h-[100px] resize-none transition-all focus:bg-white"
      />
    ) : (
      <input 
        type="text" 
        value={value} 
        onChange={(e) => onChange(e.target.value)}
        className="text-xs font-medium p-3 border border-line bg-transparent outline-none focus:border-ink transition-all focus:bg-white"
      />
    )}
  </div>
);

const ColorInput = ({ label, value, onChange }: any) => (
  <div className="flex flex-col gap-2">
    <label className="label-caps">{label}</label>
    <div className="flex gap-2">
      <input 
        type="color" 
        value={value} 
        onChange={(e) => onChange(e.target.value)}
        className="w-10 h-10 border border-line p-1 bg-transparent cursor-pointer"
      />
      <input 
        type="text" 
        value={value} 
        onChange={(e) => onChange(e.target.value)}
        className="flex-1 text-xs font-mono uppercase p-2 border border-line bg-transparent outline-none focus:border-ink transition-all focus:bg-white"
      />
    </div>
  </div>
);

const SelectInput = ({ label, value, options, onChange }: any) => (
  <div className="flex flex-col gap-2">
    <label className="label-caps">{label}</label>
    <div className="grid grid-cols-2 gap-1">
      {options.map((opt: string) => (
        <button
          key={opt}
          onClick={() => onChange(opt)}
          className={cn(
            "nexus-button justify-center",
            value === opt ? "bg-ink text-canvas" : "nexus-button-secondary border-line"
          )}
        >
          {opt}
        </button>
      ))}
    </div>
  </div>
);

const IconGroup = ({ icons }: { icons: string[] }) => {
  const IconMap: any = { ArrowUp, ArrowDown, Move, Maximize, RotateCw };
  return (
    <div className="flex gap-1">
      {icons.map(icon => {
        const Icon = IconMap[icon];
        return <Icon key={icon} size={10} className="opacity-30" />;
      })}
    </div>
  );
};

const RangeInput = ({ label, value, min = 0, max = 200, step = 1, unit = 'px', onChange, hideLabel = false, compact = false }: any) => (
  <div className={cn("flex flex-col", compact ? "gap-1" : "gap-2")}>
    {!hideLabel && (
      <div className="flex justify-between items-center text-ink">
        <label className="label-caps selection:bg-transparent">{label}</label>
        <span className="text-[9px] font-mono opacity-50 selection:bg-transparent">{value}{unit}</span>
      </div>
    )}
    {hideLabel && (
       <div className="flex justify-between items-center px-1">
         <span className="text-[9px] font-black uppercase opacity-20 tracking-tighter">{label}</span>
         <span className="text-[8px] font-mono opacity-40">{value}{unit}</span>
       </div>
    )}
    <input 
      type="range" 
      min={min} 
      max={max} 
      step={step}
      value={value} 
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full h-1 bg-line rounded-full appearance-none accent-ink cursor-pointer opacity-70 hover:opacity-100 transition-opacity"
    />
  </div>
);

const ShadowPicker = ({ label, value, onChange }: any) => {
  const levels = ['none', 'sm', 'md', 'lg', 'xl'];
  return (
    <div className="flex flex-col gap-2">
      <label className="label-caps selection:bg-transparent">{label}</label>
      <div className="flex gap-1 justify-between bg-surface p-1 border border-line">
        {levels.map((lvl) => (
          <Tooltip key={lvl} content={`Shadow Level: ${lvl.toUpperCase()}`}>
            <button
              onClick={() => onChange(lvl)}
              className={cn(
                "flex-1 h-8 flex items-center justify-center transition-all rounded-[2px]",
                value === lvl ? "bg-ink text-canvas shadow-lg" : "hover:bg-line/10 text-ink/40"
              )}
            >
              <div className={cn(
                "w-4 h-4 bg-white border border-black/5 rotate-45 transition-shadow",
                lvl === 'none' ? "shadow-none" : 
                lvl === 'sm' ? "shadow-sm" :
                lvl === 'md' ? "shadow-md" :
                lvl === 'lg' ? "shadow-lg" : "shadow-xl"
              )} />
            </button>
          </Tooltip>
        ))}
      </div>
    </div>
  );
};
