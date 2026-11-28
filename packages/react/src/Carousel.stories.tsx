import type { Meta, StoryObj } from '@storybook/react-vite';
import { Carousel } from './Carousel';

const meta = {
  title: 'Components/Carousel',
  component: Carousel,
  tags: ['autodocs'],
  args: {
    label: 'Product highlights',
    slides: [
      {
        id: 'pipeline',
        image: '/samples/mountains.svg',
        alt: 'Pipeline overview chart',
        caption: 'Pipeline overview — every open deal in one view'
      },
      {
        id: 'contacts',
        image: '/samples/ocean.svg',
        alt: 'Contact list on a blue background',
        caption: 'Contacts — find the right stakeholder quickly'
      },
      {
        id: 'reports',
        image: '/samples/dunes.svg',
        alt: 'Sales report on a warm background',
        caption: 'Reports — share a sales summary in one click'
      },
      {
        id: 'tasks',
        image: '/samples/forest.svg',
        alt: 'Task board on a green background',
        caption: 'Tasks — keep the sprint moving'
      }
    ]
  }
} satisfies Meta<typeof Carousel>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Default slides; use controls and indicators for a short guided tour. */
export const Default: Story = {
  parameters: { docs: { description: { story: 'Use the default carousel for a small set of promotional slides.' } } }
};

/** Auto-advancing loop; use it for a hands-free showcase. */
export const Loop: Story = {
  args: { loop: true, autoPlay: true, interval: 4000 },
  parameters: { docs: { description: { story: 'Use auto-play with loop for a passive showcase.' } } }
};

/** No arrows; use it when navigation is handled elsewhere. */
export const WithoutControls: Story = {
  args: { showControls: false },
  parameters: { docs: { description: { story: 'Hide controls when a separate navigation already exists.' } } }
};

/** Thumbnail strip; use it when users need to jump between slides. */
export const Thumbnails: Story = {
  args: { thumbnails: true },
  parameters: { docs: { description: { story: 'Use thumbnails to make slides directly selectable.' } } }
};

/** Fullscreen viewer; use it for large images that need a closer look. */
export const Fullscreen: Story = {
  args: { fullscreen: true },
  parameters: { docs: { description: { story: 'Use fullscreen when the slide content needs more space.' } } }
};

/** Contained images; use them when the whole picture must stay visible. */
export const Contained: Story = {
  args: { fit: 'contain', aspectRatio: '4 / 3' },
  parameters: { docs: { description: { story: 'Use contain with a tall aspect ratio for full images.' } } }
};

/** Gallery mode: thumbnails, counter and a fullscreen dialog. */
export const Gallery: Story = {
  args: { thumbnails: true, fullscreen: true, fit: 'contain', aspectRatio: '4 / 3' },
  parameters: { docs: { description: { story: 'Use gallery mode for an image library.' } } }
};

/** CRM release tour with named slides, captions, thumbnails and looping. */
export const Realistic: Story = {
  args: {
    label: 'What is new in the CRM',
    loop: true,
    showControls: true,
    showIndicators: true,
    thumbnails: true,
    aspectRatio: '16 / 9'
  },
  parameters: { docs: { description: { story: 'Use this configuration for a release tour on a dashboard.' } } }
};
