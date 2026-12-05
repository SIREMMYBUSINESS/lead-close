import React, { useState, useRef, useEffect, useCallback, useId } from 'react';
import { ChevronDown } from 'lucide-react';

export interface DropdownItem {
  id: string;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  onSelect?: () => void;
  disabled?: boolean;
  description?: string;
}

interface AccessibleDropdownProps {
  triggerLabel: string;
  items: DropdownItem[];
  align?: 'left' | 'right';
  className?: string;
}

export const AccessibleDropdown: React.FC<AccessibleDropdownProps> = ({
  triggerLabel,
  items,
  align = 'left',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [focusIndex, setFocusIndex] = useState(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const menuId = useId();

  const openMenu = useCallback(() => {
    setIsOpen(true);
    setFocusIndex(0);
  }, []);

  const closeMenu = useCallback(() => {
    setIsOpen(false);
    triggerRef.current?.focus();
  }, []);

  const handleTriggerKeydown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
      e.preventDefault();
      openMenu();
    }
  };

  const handleMenuKeydown = (e: React.KeyboardEvent) => {
    const enabledItems = items.filter((item) => !item.disabled);
    if (e.key === 'Escape') {
      e.preventDefault();
      closeMenu();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setFocusIndex((prev) => {
        const next = prev + 1;
        return next >= enabledItems.length ? 0 : next;
      });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setFocusIndex((prev) => {
        const next = prev - 1;
        return next < 0 ? enabledItems.length - 1 : next;
      });
    } else if (e.key === 'Home') {
      e.preventDefault();
      setFocusIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setFocusIndex(enabledItems.length - 1);
    } else if (e.key === 'Tab') {
      closeMenu();
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const item = enabledItems[focusIndex];
      item?.onSelect?.();
      closeMenu();
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        closeMenu();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, closeMenu]);

  useEffect(() => {
    if (!isOpen || !menuRef.current) return;
    const enabledElements = menuRef.current.querySelectorAll<HTMLButtonElement>(
      '[role="menuitem"]:not([disabled])'
    );
    enabledElements[focusIndex]?.focus();
  }, [isOpen, focusIndex]);

  const handleItemClick = (item: DropdownItem) => {
    item.onSelect?.();
    closeMenu();
  };

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        onClick={() => (isOpen ? closeMenu() : openMenu())}
        onKeyDown={handleTriggerKeydown}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={menuId}
        className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors min-h-[44px] focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
      >
        <span>{triggerLabel}</span>
        <ChevronDown
          className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <ul
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label={triggerLabel}
          onKeyDown={handleMenuKeydown}
          className={`absolute z-50 mt-2 min-w-[200px] bg-gray-800 border border-gray-700 rounded-lg shadow-2xl overflow-hidden py-1 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.id} role="none">
                <button
                  role="menuitem"
                  disabled={item.disabled}
                  onClick={() => handleItemClick(item)}
                  className={`w-full flex items-start gap-3 px-4 py-3 text-left transition-colors ${
                    item.disabled
                      ? 'text-gray-600 cursor-not-allowed'
                      : 'text-white hover:bg-gray-700 focus:bg-gray-700'
                  } focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-inset`}
                >
                  {Icon && <Icon className="w-4 h-4 mt-0.5 flex-shrink-0" />}
                  <span className="flex flex-col">
                    <span className="text-sm font-medium">{item.label}</span>
                    {item.description && (
                      <span className="text-xs text-gray-400 mt-0.5">
                        {item.description}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default AccessibleDropdown;
