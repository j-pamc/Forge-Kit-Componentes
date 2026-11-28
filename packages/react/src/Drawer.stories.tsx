import type { Meta, StoryObj } from '@storybook/react-vite';
import { Drawer } from './Drawer';

const meta = {
  title: 'Overlays/Drawer',
  component: Drawer,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A side or bottom panel for contextual work. The panel slides in from its side and slides back out before it unmounts.'
      }
    }
  }
} satisfies Meta<typeof Drawer>;

export default meta;
type Story = StoryObj<typeof meta>;

// Literal args only: these stories are also the examples rendered by the docs site.
export const RightSideWithForm: Story = {
  args: {
    title: 'Edit project',
    description: 'Change the details, then save your changes.',
    side: 'end',
    size: 'md',
    children: 'Project name, priority and owner fields, with a priority select.',
    footerActions: [
      { label: 'Cancel', variant: 'secondary' },
      { label: 'Save', variant: 'primary' }
    ]
  }
};

export const LeftNavigation: Story = {
  args: {
    title: 'Sections',
    side: 'start',
    size: 'sm',
    children: 'Overview, Tasks and Team links stay in reach without leaving the page.'
  }
};

export const BottomSheetOnMobile: Story = {
  args: {
    title: 'Filters',
    description: 'Swipe down to close.',
    side: 'bottom',
    size: 'md',
    children: 'Filter controls',
    footerActions: [{ label: 'Apply', variant: 'primary' }]
  }
};

export const Sizes: Story = {
  args: {
    title: 'A large drawer',
    description: 'Small, medium, large and full are the four panel sizes.',
    side: 'end',
    size: 'lg',
    children: 'The body scrolls while the header and the action footer stay in place.'
  }
};
