import type { Meta, StoryObj } from '@storybook/react-vite';
import { Image } from './Image';

const meta = {
  title: 'Components/Image',
  component: Image,
  tags: ['autodocs'],
  args: {
    src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='80' viewBox='0 0 160 40'%3E%3Crect x='2' y='6' width='28' height='28' rx='7' fill='%234f46e5'/%3E%3Cpath d='M10 26V14h10M10 20h8' fill='none' stroke='white' stroke-width='3' stroke-linecap='round'/%3E%3Crect x='40' y='14' width='78' height='12' rx='6' fill='%234f46e5'/%3E%3C/svg%3E",
    alt: 'ForgeKC logo',
    width: 320,
    height: 80
  }
} satisfies Meta<typeof Image>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Default image; use it when the asset defines the layout. */
export const Default: Story = {
  parameters: { docs: { description: { story: 'Use the default image when the asset is the main content.' } } }
};

/** Fixed ratio; use it to reserve space before the image loads. */
export const Ratio: Story = {
  args: { ratio: '16 / 9' },
  parameters: { docs: { description: { story: 'Use a ratio to prevent layout shift while loading.' } } }
};

/** Contained image; use it when the full picture must not be cropped. */
export const Contained: Story = {
  args: { ratio: '3 / 1', fit: 'contain' },
  parameters: { docs: { description: { story: 'Use contain for logos and screenshots with important edges.' } } }
};

/** Small radius; use it for a subtle corner on a card thumbnail. */
export const SmallRadius: Story = {
  args: { radius: 'sm', ratio: '16 / 9' },
  parameters: { docs: { description: { story: 'Use a small radius on dense thumbnails.' } } }
};

/** Medium radius; use it for standard content cards. */
export const MediumRadius: Story = {
  args: { radius: 'md', ratio: '1 / 1' },
  parameters: { docs: { description: { story: 'Use a medium radius for ordinary image cards.' } } }
};

/** Large radius; use it for a prominent hero image. */
export const LargeRadius: Story = {
  args: { radius: 'lg', ratio: '4 / 3' },
  parameters: { docs: { description: { story: 'Use a large radius for a soft, prominent hero.' } } }
};

/** Zoomable image; use it when the details need a larger view. */
export const Zoomable: Story = {
  args: { zoomable: true, ratio: '16 / 9' },
  parameters: { docs: { description: { story: 'Use zoomable for screenshots and documents.' } } }
};

/** Decorative image; use an empty alt when the image adds no information. */
export const Decorative: Story = {
  args: { alt: '' },
  parameters: { docs: { description: { story: 'Use an empty alt for purely decorative images.' } } }
};

/** Failed load; use a fallback to explain a missing image. */
export const Fallback: Story = {
  args: { src: 'data:image/png;base64,AAAA', alt: 'ForgeKC logo', fallback: 'Logo unavailable' },
  parameters: { docs: { description: { story: 'Use a text fallback when the asset may fail to load.' } } }
};

/** Icon variant; use it for a tinted glyph in a navigation row. */
export const IconMode: Story = {
  args: {
    variant: 'icon',
    src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M12 2l2.2 7.1L21 12l-6.8 2.9L12 22l-2.2-7.1L3 12l6.8-2.9z'/%3E%3C/svg%3E",
    alt: 'Launch'
  },
  parameters: { docs: { description: { story: 'Use icon mode for small tinted glyphs.' } } }
};

/** Logo variant; use a dark-theme asset for a header that switches theme. */
export const LogoMode: Story = {
  args: {
    variant: 'logo',
    src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='80' viewBox='0 0 160 40'%3E%3Crect x='2' y='6' width='28' height='28' rx='7' fill='%234f46e5'/%3E%3Cpath d='M10 26V14h10M10 20h8' fill='none' stroke='white' stroke-width='3' stroke-linecap='round'/%3E%3Crect x='40' y='14' width='78' height='12' rx='6' fill='%234f46e5'/%3E%3C/svg%3E",
    srcDark:
      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='80' viewBox='0 0 160 40'%3E%3Crect x='2' y='6' width='28' height='28' rx='7' fill='%23a5b4fc'/%3E%3Cpath d='M10 26V14h10M10 20h8' fill='none' stroke='%230f172a' stroke-width='3' stroke-linecap='round'/%3E%3Crect x='40' y='14' width='78' height='12' rx='6' fill='%23e2e8f0'/%3E%3C/svg%3E",
    alt: 'ForgeKC'
  },
  parameters: { docs: { description: { story: 'Use logo mode with a dark asset for theme switching.' } } }
};

/** CRM account header: a sized, rounded image with a helpful fallback and zoom. */
export const Realistic: Story = {
  args: {
    src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='180' viewBox='0 0 160 90'%3E%3Crect width='160' height='90' fill='%23eef2ff'/%3E%3Ccircle cx='80' cy='45' r='22' fill='%234f46e5'/%3E%3C/svg%3E",
    alt: 'Account workspace cover',
    width: 320,
    height: 180,
    ratio: '16 / 9',
    radius: 'md',
    fit: 'cover',
    zoomable: true,
    fallback: 'Cover image unavailable'
  },
  parameters: { docs: { description: { story: 'Use this configuration for an account cover image.' } } }
};
