# Testing Checklist - Email Templates Feature

## Desktop Testing (>1024px)

### AI Generate Modal
- [ ] Click "AI Generate" button - modal opens
- [ ] Modal displays properly centered
- [ ] All form fields are visible
- [ ] Dropdown menus work (Tone, Category)
- [ ] Text inputs accept text
- [ ] Textarea expands as needed
- [ ] "Generate Template" button works
- [ ] Loading state displays during generation
- [ ] Modal closes on "Cancel"
- [ ] Modal closes on X button
- [ ] Success notification appears after generation

### Template Preview Modal
- [ ] Click "Preview" button - modal opens
- [ ] Template name displays
- [ ] Category badge shows
- [ ] Open/Reply rates display
- [ ] Subject line shows correctly
- [ ] Email body displays with proper formatting
- [ ] Personalization variables are highlighted
- [ ] "Copy" button works - shows "Copied!" confirmation
- [ ] "Use This Template" button works
- [ ] Success notification appears
- [ ] Modal closes properly

### Use Template Button
- [ ] Click "Use Template" directly on card
- [ ] Success notification appears
- [ ] Notification auto-dismisses after 3 seconds

## Tablet Testing (640px-1024px)

### Layout
- [ ] Modals maintain proper width
- [ ] Form fields stack appropriately
- [ ] Buttons remain accessible
- [ ] Text remains readable
- [ ] Spacing is adequate

### Interactions
- [ ] All buttons are touch-friendly
- [ ] Forms can be filled easily
- [ ] Modals scroll if content overflows

## Mobile Testing (<640px)

### AI Generate Modal
- [ ] Modal fits screen width
- [ ] Form fields stack vertically
- [ ] Input fields are large enough for touch
- [ ] Buttons stack vertically
- [ ] "Generate" button is easily tappable
- [ ] Modal scrolls on small screens
- [ ] Keyboard doesn't obscure inputs

### Template Preview Modal
- [ ] Modal fits screen width
- [ ] Content is readable
- [ ] Subject line wraps properly
- [ ] Email body text is legible
- [ ] Action buttons stack vertically
- [ ] Buttons are touch-friendly
- [ ] Modal scrolls smoothly

### General Mobile
- [ ] Templates list displays properly
- [ ] Template cards are readable
- [ ] Performance metrics are visible
- [ ] "Preview" and "Use Template" buttons work
- [ ] Success notifications are visible

## Cross-Browser Testing

### Chrome
- [ ] All features work
- [ ] Modals display correctly
- [ ] Animations smooth

### Firefox
- [ ] All features work
- [ ] Modals display correctly
- [ ] Animations smooth

### Safari
- [ ] All features work
- [ ] Modals display correctly
- [ ] Animations smooth

### Edge
- [ ] All features work
- [ ] Modals display correctly
- [ ] Animations smooth

## Functionality Testing

### AI Template Generation
- [ ] Required fields are enforced
- [ ] Validation works
- [ ] Template is created with correct data
- [ ] Template appears in list
- [ ] AI Optimized badge shows

### Template Preview
- [ ] Correct template data loads
- [ ] All fields display
- [ ] Copy to clipboard works
- [ ] Text formatting preserved

### Template Usage
- [ ] Template can be selected
- [ ] Confirmation message shows
- [ ] Template is ready for use

## Accessibility Testing

### Keyboard Navigation
- [ ] Can tab through form fields
- [ ] Can close modal with Escape
- [ ] Focus indicators visible
- [ ] Form submission with Enter key

### Screen Reader
- [ ] Modal title announced
- [ ] Form labels read correctly
- [ ] Button purposes clear
- [ ] Error messages announced

## Performance Testing

- [ ] Modals open instantly
- [ ] No layout shift when modal opens
- [ ] Smooth animations
- [ ] No console errors
- [ ] No memory leaks

## Edge Cases

- [ ] Very long template names
- [ ] Very long subject lines
- [ ] Very long email bodies
- [ ] Special characters in input
- [ ] Empty optional fields
- [ ] Rapid clicking doesn't break UI
- [ ] Multiple modal opens/closes

## Integration Testing

- [ ] Templates integrate with campaigns
- [ ] User permissions work correctly
- [ ] Database operations succeed
- [ ] Error handling works
- [ ] Success notifications appropriate

## Visual Testing

- [ ] No UI overlaps
- [ ] Proper spacing throughout
- [ ] Colors match design system
- [ ] Icons display correctly
- [ ] Badges render properly
- [ ] Loading states look good

## Notes Section

Record any issues found:
- Issue: 
- Steps to reproduce:
- Expected behavior:
- Actual behavior:
- Screen size:
- Browser:
