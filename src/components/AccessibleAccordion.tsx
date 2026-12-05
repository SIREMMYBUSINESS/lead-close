import React, { useState, useId } from 'react';
import { ChevronDown } from 'lucide-react';

export interface DisclosureItem {
  id: string;
  triggerLabel: string;
  content: React.ReactNode;
  defaultOpen?: boolean;
}

interface AccessibleAccordionProps {
  items: DisclosureItem[];
  allowMultiple?: boolean;
  className?: string;
}

export const AccessibleAccordion: React.FC<AccessibleAccordionProps> = ({
  items,
  allowMultiple = false,
  className = '',
}) => {
  const baseId = useId();
  const [openPanels, setOpenPanels] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    items.forEach((item) => {
      if (item.defaultOpen) initial.add(item.id);
    });
    return initial;
  });

  const togglePanel = (id: string) => {
    setOpenPanels((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        if (!allowMultiple) next.clear();
        next.add(id);
      }
      return next;
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    const triggers = items.map((item) => `${baseId}-trigger-${item.id}`);
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowRight':
        e.preventDefault();
        document.getElementById(triggers[(index + 1) % triggers.length])?.focus();
        break;
      case 'ArrowUp':
      case 'ArrowLeft':
        e.preventDefault();
        document.getElementById(
          triggers[(index - 1 + triggers.length) % triggers.length]
        )?.focus();
        break;
      case 'Home':
        e.preventDefault();
        document.getElementById(triggers[0])?.focus();
        break;
      case 'End':
        e.preventDefault();
        document.getElementById(triggers[triggers.length - 1])?.focus();
        break;
    }
  };

  return (
    <div className={className}>
      {items.map((item, index) => {
        const isOpen = openPanels.has(item.id);
        const triggerId = `${baseId}-trigger-${item.id}`;
        const panelId = `${baseId}-panel-${item.id}`;
        return (
          <div key={item.id} className="border border-gray-700 rounded-lg overflow-hidden mb-2">
            <h3>
              <button
                id={triggerId}
                onClick={() => togglePanel(item.id)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                aria-expanded={isOpen}
                aria-controls={panelId}
                className="w-full flex items-center justify-between px-4 py-3 text-white bg-gray-800 hover:bg-gray-700 transition-colors text-left min-h-[44px] focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-inset"
              >
                <span className="font-medium text-sm">{item.triggerLabel}</span>
                <ChevronDown
                  className={`w-4 h-4 flex-shrink-0 transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={triggerId}
              hidden={!isOpen}
              className="px-4 py-3 bg-gray-800/50 text-gray-300"
            >
              {item.content}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default AccessibleAccordion;
