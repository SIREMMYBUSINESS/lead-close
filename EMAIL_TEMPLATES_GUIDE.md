# Email Templates Feature Guide

## Overview

The Email Templates feature in the Outreach Automation module allows you to create, manage, and use AI-optimized email templates for your campaigns.

## Features Implemented

### 1. AI Generate Template Modal
- **Fully Responsive Design**: Works seamlessly on mobile, tablet, and desktop
- **Smart Form**: Collects email purpose, tone, target audience, and key points
- **AI-Powered Generation**: Simulates AI template generation with loading states
- **Multiple Tone Options**: Professional, Casual, Friendly, Formal, Enthusiastic
- **Category Selection**: Cold outreach, Follow-up, Demo request, Lead nurture

### 2. Template Preview Modal
- **Fully Responsive**: Optimized for all screen sizes
- **Full Template View**: Shows subject line and complete email body
- **Personalization Variables**: Displays dynamic fields like {{first_name}}, {{company}}
- **Copy Functionality**: One-click copy to clipboard
- **Quick Actions**: Preview and Use Template buttons

### 3. Template Management
- **View All Templates**: Browse your email template library
- **Performance Metrics**: Track open rates and reply rates
- **AI Optimization Badge**: Indicates AI-optimized templates
- **Category Tags**: Filter templates by type

## How to Use

### Creating a New Template with AI

1. Navigate to **Outreach Automation** > **Templates** tab
2. Click the **"AI Generate"** button (purple button in top-right)
3. Fill in the AI Generate form:
   - **Email Purpose**: What the email is about (e.g., "Product introduction")
   - **Tone**: Select the desired tone (Professional, Casual, etc.)
   - **Category**: Choose template type (Cold, Follow-up, Demo, Nurture)
   - **Target Audience**: Specify who you're targeting (e.g., "CTOs at enterprise companies")
   - **Key Points**: List the main points to include
4. Click **"Generate Template"**
5. The AI will create an optimized template and add it to your library

### Previewing a Template

1. In the Templates list, find the template you want to preview
2. Click the **"Preview"** button (gray button)
3. The preview modal shows:
   - Template name and category
   - Performance metrics (open rate, reply rate)
   - Subject line
   - Complete email body with personalization variables
4. Use the **"Copy"** button to copy the template to clipboard
5. Click **"Use This Template"** to apply it to a campaign

### Using a Template

1. Click **"Use Template"** button on any template card
2. A success message confirms the template is ready
3. The template can now be used in your campaigns

## Responsive Design

All modals are fully responsive with:
- **Mobile (< 640px)**: Single column layout, larger touch targets, optimized spacing
- **Tablet (640px - 1024px)**: Balanced layout with appropriate spacing
- **Desktop (> 1024px)**: Full-width modals with optimal content display

### Mobile-Specific Features:
- Larger buttons and form inputs for easier touch interaction
- Optimized text sizes for readability
- Stacked buttons on narrow screens
- Scrollable content areas to fit smaller screens

## Database Schema

### email_templates Table

```sql
- id (uuid): Unique identifier
- name (text): Template name
- subject (text): Email subject line
- body (text): Email body content
- category (text): Template category
- open_rate (numeric): Performance metric
- reply_rate (numeric): Performance metric
- ai_optimized (boolean): AI optimization flag
- user_id (uuid): Template owner
- is_active (boolean): Active status
- created_at (timestamptz): Creation timestamp
- updated_at (timestamptz): Last update timestamp
```

## Security

- **Row Level Security (RLS)**: Enabled on all tables
- **User Isolation**: Users can only view/edit their own templates
- **Secure Policies**:
  - SELECT: Users view own templates
  - INSERT: Users create own templates
  - UPDATE: Users update own templates
  - DELETE: Users delete own templates (soft delete)

## Personalization Variables

Templates support the following variables:
- `{{first_name}}`: Recipient's first name
- `{{last_name}}`: Recipient's last name
- `{{company}}`: Recipient's company name
- `{{sender_name}}`: Your name
- `{{sender_title}}`: Your title
- `{{company_name}}`: Your company name

## Best Practices

1. **Be Specific**: Provide detailed information in the AI Generate form
2. **Test Templates**: Preview templates before using them
3. **Track Performance**: Monitor open and reply rates
4. **Iterate**: Update templates based on performance data
5. **Personalize**: Use personalization variables for better engagement
6. **A/B Test**: Create variations and test which performs better

## Success Notifications

The system provides real-time feedback:
- Template generation success
- Template application confirmation
- Copy to clipboard confirmation

## Integration with Campaigns

Templates integrate seamlessly with:
- Campaign creation
- Automated sequences
- Lead outreach
- Follow-up workflows

## Future Enhancements

Potential improvements:
- Real AI integration with OpenAI/Anthropic
- A/B testing framework
- Template analytics dashboard
- Scheduled sending
- Multi-language support
