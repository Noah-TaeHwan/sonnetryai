# E2E Testing Documentation

This directory contains comprehensive end-to-end tests for SonnetryAI MVP using Playwright.

## Test Structure

### Core Test Files

1. **`smart-import-flow.spec.ts`** - Tests the Smart Import system
   - File upload and validation
   - AI document analysis
   - Project creation from analysis
   - Error handling and recovery

2. **`ghost-text-flow.spec.ts`** - Tests the Ghost Text engine
   - Real-time text suggestions
   - User interaction (Tab to accept, Escape to dismiss)
   - Context-aware suggestions
   - Performance and error handling

3. **`ai-chat-flow.spec.ts`** - Tests the AI Chat Assistant
   - Multi-modal chat interface
   - Streaming responses
   - Smart actions and project integration
   - Conversation management

4. **`core-user-flows.spec.ts`** - Tests fundamental user workflows
   - Authentication (login/signup/logout)
   - Project management (create/edit/delete)
   - Document management (create/edit/auto-save)
   - Focus mode and productivity features
   - Authorship tracking
   - Language switching
   - Keyboard shortcuts

5. **`cross-browser-compatibility.spec.ts`** - Tests browser compatibility
   - Chrome, Firefox, Safari compatibility
   - Responsive design
   - Browser-specific features
   - Accessibility across browsers

6. **`complete-user-journey.spec.ts`** - Tests end-to-end user scenarios
   - Complete signup to writing workflow
   - Error handling throughout the journey
   - Offline/online synchronization
   - Performance under load

### Helper Files

- **`test-helpers.ts`** - Common utilities and helper functions
- **`README.md`** - This documentation file

## Test Coverage

### Functional Coverage

✅ **Authentication Flow**
- Email/password login and signup
- Google OAuth integration
- Session management and logout
- Error handling for invalid credentials

✅ **Smart Import System**
- File upload (drag & drop, file picker)
- Document analysis and processing
- Character and location extraction
- Chapter structure recognition
- Manual editing of analysis results
- Error recovery and retry mechanisms

✅ **Ghost Text Engine**
- Real-time text suggestions
- Context-aware generation
- User interaction patterns
- Performance optimization
- Multi-language support

✅ **AI Chat Assistant**
- Multi-modal chat interface (Writing, Brainstorming, Research)
- Streaming responses
- Project-aware conversations
- Smart actions (insert text, create characters)
- Conversation history management

✅ **Integrated Writing Environment**
- 4-panel layout system
- Project explorer and navigation
- Document tab management
- Auto-save functionality
- Focus mode and productivity tracking

✅ **Authorship Tracking**
- Human vs AI content marking
- Visual indicators and tooltips
- Authorship reporting
- Export with/without metadata

✅ **Multilingual Support**
- Language switching (Korean/English)
- Localized UI and content
- Cultural formatting (dates, numbers)

### Browser Coverage

✅ **Chromium** (Chrome, Edge)
- Modern JavaScript features
- Performance APIs
- File handling

✅ **Firefox**
- Cross-engine compatibility
- File upload handling
- CSS Grid/Flexbox support

✅ **WebKit** (Safari)
- Safari-specific quirks
- ContentEditable behavior
- CSS compatibility

### Device Coverage

✅ **Desktop** (1920x1080, 1366x768)
✅ **Tablet** (768x1024)
✅ **Mobile** (375x667)

## Running Tests

### Prerequisites

```bash
# Install dependencies
npm install

# Install Playwright browsers
npx playwright install
```

### Test Commands

```bash
# Run all E2E tests
npm run test:e2e

# Run tests with UI mode
npm run test:e2e:ui

# Run tests in headed mode (visible browser)
npm run test:e2e:headed

# Debug tests
npm run test:e2e:debug

# View test report
npm run test:e2e:report

# Run all tests (unit + E2E)
npm run test:all
```

### Specific Test Execution

```bash
# Run specific test file
npx playwright test smart-import-flow.spec.ts

# Run specific test
npx playwright test --grep "should complete full smart import process"

# Run tests on specific browser
npx playwright test --project=chromium

# Run tests with specific tag
npx playwright test --grep "@smoke"
```

## Test Configuration

### Playwright Config (`playwright.config.ts`)

- **Base URL**: `http://localhost:3000`
- **Browsers**: Chromium, Firefox, WebKit
- **Retries**: 2 in CI, 0 locally
- **Timeout**: 30 seconds per test
- **Trace**: On first retry
- **Screenshots**: On failure

