# Accessibility Testing Checklist - Negotiation Strategies Modal

Complete testing checklist to ensure WCAG 2.1 AA compliance.

## Pre-Testing Setup

- [ ] Install browser extensions:
  - axe DevTools (https://www.deque.com/axe/devtools/)
  - WAVE (https://wave.webaim.org/extension/)
  - ARIA DevTools
- [ ] Enable screen reader:
  - Windows: NVDA (free)
  - macOS: VoiceOver (built-in)
  - Linux: ORCA (built-in)

## 1. Keyboard Navigation Testing

### Tab Navigation
- [ ] Tab forward cycles through all interactive elements
- [ ] Shift+Tab backward cycles through elements in reverse
- [ ] Focus order is logical and intuitive
- [ ] Focus doesn't move to hidden elements
- [ ] Focus trap works (Tab loops within modal)
- [ ] Can reach X close button with Tab
- [ ] Can reach Cancel button with Tab
- [ ] Can reach Confirm button with Tab

### Enter/Space Key
- [ ] Enter activates focused buttons
- [ ] Space activates focused buttons
- [ ] Forms can be submitted with Enter

### Escape Key
- [ ] Escape closes modal
- [ ] Focus returns to trigger element
- [ ] Nested modals close correctly with Escape

### Arrow Keys (if applicable)
- [ ] Arrow keys navigate strategy cards
- [ ] Arrow keys don't interfere with text input

### Test Steps:
1. Open page in browser
2. Press Tab repeatedly
3. Verify logical flow
4. Test Escape key
5. Test Enter/Space on buttons
6. Check focus returns correctly

## 2. Screen Reader Testing

### NVDA (Windows)
```
1. Start NVDA
2. Alt+Tab to browser window
3. Navigate with arrow keys or Tab
4. Listen for announcements
5. Verify all content is readable
```

### VoiceOver (macOS)
```
1. Press Cmd+F5 to enable VoiceOver
2. Use VO+Right Arrow to navigate
3. Use VO+Down Arrow to read
4. Press Return to activate buttons
```

### What to Verify
- [ ] Modal announced as dialog: "Dialog: Strategy Name"
- [ ] Strategy title read correctly
- [ ] Strategy description available
- [ ] "Confidence Level" label announced
- [ ] Confidence percentage announced (e.g., "89 percent")
- [ ] Progress bar announced: "progress bar, 89 percent"
- [ ] All buttons have descriptive labels
- [ ] Button purpose is clear
- [ ] Loading state announced: "Applying..."
- [ ] Success/error messages announced
- [ ] Form labels associated with inputs
- [ ] Required fields marked as required

### ARIA Announcements to Hear
```
Ideal flow:
1. "Dialog: Price Optimization"
2. "AI suggests optimal pricing based on client..."
3. "Confidence Level"
4. "89 percent"
5. "Progress bar, 89 percent"
6. "Apply Strategy, button"
7. "Cancel, button"
```

## 3. Visual Accessibility

### Color Contrast
Using axe DevTools:
- [ ] Heading text: minimum 4.5:1 contrast
- [ ] Body text: minimum 4.5:1 contrast
- [ ] Button text: minimum 4.5:1 contrast
- [ ] Focus indicators: visible against background
- [ ] Confidence bar fill: visible gradient
- [ ] Disabled buttons: sufficient contrast

### Focus Indicators
- [ ] All interactive elements show focus outline
- [ ] Focus outline is at least 2px
- [ ] Focus color has sufficient contrast
- [ ] Focus outline doesn't disappear on hover
- [ ] Close button has visible focus
- [ ] Buttons have visible focus
- [ ] Cards have visible focus

### Font Sizes
- [ ] Heading: at least 24px (mobile), 32px (desktop)
- [ ] Body text: at least 16px
- [ ] Labels: at least 14px
- [ ] All text is readable without zoom
- [ ] Text doesn't blur when magnified

### Text Spacing
- [ ] Line height: at least 1.5 (150%)
- [ ] Letter spacing: at least 0.12em
- [ ] Word spacing: at least 0.16em
- [ ] Paragraph spacing: visible separation

## 4. Responsive Design Testing

### Mobile (320px)
```
Device: iPhone SE or smaller
- [ ] Modal full width with padding
- [ ] Text readable without horizontal scroll
- [ ] Buttons easily tappable (minimum 44px height)
- [ ] Buttons stack vertically
- [ ] Gap between buttons (minimum 12px)
- [ ] Input fields at least 44px tall
- [ ] Modal slides in smoothly
- [ ] Backdrop visible
```

### Tablet (768px)
```
Device: iPad or similar
- [ ] Modal width optimized
- [ ] Buttons layout adapts
- [ ] Text readable without zoom
- [ ] Touch targets sufficient
- [ ] Landscape mode works
```

### Desktop (1920px)
```
Device: Large monitor
- [ ] Modal centered
- [ ] Max width enforced (600px)
- [ ] Buttons horizontal layout
- [ ] Sufficient whitespace
- [ ] Hover effects visible
```

### Test with Browser DevTools:
1. Open DevTools (F12)
2. Click device toolbar icon
3. Select different devices
4. Test in landscape/portrait
5. Test with zoom (100%, 150%, 200%)

## 5. ARIA Compliance

### Modal ARIA
```html
✓ role="dialog"
✓ aria-modal="true"
✓ aria-labelledby="strategy-title"
✓ aria-describedby="strategy-description"
```

### Progress Bar ARIA
```html
✓ role="progressbar"
✓ aria-valuenow="89"
✓ aria-valuemin="0"
✓ aria-valuemax="100"
```

### Live Region ARIA
```html
✓ aria-live="polite"
✓ aria-label="89 percent confidence"
```

### Testing Checklist
- [ ] No ARIA errors in axe DevTools
- [ ] No ARIA warnings in ARIA DevTools
- [ ] Proper ARIA roles applied
- [ ] ARIA labels descriptive
- [ ] Live regions announce updates
- [ ] Hidden elements have aria-hidden="true"
- [ ] Labels properly associated

## 6. Form Accessibility

### Input Fields
- [ ] Each field has associated `<label>`
- [ ] Labels visible (not placeholder only)
- [ ] Required fields marked with * or `required`
- [ ] Error messages announced
- [ ] Success messages announced

### Testing
- [ ] Leave field blank, verify error shown
- [ ] Tab to field, verify label visible
- [ ] Fill field, verify accepted
- [ ] Screen reader announces field type
- [ ] Instructions clear for each field

## 7. Color and Contrast

### Primary Colors
- Background: #0C0F14 ✓
- Text: #E6EDF3 ✓
- Primary: #4A9EFF ✓
- Secondary: #6BB6FF ✓

### Contrast Ratios
Using WebAIM Contrast Checker:
- [ ] Text on background: 4.5:1+
- [ ] Focus indicator: 3:1+
- [ ] Confidence bar gradient: readable

### Test Method:
1. Use WebAIM contrast checker
2. Input foreground and background colors
3. Verify minimum 4.5:1 ratio
4. Test with color blindness simulator

## 8. Motion and Animation

### Reduced Motion
```css
@media (prefers-reduced-motion: reduce) {
  /* Animation should be instant or very fast */
}
```

### Testing
- [ ] Modal animation smooth (60fps)
- [ ] Confidence bar fills smoothly
- [ ] Hover transitions smooth
- [ ] No jarring movements
- [ ] Test with "Reduce motion" enabled:
  - Windows: Settings > Ease of Access
  - macOS: System Preferences > Accessibility
  - Linux: Settings > Accessibility

## 9. Browser Compatibility

### Desktop Browsers
```
✓ Chrome/Edge (latest 2 versions)
✓ Firefox (latest 2 versions)
✓ Safari (latest 2 versions)
```

### Mobile Browsers
```
✓ Safari iOS (latest 2 versions)
✓ Chrome Android (latest 2 versions)
```

### Test Each:
- [ ] Modal opens/closes
- [ ] Focus management works
- [ ] Keyboard navigation functional
- [ ] Screen reader compatible
- [ ] No JavaScript errors in console
- [ ] Styling correct

## 10. Automated Testing

### axe DevTools Scan
1. Open axe DevTools
2. Click "Scan NEW"
3. Review results:
   - [ ] 0 Critical issues
   - [ ] 0 Serious issues
   - [ ] Minimal Moderate issues
   - [ ] Document findings

### WAVE Extension
1. Click WAVE icon
2. Review report:
   - [ ] 0 Errors
   - [ ] Minimal Warnings
   - [ ] Review Contrast errors
   - [ ] Document findings

### Lighthouse Audit
1. Open DevTools > Lighthouse
2. Run Accessibility audit
3. Score should be 90+:
   - [ ] Accessibility >= 90
   - [ ] Document issues

## 11. Focus Management Testing

### Modal Open
- [ ] Focus moves to close button
- [ ] Focus visible on button
- [ ] Focus ring color correct
- [ ] Screen reader announces focus

### Tab Within Modal
- [ ] Tab moves through elements
- [ ] Order is logical
- [ ] Tab loops (goes back to start)
- [ ] Can't tab to background elements

### Modal Close
- [ ] Focus returns to trigger
- [ ] Trigger button still visible
- [ ] Focus ring visible on trigger
- [ ] Can immediately reopen

## 12. User Testing (if possible)

### With Screen Reader Users
- [ ] Ask user to open modal
- [ ] Ask user to apply strategy
- [ ] Listen for feedback
- [ ] Document issues

### With Keyboard-Only Users
- [ ] Ask user to navigate with Tab
- [ ] Ask user to confirm strategy
- [ ] Time the task
- [ ] Document issues

### With Users Using Magnification
- [ ] View at 200% zoom
- [ ] Verify everything visible
- [ ] Check for cut-off content
- [ ] Document issues

## 13. Common Issues to Check

### Critical
- [ ] Modal can be closed with keyboard
- [ ] Modal can be opened with keyboard
- [ ] Focus trap functional
- [ ] No keyboard traps

### Major
- [ ] Color contrast sufficient
- [ ] Focus indicators visible
- [ ] All text readable
- [ ] ARIA roles correct

### Minor
- [ ] Animations smooth
- [ ] Spacing consistent
- [ ] Icons have labels
- [ ] Error messages clear

## Test Report Template

```
Date: _______________
Tester: ______________
Browser: _____________ Version: _____
Device: ______________ OS: __________

KEYBOARD NAVIGATION
- Tab navigation: PASS / FAIL
- Focus management: PASS / FAIL
- Escape key: PASS / FAIL
- Enter key: PASS / FAIL

SCREEN READER (VoiceOver/NVDA)
- Modal announced: PASS / FAIL
- Content readable: PASS / FAIL
- Buttons labeled: PASS / FAIL
- Updates announced: PASS / FAIL

VISUAL
- Color contrast: PASS / FAIL
- Focus indicators: PASS / FAIL
- Text readable: PASS / FAIL
- Layout responsive: PASS / FAIL

AUTOMATED
- axe DevTools: _____ issues
- WAVE: _____ errors
- Lighthouse: _____ score

ISSUES FOUND:
1. _________________________________
2. _________________________________
3. _________________________________

NOTES:
___________________________________
___________________________________
```

## Ongoing Monitoring

- [ ] Run axe DevTools weekly
- [ ] Test keyboard navigation monthly
- [ ] Screen reader test quarterly
- [ ] Update browser versions
- [ ] Monitor WCAG updates
- [ ] Gather user feedback
- [ ] Document regressions

## Resources

- WCAG 2.1 Guidelines: https://www.w3.org/WAI/WCAG21/quickref/
- ARIA Authoring Practices: https://www.w3.org/WAI/ARIA/apg/
- WebAIM Articles: https://webaim.org/articles/
- MDN Accessibility: https://developer.mozilla.org/en-US/docs/Web/Accessibility
- Color Contrast Checker: https://webaim.org/resources/contrastchecker/
- Screen Reader Testing: https://www.nvaccess.org/, https://www.freedomscientific.com/

## Compliance Certification

Date: _______________
Tested By: ____________
Browser(s): __________
Result: ☐ WCAG 2.1 AA Compliant

Signature: ____________
