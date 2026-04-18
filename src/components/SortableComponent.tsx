import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ComponentInstance } from '../types';
import { ComponentRenderer } from './ComponentRenderer';
import { cn } from '../lib/utils';
import { Trash2, GripVertical, BookmarkPlus, Copy } from 'lucide-react';
import { Tooltip } from './Tooltip';
import { COMPONENT_PALETTE } from '../constants';

interface SortableComponentProps {
  component: ComponentInstance;
  isSelected: boolean;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
  onDuplicate: (id: string) => void;
  onSaveToLibrary: (component: ComponentInstance) => void;
}

export const SortableComponent: React.FC<SortableComponentProps> = ({ 
  component, 
  isSelected, 
  onSelect,
  onRemove,
  onDuplicate,
  onSaveToLibrary
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: component.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    touchAction: 'none' as const,
  };

  const componentInfo = COMPONENT_PALETTE.find(p => p.type === component.type);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "relative group",
        isDragging && "opacity-0",
        isSelected && "z-10"
      )}
    >
      {/* Click layer - separates selection from children interactions */}
      <Tooltip content={componentInfo?.description || component.type} delay={0.8}>
        <div 
          className="absolute inset-0 cursor-pointer z-10"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(component.id);
          }}
        />
      </Tooltip>

      {/* Selection Overlay & Controls */}
      <div className={cn(
        "absolute top-0 left-0 w-full h-full border-2 border-ink pointer-events-none transition-all z-20",
        isSelected ? "opacity-100 scale-100" : "opacity-0 group-hover:opacity-20 group-hover:scale-[1.002]"
      )}>
        <div className={cn(
          "absolute -top-10 left-[-2px] bg-ink text-canvas flex items-center gap-2 pointer-events-auto h-10 px-3 border border-ink shadow-[4px_4px_0px_0px_rgba(0,0,0,0.1)] transition-all",
          isSelected ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2 pointer-events-none group-hover:opacity-100 group-hover:translate-y-0"
        )}>
          {/* DRAG HANDLE - THE GRIP */}
          <Tooltip content="Drag to reorder">
            <div 
              {...listeners} 
              {...attributes} 
              className="cursor-grab active:cursor-grabbing p-1.5 hover:bg-white/10 rounded-sm transition-colors text-white/40 hover:text-white"
            >
              <GripVertical size={16} />
            </div>
          </Tooltip>
          
          <span className="text-[9px] font-black uppercase tracking-[0.2em] mr-4 select-none opacity-50">{component.type}</span>
          
          <div className="flex items-center gap-1 ml-auto">
            <Tooltip content="Save selection to Library">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  onSaveToLibrary(component);
                }}
                className="p-1.5 hover:bg-white/10 rounded-sm text-canvas transition-colors"
              >
                <BookmarkPlus size={14} />
              </button>
            </Tooltip>
            <Tooltip content="Duplicate section">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  onDuplicate(component.id);
                }}
                className="p-1.5 hover:bg-white/10 rounded-sm text-canvas transition-colors"
              >
                <Copy size={14} />
              </button>
            </Tooltip>
            <div className="w-[1px] h-4 bg-white/10 mx-1" />
            <Tooltip content="Remove section permanently">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove(component.id);
                }}
                className="p-1.5 hover:bg-caution rounded-sm text-canvas transition-colors"
              >
                <Trash2 size={14} />
              </button>
            </Tooltip>
          </div>
        </div>
      </div>

      <div className="relative">
        <ComponentRenderer component={component} isSelected={isSelected} />
      </div>
    </div>
  );
};
