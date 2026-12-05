# Negotiation Strategies Modal System - Quick Reference

## Files Created

```
src/
├── components/
│   ├── StrategyModal.tsx                      # Reusable modal component
│   ├── NegotiationStrategiesModal.tsx         # Container with 3 strategies
│   └── AIStrategiesDemo.tsx                   # Demo/example component
├── hooks/
│   └── useStrategyModal.ts                    # Custom hook for state mgmt
└── lib/
    └── supabase.ts                            # Supabase client setup
```

## Quick Start

### 1. Display Strategy Cards
```typescript
import { NegotiationStrategiesModal } from './components/NegotiationStrategiesModal';

export default function Page() {
  return <NegotiationStrategiesModal />;
}
```

### 2. Use Custom Hook
```typescript
import { useStrategyModal } from './hooks/useStrategyModal';
import { StrategyModal, Strategy } from './components/StrategyModal';

export function MyComponent() {
  const { isOpen, selectedStrategy, openModal, closeModal, confirmStrategy } =
    useStrategyModal();

  const strategy: Strategy = {
    id: 'test',
    name: 'Test Strategy',
    description: 'Test description',
    confidence: 85,
    actionText: 'Apply',
  };

  return (
    <>
      <button onClick={() => openModal(strategy)}>Open</button>
      <StrategyModal
        isOpen={isOpen}
        strategy={selectedStrategy}
        onClose={closeModal}
        onConfirm={async (id) => console.log('Applied:', id)}
      />
    </>
  );
}
```

## Three Built-in Strategies

| Strategy | Confidence | Use Case |
|----------|-----------|----------|
| **Price Optimization** | 89% | Maximize deal value with data-driven pricing |
| **Urgency Creation** | 76% | Create time-sensitive offers for faster closure |
| **Value Reinforcement** | 92% | Emphasize ROI and business value |

## Key Features

✅ **Accessibility**
- Full keyboard navigation
- Screen reader compatible
- ARIA labels and roles
- Focus trapping

✅ **Responsive**
- Mobile: Bottom slide-up
- Tablet: Optimized layout
- Desktop: Centered modal

✅ **Animated**
- 300ms modal entrance
- 800ms confidence bar fill
- Smooth transitions

✅ **Developer-Friendly**
- TypeScript support
- Reusable components
- Custom hooks
- Clean API

## Component Props

### StrategyModal
```typescript
interface StrategyModalProps {
  isOpen: boolean;
  strategy: Strategy | null;
  onClose: () => void;
  onConfirm: (strategyId: string) => void;
  isLoading?: boolean;
}
```

### Strategy Data
```typescript
interface Strategy {
  id: string;
  name: string;
  description: string;
  confidence: number;        // 0-100
  actionText: string;        // e.g., "Apply Strategy"
  icon?: React.ReactNode;
}
```

## Styling

### Brand Colors
```
Primary:     #4A9EFF (Light Blue)
Secondary:   #6BB6FF (Lighter Blue)
Background:  #0C0F14 (Dark)
Text:        #E6EDF3 (Off-white)
```

### Responsive Breakpoints
```
Mobile:      ≤768px (full width, bottom slide)
Desktop:     >768px (centered, 600px max)
```

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Tab` | Navigate to next element |
| `Shift+Tab` | Navigate to previous element |
| `Enter` | Activate focused button |
| `Escape` | Close modal |
| Click outside | Close modal |

## Integration Points

### With Supabase
```typescript
const handleConfirm = async (strategyId: string) => {
  const { error } = await supabase
    .from('strategy_selections')
    .insert([
      {
        user_id: user.id,
        strategy_id: strategyId,
        created_at: new Date().toISOString(),
      },
    ]);

  if (error) throw error;
};
```

### With Your CRM
```typescript
const handleConfirm = async (strategyId: string) => {
  await fetch('/api/apply-strategy', {
    method: 'POST',
    body: JSON.stringify({
      strategyId,
      dealId: selectedDeal.id,
      timestamp: new Date(),
    }),
  });
};
```

## Animation Settings

```typescript
// Modal
enterDuration:     300ms
enterEasing:       ease-out

// Confidence Bar
fillDuration:      800ms
fillEasing:        ease-in-out

// Hover Effects
transitionSpeed:   150ms
```

## Testing Commands

```bash
# Build
npm run build

# Dev mode
npm run dev

# Type check
npx tsc --noEmit

# Accessibility check
# Use browser extension: axe DevTools
# https://www.deque.com/axe/devtools/
```

## Customization Examples

### Add Strategy
```typescript
// In NegotiationStrategiesModal.tsx
const strategies: StrategyCard[] = [
  // ... existing
  {
    id: 'custom',
    name: 'Custom Strategy',
    shortDescription: '...',
    fullDescription: '...',
    confidence: 80,
    actionText: 'Apply',
    icon: <YourIcon />,
  },
];
```

### Change Primary Color
Search and replace all instances:
- `#4A9EFF` → Your color
- `#6BB6FF` → Your light variant
- `[#4A9EFF]` → `[yourColor]`

### Modify Loading Time
```typescript
// In NegotiationStrategiesModal.tsx
await new Promise(resolve => setTimeout(resolve, 1500)); // Change 1500
```

## Common Issues

**Modal not opening?**
- Verify `isOpen` is true
- Check `strategy` prop is not null

**Focus not trapping?**
- Ensure modal has `role="dialog"`
- Verify focusable elements exist

**Animation glitchy?**
- Clear browser cache
- Check GPU acceleration in DevTools

**Accessibility warnings?**
- Run axe DevTools scan
- Check WAVE extension results
- Verify ARIA labels present

## Performance Tips

1. **Lazy load** modals for large apps
2. **Memoize** strategy data
3. **Debounce** scroll listeners
4. **Cache** API responses

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers (iOS Safari, Chrome Android)

## Next Steps

1. ✓ Components created and tested
2. Integrate with your API
3. Add analytics tracking
4. Customize brand colors
5. Add more strategy types
6. Connect to CRM system
7. Set up A/B testing

## Support

For issues or questions:
1. Check accessibility with axe DevTools
2. Review console for errors
3. Test in different browsers
4. Verify Tailwind is configured
5. Check ARIA labels in DOM