### Environment Setup

Tests automatically:
- Start the development server
- Set up authentication mocks
- Configure API response mocks
- Clean up after each test

## Test Data Management

### Mock Data

Tests use consistent mock data defined in `test-helpers.ts`:

```typescript
// Example project data
const mockProject = {
  id: 'test-project',
  title: 'Test Novel',
  genre: 'fantasy',
  characters: [...],
  documents: [...]
};
```

### API Mocking

All external API calls are mocked:
- Claude API responses
- Supabase database operations
- File upload endpoints
- Authentication services

## Best Practices

### Test Structure

1. **Arrange** - Set up test data and mocks
2. **Act** - Perform user actions
3. **Assert** - Verify expected outcomes

### Selectors

Use `data-testid` attributes for reliable element selection:

```typescript
// Good
await page.locator('[data-testid="upload-button"]').click();

// Avoid
await page.locator('.btn-primary').click();
```

### Waiting Strategies

Use explicit waits for better reliability:

```typescript
// Wait for element to be visible
await expect(page.locator('[data-testid="result"]')).toBeVisible();

// Wait for network to be idle
await page.waitForLoadState('networkidle');

// Wait for custom condition
await page.waitForFunction(() => window.appReady === true);
```

### Error Handling

Tests include comprehensive error scenarios:
- Network failures
- API errors
- Invalid user input
- Browser compatibility issues

## Debugging Tests

### Visual Debugging

```bash
# Run with headed browser
npm run test:e2e:headed

# Run with debug mode
npm run test:e2e:debug

# Run with UI mode
npm run test:e2e:ui
```

### Screenshots and Videos

Failed tests automatically capture:
- Screenshots at failure point
- Video recordings of the entire test
- Network logs and console errors

### Trace Viewer

View detailed test execution:

```bash
npx playwright show-trace test-results/trace.zip
```

## Continuous Integration

### GitHub Actions

Tests run automatically on:
- Pull requests
- Main branch pushes
- Scheduled nightly runs

### Test Reports

- HTML reports generated for each run
- Test results uploaded as artifacts
- Slack notifications for failures

## Performance Testing

### Metrics Tracked

- Page load times
- First Contentful Paint
- Largest Contentful Paint
- Time to Interactive
- Memory usage

### Performance Thresholds

- Page load: < 3 seconds
- Ghost Text response: < 300ms
- AI Chat response: < 5 seconds
- Auto-save: < 2 seconds

## Accessibility Testing

### Automated Checks

- ARIA labels and roles
- Keyboard navigation
- Color contrast
- Screen reader compatibility

### Manual Testing

- Tab order verification
- Screen reader testing
- High contrast mode
- Zoom functionality

## Maintenance

### Regular Tasks

1. **Update test data** - Keep mock data current with schema changes
2. **Review selectors** - Ensure `data-testid` attributes are maintained
3. **Performance monitoring** - Track test execution times
4. **Browser updates** - Test with latest browser versions

### Adding New Tests

1. Create test file in appropriate category
2. Use `test-helpers.ts` for common operations
3. Add proper `data-testid` attributes to components
4. Include error scenarios and edge cases
5. Update this documentation

## Troubleshooting

### Common Issues

**Tests timing out**
- Increase timeout in test or config
- Check for missing `await` keywords
- Verify network conditions

**Element not found**
- Check `data-testid` attribute exists
- Verify element is visible when expected
- Use browser dev tools to inspect

**Flaky tests**
- Add explicit waits
- Check for race conditions
- Verify test isolation

**Browser compatibility**
- Test on all supported browsers
- Check for browser-specific APIs
- Verify CSS compatibility

### Getting Help

1. Check test logs and screenshots
2. Use Playwright trace viewer
3. Run tests locally with debugging
4. Consult Playwright documentation
5. Ask team for assistance

## Future Improvements

### Planned Enhancements

- [ ] Visual regression testing
- [ ] API contract testing
- [ ] Load testing integration
- [ ] Mobile app testing
- [ ] Internationalization testing
- [ ] Security testing automation

### Test Coverage Goals

- [ ] 90%+ functional coverage
- [ ] 100% critical path coverage
- [ ] All error scenarios covered
- [ ] Performance benchmarks established
- [ ] Accessibility compliance verified