import type { Meta, StoryObj } from '@storybook/react-vite';
import { Galleria } from './Galleria';

const meta = {
  title: 'Components/Galleria',
  component: Galleria,
  tags: ['autodocs'],
  args: {
    label: 'Project photos',
    images: [
      {
        id: 'workspace',
        src: '/samples/mountains.svg',
        alt: 'Team workspace at dawn',
        caption: 'Workspace — the shared project view'
      },
      {
        id: 'board',
        src: '/samples/ocean.svg',
        alt: 'Sprint board with blue lanes',
        caption: 'Board — work in progress at a glance'
      },
      {
        id: 'report',
        src: '/samples/dunes.svg',
        alt: 'Quarterly report in warm tones',
        caption: 'Report — the quarterly sales summary'
      },
      {
        id: 'review',
        src: '/samples/forest.svg',
        alt: 'Review meeting in a green room',
        caption: 'Review — the weekly design critique'
      }
    ]
  }
} satisfies Meta<typeof Galleria>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Default gallery; use it when thumbnails help users browse. */
export const Default: Story = {
  parameters: { docs: { description: { story: 'Use the default gallery for a small photo set.' } } }
};

/** No thumbnails; use it when the image count is small and captions carry the meaning. */
export const WithoutThumbnails: Story = {
  args: { showThumbnails: false },
  parameters: { docs: { description: { story: 'Hide thumbnails when there is only one important image.' } } }
};

/** Cover fit; use it for wide hero shots that can crop safely. */
export const CoverFit: Story = {
  args: { fit: 'cover', aspectRatio: '16 / 9' },
  parameters: { docs: { description: { story: 'Use cover for wide images where cropping is safe.' } } }
};

/** Auto-advancing gallery; use it for an unattended showcase. */
export const AutoPlay: Story = {
  args: { autoPlay: true, interval: 4000 },
  parameters: { docs: { description: { story: 'Use auto-play for a gallery that runs without interaction.' } } }
};

/** Third image selected; use a controlled start when a deep link points at one photo. */
export const ThirdImage: Story = {
  args: { defaultIndex: 2 },
  parameters: { docs: { description: { story: 'Set the initial index when a link targets one image.' } } }
};

/** CRM proposal gallery with captions, thumbnails and a contained 4 by 3 stage. */
export const Realistic: Story = {
  args: {
    label: 'Proposal photos',
    images: [
      {
        id: 'office',
        src: '/samples/city.svg',
        alt: 'Customer office at night',
        caption: 'Kickoff at the customer office',
        thumbnail: '/samples/city.svg'
      },
      {
        id: 'whiteboard',
        src: '/samples/aurora.svg',
        alt: 'Workshop notes under coloured light',
        caption: 'Discovery workshop notes'
      },
      {
        id: 'team',
        src: '/samples/forest.svg',
        alt: 'Delivery team together',
        caption: 'Delivery team after the launch'
      }
    ],
    fit: 'contain',
    showThumbnails: true,
    aspectRatio: '4 / 3'
  },
  parameters: { docs: { description: { story: 'Use this configuration for a customer proposal gallery.' } } }
};
