import React from 'react';
import { useDraggable } from '@dnd-kit/core';
import * as Icons from 'lucide-react';
import { cn } from '../lib/utils';
import { LibraryComponent } from '../types';
import { Tooltip } from './Tooltip';

interface LibraryItemProps {
  item: LibraryComponent;
  onAdd: () => void;
  onRemove: (id: string) => void;
}

export const LibraryItem: React.FC<LibraryItemProps> = ({ item, onAdd, onRemove }) => {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `library-${item.id}`,
    data: {
      type: item.type,
      props: item.props,
      isPalette: true, // Reuse the palette logic for dropping
      isLibrary: true,
    },
  });

  return (
    <div className="relative group mb-2">
      <Tooltip content={`Click to use or Drag to insert ${item.name}`}>
        <div
          ref={setNodeRef}
          {...listeners}
          {...attributes}
          style={{ touchAction: 'none' }}
          className={cn(
            "p-4 flex items-center gap-4 interactive-panel cursor-grab active:cursor-grabbing hover:bg-surface",
            isDragging && "opacity-50"
          )}
        >
          <div className="w-10 h-10 border border-line flex items-center justify-center bg-surface">
            <Icons.Bookmark size={16} className="opacity-40" />
          </div>
          <div className="flex-1 overflow-hidden">
            <div className="label-caps !text-ink truncate selection:bg-transparent">{item.name}</div>
            <div className="mono opacity-30 truncate selection:bg-transparent">Type: {item.type}</div>
          </div>
        </div>
      </Tooltip>
      
      <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1 opacity-0 group-hover:opacity-100 transition-all">
        <Tooltip content="Quick Append to Canvas">
          <button 
            onClick={(e) => {
              e.stopPropagation();
              onAdd();
            }}
            className="p-1.5 bg-ink text-canvas hover:bg-black rounded-sm active:scale-90"
          >
            <Icons.Plus size={12} />
          </button>
        </Tooltip>
        <Tooltip content="Remove from Library">
          <button 
            onClick={(e) => {
              e.stopPropagation();
              onRemove(item.id);
            }}
            className="p-1.5 bg-caution text-canvas hover:opacity-80 rounded-sm active:scale-90"
          >
            <Icons.Trash2 size={12} />
          </button>
        </Tooltip>
      </div>
    </div>
  );
};
