import React from 'react';
import { ComponentInstance } from '../types';
import { cn } from '../lib/utils';
import { Plus } from 'lucide-react';
import { Tooltip } from './Tooltip';

interface RendererProps {
  component: ComponentInstance;
  isSelected?: boolean;
}

const getBaseStyles = (props: any) => {
  const shadows: Record<string, string> = {
    none: 'none',
    sm: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1)',
    md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)',
    lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1)',
    xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
  };

  return {
    paddingTop: props.paddingTop !== undefined ? `${props.paddingTop}px` : undefined,
    paddingBottom: props.paddingBottom !== undefined ? `${props.paddingBottom}px` : undefined,
    marginTop: props.marginTop !== undefined ? `${props.marginTop}px` : undefined,
    marginBottom: props.marginBottom !== undefined ? `${props.marginBottom}px` : undefined,
    borderRadius: props.borderRadius !== undefined ? `${props.borderRadius}px` : undefined,
    boxShadow: shadows[props.shadow] || 'none',
    overflow: (props.borderRadius || 0) > 0 ? 'hidden' : undefined,
    transform: `
      scale(${props.scale ?? 1}) 
      rotate(${props.rotate ?? 0}deg) 
      translate(${props.translateX ?? 0}px, ${props.translateY ?? 0}px)
    `,
    transition: 'transform 0.2s ease-out, box-shadow 0.2s ease-out, border-radius 0.2s ease-out'
  };
};

