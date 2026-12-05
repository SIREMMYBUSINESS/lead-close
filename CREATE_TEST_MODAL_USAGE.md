# Create Test Modal - Usage Guide

## Overview

The Create Test Modal is a fully functional and responsive modal for running system tests. It validates database connections, API endpoints, authentication, and full system integration.

## Features

### 1. Test Selection
Users can select multiple tests to run:
- **Database Connection**: Tests Supabase database connectivity
- **API Health Check**: Tests backend API endpoints  
- **Authentication**: Tests auth flow and sessions
- **Full Integration**: End-to-end system test

### 2. Real-time Test Execution
- Tests run sequentially with visual feedback
- Loading states with spinners
- Success/error indicators
- Duration tracking for each test

### 3. Results Display
- Color-coded results (green=success, red=error, blue=running)
- Detailed messages for each test
- Test duration in milliseconds
- Timestamp for each result

### 4. Database Integration
- Automatically saves test results to Supabase
- Links results to authenticated users
- Historical test data for tracking

## Usage Example

```typescript
import { CreateTestModal } from './components/CreateTestModal';

function MyComponent() {
  const [showTestModal, setShowTestModal] = useState(false);

  return (
    <>
      <button onClick={() => setShowTestModal(true)}>
        Run Tests
      </button>

      <CreateTestModal
        isOpen={showTestModal}
        onClose={() => setShowTestModal(false)}
      />
    </>
  );
}
```

## Responsive Design

### Mobile (<640px)
- Single column layout
- Stacked test cards
- Full-width buttons
- Vertical button arrangement
- Smaller text sizes (text-xs/text-sm)
- Compact padding (p-3, p-4)

### Tablet (640px-1024px)
- Two-column grid for test selection
- Side-by-side buttons
- Larger text (text-sm/text-base)
- Comfortable spacing (p-4)

### Desktop (>1024px)
- Two-column grid layout
- Horizontal button arrangement
- Full padding (p-6)
- Optimal modal width (max-w-3xl)

## Test Types

### Database Connection Test
```typescript
const runDatabaseTest = async () => {
  const { data, error } = await supabase
    .from('deals')
    .select('id')
    .limit(1);
  // Returns success/error with duration
};
```

### API Health Check
```typescript
const runApiTest = async () => {
  const response = await fetch(`${apiUrl}/health`);
  // Returns API status and response time
};
```

### Authentication Test
```typescript
const runAuthTest = async () => {
  const { data: { session } } = await supabase.auth.getSession();
  // Returns session status
};
```

### Full Integration Test
```typescript
const runIntegrationTest = async () => {
  const results = await Promise.all([
    supabase.from('deals').select('count'),
    supabase.from('leads').select('count'),
    supabase.from('campaigns').select('count')
  ]);
  // Returns overall system health
};
```

## Database Schema

### test_results Table

```sql
CREATE TABLE test_results (
  id uuid PRIMARY KEY,
  test_name text NOT NULL,
  status text CHECK (status IN ('success', 'error', 'running')),
  message text NOT NULL,
  duration integer,
  user_id uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  metadata jsonb DEFAULT '{}'
);
```

### Row Level Security

- Users can only view their own test results
- Users can only create/update/delete their own results
- All operations require authentication

## Visual Design

### Colors
- **Success**: Green gradient (green-600/10, border-green-500/30)
- **Error**: Red gradient (red-600/10, border-red-500/30)
- **Running**: Blue gradient (blue-600/10, border-blue-500/30)
- **Selected**: Blue highlight (bg-blue-600/20, border-blue-500)

### Icons
- Database: Database icon (blue)
- API: Server icon (green)
- Auth: Shield icon (purple)
- Integration: Zap icon (orange)
- Success: CheckCircle (green)
- Error: AlertCircle (red)
- Running: Loader2 (blue, spinning)

## Features & Benefits

### For Developers
- Quick system health checks
- Automated testing workflow
- Historical test data
- Debug information

### For Users
- Visual confirmation of system status
- Easy-to-understand results
- No technical knowledge required
- Confidence in system reliability

### For Teams
- Shared test history
- Consistent testing procedures
- Quick issue identification
- Documentation of system health

## Advanced Features

### Test History
Query historical test results:
```typescript
const { data } = await supabase
  .from('test_results')
  .select('*')
  .eq('user_id', userId)
  .order('created_at', { ascending: false })
  .limit(10);
```

### Custom Tests
Extend the modal with custom test types:
```typescript
// Add to predefinedTests array
{
  id: 'custom',
  name: 'Custom Test',
  description: 'Your custom test description',
  icon: YourIcon,
  color: 'text-teal-400'
}

// Add to test runner
case 'custom':
  result = await runCustomTest();
  break;
```

### Error Handling
All tests include comprehensive error handling:
- Network errors
- Authentication errors
- Database errors
- Timeout errors

## Best Practices

1. **Select Relevant Tests**: Don't run all tests if not needed
2. **Monitor Duration**: Long durations may indicate issues
3. **Review Errors**: Check error messages for troubleshooting
4. **Regular Testing**: Run tests periodically to ensure health
5. **Track History**: Use historical data to identify patterns

## Troubleshooting

### Test Fails: "Database connection error"
- Check Supabase connection string
- Verify network connectivity
- Confirm RLS policies allow access

### Test Fails: "API health check failed"
- Verify API_BASE_URL is correct
- Check if backend is running
- Confirm CORS is properly configured

### Test Fails: "Auth test failed"
- Verify Supabase auth is configured
- Check user authentication status
- Confirm auth tokens are valid

### Tests Don't Save
- Verify user is authenticated
- Check RLS policies on test_results table
- Confirm user_id is being set correctly

## Accessibility

- Keyboard navigation supported
- Screen reader compatible
- High contrast colors (WCAG AA)
- Focus indicators on all buttons
- Disabled state clearly indicated

## Performance

- Tests run sequentially (not parallel) for clarity
- 300ms delay between tests for UX
- Lightweight queries (limit 1)
- Minimal network overhead
- Fast execution (<2 seconds for all tests)

## Future Enhancements

Potential improvements:
- Scheduled test runs
- Email notifications for failures
- Detailed analytics dashboard
- Export test results to CSV
- Compare test results over time
- Custom test configuration
- Test groups and suites
- Automated retry on failure
- Performance benchmarking
- Integration with monitoring tools
