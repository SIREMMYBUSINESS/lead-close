# AI Negotiation Strategies Modal System

Complete implementation of accessible, responsive modals for AI-driven negotiation strategies.

## Component Overview

### 1. **StrategyModal.tsx**
Reusable modal component for displaying individual strategies.

**Key Features:**
- Full keyboard navigation with focus trapping
- ARIA compliance for screen readers
- Animated confidence progress bar
- Responsive design (mobile/tablet/desktop)
- Escape key and backdrop click to close

**Props:**
```typescript
interface StrategyModalProps {
  isOpen: boolean;                              // Modal visibility
  strategy: Strategy | null;                    // Strategy data
  onClose: () => void;                          // Close handler
  onConfirm: (strategyId: string) => void;     // Confirm handler
  isLoading?: boolean;                          // Loading state
}

interface Strategy {
  id: string;
  name: string;
  description: string;
  confidence: number;                           // 0-100
  actionText: string;                           // Button label
  icon?: React.ReactNode;
}
```

### 2. **NegotiationStrategiesModal.tsx**
Container displaying three strategy cards with modal management.

**Strategies:**
1. **Price Optimization** (89% confidence)
   - AI-recommended pricing based on market data
   - Maximizes revenue while maintaining closure probability

2. **Urgency Creation** (76% confidence)
   - Time-sensitive offer generation
   - Synchronized with budget cycles and decision patterns

3. **Value Reinforcement** (92% confidence)
   - ROI and business value proposition
   - Tailored to prospect industry and use case

**Card Features:**
- Interactive hover states
- Mini progress bars
- Clickable to open modal
- Accessible focus management

### 3. **useStrategyModal Hook**
Custom React hook for modal state management.

```typescript
const {
  isOpen,           // Modal visibility
  selectedStrategy, // Current strategy
  isLoading,        // Loading state
  openModal,        // Open handler
  closeModal,       // Close handler
  confirmStrategy   // Confirm with async support
} = useStrategyModal();
```

## Usage Examples

### Basic Integration
```typescript
import { NegotiationStrategiesModal } from './components/NegotiationStrategiesModal';

export const MyComponent = () => {
  return (
    <div>
      <h1>Negotiation Strategies</h1>
      <NegotiationStrategiesModal />
    </div>
  );
};
```

### With Custom Hook
```typescript
import { useStrategyModal } from './hooks/useStrategyModal';
import { StrategyModal, Strategy } from './components/StrategyModal';

export const CustomStrategy = () => {
  const { isOpen, selectedStrategy, openModal, closeModal, confirmStrategy } =
    useStrategyModal();

  const customStrategy: Strategy = {
    id: 'custom',
    name: 'Custom Strategy',
    description: 'Your custom negotiation strategy',
    confidence: 85,
    actionText: 'Apply Now',
  };

  return (
    <>
      <button onClick={() => openModal(customStrategy)}>
        Open Strategy
      </button>
      <StrategyModal
        isOpen={isOpen}
        strategy={selectedStrategy}
        onClose={closeModal}
        onConfirm={async (id) => {
          // Handle strategy confirmation
          console.log('Strategy applied:', id);
        }}
      />
    </>
  );
};
```

## Responsive Design

### Mobile (≤768px)
- Full width with 16px padding
- Buttons stack vertically (12px gap)
- Modal slides in with smooth animation
- Touch-friendly 44px+ tap targets
- Confidence bar height: 8px

### Desktop (>768px)
- Max width: 600px
- Centered positioning
- Horizontal button layout (16px gap)
- Confidence bar height: 12px
- Hover states and advanced animations

## Accessibility Features

### ARIA Compliance
✓ `role="dialog"` on modal container
✓ `aria-modal="true"` for screen reader recognition
✓ `aria-labelledby` linking to title
✓ `aria-describedby` linking to description
✓ `aria-live="polite"` for dynamic updates
✓ `role="progressbar"` on confidence bar
✓ `aria-valuenow`, `aria-valuemin`, `aria-valuemax` on progress

### Keyboard Navigation
✓ Tab/Shift+Tab to navigate focusable elements
✓ Enter to activate buttons
✓ Escape to close modal
✓ Focus trap (Tab loops through elements)
✓ Close button receives initial focus
✓ Focus management on open/close

### Screen Reader Support
✓ Semantic HTML structure
✓ Descriptive button labels
✓ Confidence percentage announced via aria-label
✓ Loading state communicated via aria-label
✓ Form labels properly associated

### Color Contrast
✓ All text meets WCAG AA standards
✓ Focus indicators visible (2px ring)
✓ Confidence bar gradient maintains readability
✓ Sufficient contrast in disabled states

## Testing Checklist

### Functionality Testing
- [ ] Modal opens when strategy card clicked
- [ ] Modal closes with X button
- [ ] Modal closes with Escape key
- [ ] Modal closes with backdrop click
- [ ] Confidence bar animates on open (800ms)
- [ ] Confirm button triggers callback
- [ ] Loading state shows spinner
- [ ] Strategy data populates correctly

