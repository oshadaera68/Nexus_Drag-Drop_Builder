import { ComponentType } from './types';

export const COMPONENT_PALETTE: { type: ComponentType; label: string; icon: string; description: string }[] = [
  { type: 'navbar', label: 'Navigation', icon: 'Menu', description: 'Standard site header with branding and links.' },
  { type: 'hero', label: 'Hero Section', icon: 'Layout', description: 'High-impact introduction for your landing page.' },
  { type: 'features', label: 'Features Grid', icon: 'Grid', description: 'Showcase key benefits or features in a grid.' },
  { type: 'cta', label: 'Call to Action', icon: 'Zap', description: 'Drive conversions with a bold message and button.' },
  { type: 'text', label: 'Text Block', icon: 'Type', description: 'Flexible text area for secondary content.' },
  { type: 'image', label: 'Image Section', icon: 'Image', description: 'Single full-width or contained image block.' },
  { type: 'spacer', label: 'Spacer', icon: 'Scissors', description: 'Adjustable vertical space between sections.' },
  { type: 'footer', label: 'Footer', icon: 'CreditCard', description: 'Site-wide bottom navigation and copyright info.' },
];

const COMMON_STYLING = {
  paddingTop: 40,
  paddingBottom: 40,
  marginTop: 0,
  marginBottom: 0,
  borderRadius: 0,
  shadow: 'none',
  scale: 1,
  rotate: 0,
  translateX: 0,
  translateY: 0
};

export const DEFAULT_PROPS: Record<ComponentType, any> = {
  navbar: {
    ...COMMON_STYLING,
    paddingTop: 16,
    paddingBottom: 16,
    variant: 'default',
    brand: 'Nexus',
    links: ['About', 'Features', 'Pricing'],
    backgroundColor: '#ffffff',
    textColor: '#000000',
  },
  hero: {
    ...COMMON_STYLING,
    paddingTop: 80,
    paddingBottom: 80,
    variant: 'standard',
    title: 'Design at the Speed of Thought',
    subtitle: 'The next generation visual builder for high-performance interfaces.',
    buttonText: 'Get Started',
    backgroundColor: '#000000',
    textColor: '#ffffff',
    alignment: 'center',
  },
  features: {
    ...COMMON_STYLING,
    paddingTop: 60,
    paddingBottom: 60,
    variant: 'grid',
    gridGap: 32,
    title: 'Why choose Nexus?',
    items: [
      { title: 'Fast Rendering', description: 'Optimized for the modern web.' },
      { title: 'Responsive', description: 'Looks great on any device.' },
      { title: 'Exportable', description: 'Turn your design into JSON.' },
    ],
    backgroundColor: '#f9fafb',
  },
  cta: {
    ...COMMON_STYLING,
    variant: 'standard',
    title: 'Ready to build?',
    buttonText: 'Join the waitlist',
    backgroundColor: '#3b82f6',
    textColor: '#ffffff',
  },
  text: {
    ...COMMON_STYLING,
    variant: 'standard',
    content: 'Enter your content here. Nexus supports rich text editing and custom styling for every block.',
    fontSize: '1rem',
    alignment: 'left',
  },
  image: {
    ...COMMON_STYLING,
    variant: 'contained',
    url: 'https://picsum.photos/seed/design/1200/600',
    caption: 'A beautiful placeholder image',
  },
  spacer: {
    ...COMMON_STYLING,
    paddingTop: 0,
    paddingBottom: 0,
    height: '64px',
  },
  footer: {
    ...COMMON_STYLING,
    paddingTop: 32,
    paddingBottom: 32,
    variant: 'standard',
    text: '© 2026 Nexus Builder. All rights reserved.',
    backgroundColor: '#111827',
    textColor: '#ffffff',
  },
};