export const ComponentRenderer: React.FC<RendererProps> = ({ component, isSelected }) => {
  const { type, props } = component;
  const baseStyles = getBaseStyles(props);

  const selectionClass = isSelected ? 'outline-2 outline-blue-500 outline-offset-[-2px]' : '';

  switch (type) {
    case 'navbar':
      return (
        <nav 
          style={{ ...baseStyles, backgroundColor: props.backgroundColor, color: props.textColor }}
          className={cn(
            'px-8 flex items-center border-b border-black/10', 
            props.variant === 'centered' ? 'flex-col gap-4' : 'justify-between',
            selectionClass
          )}
        >
          <div className="font-bold text-xl uppercase tracking-tighter">{props.brand}</div>
          {props.variant !== 'minimal' && (
            <ul className={cn(
              "flex gap-6 text-sm font-medium",
              props.variant === 'centered' && "w-full justify-center border-t border-black/5 pt-4"
            )}>
              {props.links?.map((link: string, i: number) => (
                <li key={i} className="hover:opacity-60 cursor-pointer">{link}</li>
              ))}
            </ul>
          )}
          {props.variant === 'minimal' && (
            <div className="flex flex-col gap-1 w-6 cursor-pointer opacity-40 hover:opacity-100 transition-opacity">
              <div className="h-[2px] w-full bg-current" />
              <div className="h-[2px] w-full bg-current" />
            </div>
          )}
        </nav>
      );

    case 'hero':
      const isSplit = props.variant === 'split';
      return (
        <section 
          style={{ 
            ...baseStyles,
            backgroundColor: props.backgroundColor, 
            color: props.textColor,
            textAlign: isSplit ? 'left' : (props.alignment as any)
          }}
          className={cn(
            'px-12 flex gap-12', 
            isSplit ? 'flex-row items-center justify-between text-left' : 'flex-col items-center justify-center',
            selectionClass
          )}
        >
          <div className={cn("flex flex-col gap-6", isSplit ? "max-w-xl" : "items-center")}>
            <h1 className={cn(
              "font-black uppercase tracking-tighter leading-[0.9]",
              props.variant === 'minimal' ? "text-2xl md:text-4xl" : "text-4xl md:text-7xl",
              !isSplit && "max-w-4xl"
            )}>
              {props.title}
            </h1>
            <p className="text-lg opacity-80 max-w-2xl font-medium leading-tight">
              {props.subtitle}
            </p>
            <button className="w-fit px-8 py-3 bg-white text-black font-bold uppercase text-sm tracking-widest hover:invert transition-all">
              {props.buttonText}
            </button>
          </div>
          {isSplit && (
             <div className="hidden lg:flex w-full max-w-sm aspect-square bg-white/10 border border-white/20 items-center justify-center p-12">
                <div className="text-[10px] font-black uppercase tracking-widest opacity-20 text-center">Visual Asset Placeholder</div>
             </div>
          )}
        </section>
      );

    case 'features':
      return (
        <section 
          style={{ ...baseStyles, backgroundColor: props.backgroundColor }}
          className={cn('px-12', selectionClass)}
        >
          <h2 className="text-3xl font-black uppercase tracking-tighter mb-12 text-center">{props.title}</h2>
          <div 
            className={cn(
              props.variant === 'list' ? "flex flex-col gap-4 max-w-4xl mx-auto" : "grid grid-cols-1 md:grid-cols-3"
            )}
            style={props.variant !== 'list' ? { gap: `${props.gridGap || 32}px` } : {}}
          >
            {props.items?.map((item: any, i: number) => (
              <div 
                key={i} 
                className={cn(
                  "flex flex-col gap-3 transition-all",
                  props.variant === 'list' ? "flex-row items-start p-4 hover:bg-black/5" : "p-6 border border-black/10",
                  props.variant === 'cards' && "bg-white shadow-lg border-none hover:-translate-y-1"
                )}
              >
                <div className={cn(props.variant === 'list' && "flex-1")}>
                  <h3 className="font-bold uppercase tracking-tight mb-1">{item.title}</h3>
                  <p className="text-sm opacity-70 leading-relaxed font-medium">{item.description}</p>
                </div>
                {props.variant === 'list' && (
                  <Tooltip content="Quick Action">
                    <div className="p-2 bg-black/5 rounded-full"><Plus size={12} /></div>
                  </Tooltip>
                )}
              </div>
            ))}
          </div>
        </section>
      );

    case 'cta':
      const isBanner = props.variant === 'banner';
      return (
        <section 
          style={{ ...baseStyles, backgroundColor: props.backgroundColor, color: props.textColor }}
          className={cn(
            'px-12 py-16 flex border-y border-black/10', 
            isBanner ? "flex-row items-center justify-between" : "flex-col items-center gap-6 text-center",
            selectionClass
          )}
        >
          <h2 className={cn(
            "font-black uppercase tracking-tighter",
            isBanner ? "text-2xl" : "text-3xl"
          )}>
            {props.title}
          </h2>
          <button className={cn(
            "px-8 py-3 bg-black text-white font-bold uppercase text-sm tracking-widest hover:invert transition-all",
            props.backgroundColor === '#000000' && "bg-white text-black"
          )}>
            {props.buttonText}
          </button>
        </section>
      );

    case 'text':
      return (
        <div 
          className={cn('px-12 flex flex-col gap-4', selectionClass)}
          style={{ ...baseStyles, textAlign: props.alignment as any }}
        >
          <div 
            style={{ fontSize: props.fontSize }}
            className={cn(
              "max-w-4xl mx-auto leading-relaxed font-medium",
              props.variant === 'columned' && "columns-1 md:columns-2 gap-12",
              props.variant === 'quote' && "text-2xl italic border-l-4 border-ink pl-8 italic py-4"
            )}
          >
            {props.content}
          </div>
        </div>
      );

    case 'image':
      const isFull = props.variant === 'full';
      return (
        <div 
          style={baseStyles}
          className={cn('px-12 flex flex-col items-center gap-4', selectionClass)}
        >
          <div className={cn(
            "w-full overflow-hidden border border-black/10 transition-all duration-700",
            isFull ? "max-w-none h-[60vh]" : "max-w-5xl"
          )}>
            <img 
              referrerPolicy="no-referrer"
              src={props.url} 
              alt={props.caption} 
              className={cn(
                "w-full grayscale transition-all hover:grayscale-0 duration-500",
                isFull ? "h-full object-cover" : "h-auto"
              )}
            />
          </div>
          {props.caption && <p className="text-xs font-mono uppercase opacity-50">{props.caption}</p>}
        </div>
      );

    case 'spacer':
      return (
        <div 
          style={{ ...baseStyles, height: props.height }} 
          className={cn('w-full border-y border-dashed border-black/5 flex items-center justify-center', selectionClass)}
        >
          <span className="text-[10px] font-mono uppercase opacity-20 tracking-widest">Spacer: {props.height}</span>
        </div>
      );

    case 'footer':
      const isMinimalFooter = props.variant === 'minimal';
      return (
        <footer 
          style={{ ...baseStyles, backgroundColor: props.backgroundColor, color: props.textColor }}
          className={cn(
            'px-12 py-8 flex items-center border-t border-black/10', 
            isMinimalFooter ? "justify-center" : "justify-between",
            selectionClass
          )}
        >
          <p className="text-[10px] font-mono uppercase tracking-widest opacity-60">
            {props.text}
          </p>
          {!isMinimalFooter && (
             <div className="flex gap-4">
                {props.variant === 'socials' && (
                  <>
                    <Tooltip content="Twitter / X">
                      <div className="w-6 h-6 border border-current opacity-20 hover:opacity-100 transition-opacity cursor-pointer flex items-center justify-center text-[10px] font-bold">X</div>
                    </Tooltip>
                    <Tooltip content="GitHub">
                      <div className="w-6 h-6 border border-current opacity-20 hover:opacity-100 transition-opacity cursor-pointer flex items-center justify-center text-[10px] font-bold">GH</div>
                    </Tooltip>
                    <Tooltip content="Discord">
                      <div className="w-6 h-6 border border-current opacity-20 hover:opacity-100 transition-opacity cursor-pointer flex items-center justify-center text-[10px] font-bold">DC</div>
                    </Tooltip>
                  </>
                )}
                <span className="text-[10px] font-black uppercase tracking-widest hover:underline cursor-pointer">Privacy</span>
                <span className="text-[10px] font-black uppercase tracking-widest hover:underline cursor-pointer">Terms</span>
             </div>
          )}
        </footer>
      );

    default:
      return <div className="p-4 border border-dashed border-red-500 text-red-500">Unknown component: {type}</div>;
  }
};
