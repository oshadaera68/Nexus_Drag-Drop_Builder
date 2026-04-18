import React from 'react';
import { useDraggable } from '@dnd-kit/core';
import { COMPONENT_PALETTE } from '../constants';
import * as Icons from 'lucide-react';
import { cn } from '../lib/utils';
import { Tooltip } from './Tooltip';

interface PaletteItemProps {
  type: string;
  label: string;
  icon: string;
  onAdd?: () => void;
}

export const PaletteItem: React.FC<PaletteItemProps> = ({ type, label, icon, onAdd }) => {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palette-${type}`,
    data: {
      type,
      isPalette: true,
    },
  });

  const IconComponent = (Icons as any)[icon];

  return (
    <div className="relative group">
      <Tooltip content={`Click to select or Drag to add ${label}`}>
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
          <div className="p-2 border border-line group-hover:border-ink/20">
            {IconComponent && <IconComponent size={18} strokeWidth={1.5} />}
          </div>
          <div className="flex-1">
            <div className="label-caps !text-ink selection:bg-transparent">{label}</div>
            <div className="mono opacity-30 selection:bg-transparent">Block</div>
          </div>
        </div>
      </Tooltip>
      <Tooltip content="Quick Append to Canvas">
        <button 
          onClick={(e) => {
            e.stopPropagation();
            onAdd?.();
          }}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-ink text-canvas opacity-0 group-hover:opacity-100 transition-all hover:bg-black rounded-sm active:scale-90"
        >
          <Icons.Plus size={14} />
        </button>
      </Tooltip>
    </div>
  );
};
