import React, { useState, useId } from 'react';

export interface TabItem {
  id: string;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  content: React.ReactNode;
}

interface AccessibleTabsProps {
  tabs: TabItem[];
  className?: string;
  initialTabId?: string;
  onChange?: (tabId: string) => void;
}

export const AccessibleTabs: React.FC<AccessibleTabsProps> = ({
  tabs,
  className = '',
  initialTabId,
  onChange,
}) => {
  const baseId = useId();
  const [activeTab, setActiveTab] = useState(initialTabId ?? tabs[0]?.id ?? '');

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    onChange?.(tabId);
  };

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    const tabIds = tabs.map((t) => t.id);
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        e.preventDefault();
        handleTabChange(tabIds[(index + 1) % tabIds.length]);
        document.getElementById(`${baseId}-trigger-${tabIds[(index + 1) % tabIds.length]}`)?.focus();
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        e.preventDefault();
        handleTabChange(tabIds[(index - 1 + tabIds.length) % tabIds.length]);
        document.getElementById(`${baseId}-trigger-${tabIds[(index - 1 + tabIds.length) % tabIds.length]}`)?.focus();
        break;
      case 'Home':
        e.preventDefault();
        handleTabChange(tabIds[0]);
        document.getElementById(`${baseId}-trigger-${tabIds[0]}`)?.focus();
        break;
      case 'End':
        e.preventDefault();
        handleTabChange(tabIds[tabIds.length - 1]);
        document.getElementById(`${baseId}-trigger-${tabIds[tabIds.length - 1]}`)?.focus();
        break;
    }
  };

  if (tabs.length === 0) return null;

  return (
    <div className={className}>
      <div role="tablist" aria-label="Content sections" className="flex items-center gap-1 p-1 bg-gray-700/50 rounded-t-xl overflow-x-auto">
        {tabs.map((tab, index) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`${baseId}-trigger-${tab.id}`}
              role="tab"
              aria-selected={isActive}
              aria-controls={`${baseId}-panel-${tab.id}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => handleTabChange(tab.id)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg transition-all whitespace-nowrap text-sm font-medium min-h-[44px] focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-inset ${
                isActive
                  ? 'bg-blue-600 text-white shadow-lg'
                  : 'text-gray-300 hover:bg-gray-700 hover:text-white'
              }`}
            >
              {Icon && <Icon className="w-4 h-4" />}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <div
            key={tab.id}
            id={`${baseId}-panel-${tab.id}`}
            role="tabpanel"
            aria-labelledby={`${baseId}-trigger-${tab.id}`}
            tabIndex={0}
            hidden={!isActive}
            className="focus:outline-none"
          >
            {isActive && tab.content}
          </div>
        );
      })}
    </div>
  );
};

export default AccessibleTabs;