### Keyboard Navigation
- [ ] Tab navigates through focusable elements
- [ ] Shift+Tab navigates backwards
- [ ] Tab traps within modal (loops)
- [ ] Enter activates focused button
- [ ] Escape closes modal
- [ ] Focus returns to trigger after close

### Screen Reader (NVDA/JAWS)
- [ ] Modal announced as dialog
- [ ] Title (aria-labelledby) read
- [ ] Description (aria-describedby) available
- [ ] Confidence percentage announced
- [ ] Buttons have descriptive labels
- [ ] Loading state announced
- [ ] Progress bar changes announced (aria-live)

### Visual Testing
- [ ] Modal visible on small screens (mobile)
- [ ] Modal centered on large screens (desktop)
- [ ] Buttons readable (sufficient contrast)
- [ ] Focus indicators visible
- [ ] Hover states work correctly
- [ ] Animations smooth (60fps)
- [ ] Blur effects render correctly
- [ ] Backdrop opacity appropriate

### Responsive Testing
- **Mobile (320px):**
  - [ ] Padding and margins appropriate
  - [ ] Text readable without scrolling
  - [ ] Buttons easily tappable
  - [ ] Modal slides in smoothly

- **Tablet (768px):**
  - [ ] Layout adapts appropriately
  - [ ] Modal width optimized
  - [ ] Grid shows 2 columns

- **Desktop (1920px):**
  - [ ] Modal centered and sized correctly
  - [ ] Grid shows 3 columns
  - [ ] Hover effects work smoothly

### Browser Compatibility
- [ ] Chrome/Edge (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest)
- [ ] Mobile Safari (iOS)
- [ ] Chrome Mobile (Android)

## Brand Color System

```css
Primary Accent:    #4A9EFF   /* Light Blue */
Text Color:        #E6EDF3   /* Off-white */
Background:        #0C0F14   /* Dark Blue-Black */
Modal Overlay:     rgba(12, 15, 20, 0.8)
Gradient End:      #6BB6FF   /* Lighter Blue */
Success:           #10B981   /* Green */
Warning:           #F59E0B   /* Amber */
```

## Animation Timing

```typescript
Modal Entrance:    300ms ease-out
Confidence Bar:    800ms ease-in-out
Hover Transitions: 150ms ease
Backdrop Blur:     4px
```

## Performance Optimization

1. **Code Splitting:**
   - Import modals only where needed
   - Use React.lazy for route-based loading

2. **Animation Performance:**
   - Using `will-change` for smooth animations
   - GPU acceleration with transform
   - Debounced scroll listeners

3. **Memory Management:**
   - Cleanup on modal close
   - Focus trap event listeners removed
   - Timeout cleanup in useEffect

4. **Rendering:**
   - Conditional rendering (isOpen check)
   - Memoization for strategy cards
   - Optimized re-renders with useCallback

## Integration with Supabase

To persist strategy selections, integrate with your database:

```typescript
// In handleConfirmStrategy
const { data, error } = await supabase
  .from('strategy_selections')
  .insert([
    {
      user_id: currentUser.id,
      strategy_id: strategyId,
      deal_id: selectedDealId,
      applied_at: new Date().toISOString(),
    },
  ]);

if (error) {
  console.error('Error saving strategy:', error);
  throw error;
}
```

## Customization Guide

### Modify Strategies
Edit `NegotiationStrategiesModal.tsx`:
```typescript
const strategies: StrategyCard[] = [
  {
    id: 'your-strategy',
    name: 'Your Strategy Name',
    shortDescription: '...',
    fullDescription: '...',
    confidence: 85,
    actionText: 'Your Action',
    icon: <YourIcon />,
  },
  // ...
];
```

### Change Colors
Modify Tailwind classes:
- `bg-[#4A9EFF]` → Your primary color
- `from-[#A855F7]` → Your gradient start
- `to-[#7C3AED]` → Your gradient end

### Adjust Animations
Edit animation duration in:
- Modal entrance: `duration-300`
- Confidence bar: `duration-700`
- Transitions: `duration-150`

## Troubleshooting

**Modal not opening:**
- Check `isOpen` state is true
- Verify `strategy` prop is not null
- Check console for errors

**Focus not trapping:**
- Ensure modal ref is properly set
- Check focusable elements are detected
- Verify modal has `role="dialog"`

**Animations stuttering:**
- Check for heavy computations in render
- Monitor browser performance tab
- Reduce animation duration if needed

**Accessibility issues:**
- Run through axe DevTools
- Test with keyboard only
- Test with screen reader enabled
- Check WAVE for errors

## Future Enhancements

- [ ] Multi-strategy workflows
- [ ] Strategy history and analytics
- [ ] A/B testing framework integration
- [ ] Real-time negotiation coaching
- [ ] Predictive outcome modeling
- [ ] Custom strategy builder
- [ ] Integration with CRM systems
- [ ] Batch strategy application
