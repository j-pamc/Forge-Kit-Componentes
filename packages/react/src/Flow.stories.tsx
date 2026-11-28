import type { Meta, StoryObj } from '@storybook/react-vite';
import { Flow } from './Flow';

const meta = {
  title: 'Components/Flow',
  component: Flow,
  tags: ['autodocs'],
  args: { label: 'Expense approval' }
} satisfies Meta<typeof Flow>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Read-only flowchart: a receipt is checked, paid or sent back. */
export const Default: Story = {
  args: {
    defaultValue: {
      version: 1,
      notation: 'flowchart',
      name: 'Expense approval',
      nodes: [
        { id: 'start', kind: 'start', label: 'Receipt received' },
        { id: 'check', kind: 'process', label: 'Check the receipt' },
        { id: 'ok', kind: 'decision', label: 'Valid?' },
        { id: 'pay', kind: 'io', label: 'Send the payment' },
        { id: 'reject', kind: 'process', label: 'Ask for a new receipt' },
        { id: 'end', kind: 'end', label: 'Done' }
      ],
      edges: [
        { id: 'e1', from: 'start', to: 'check' },
        { id: 'e2', from: 'check', to: 'ok' },
        { id: 'e3', from: 'ok', to: 'pay', label: 'yes' },
        { id: 'e4', from: 'ok', to: 'reject', label: 'no' },
        { id: 'e5', from: 'pay', to: 'end' },
        { id: 'e6', from: 'reject', to: 'check' }
      ]
    }
  }
};

/** BPMN XML is parsed after mount and drawn with the bpmn notation. */
export const Bpmn: Story = {
  args: {
    label: 'Order handling',
    notation: 'bpmn',
    source:
      '<definitions xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL"><process id="p" name="Order handling"><startEvent id="s" name="Order received"/><userTask id="r" name="Review the order"/><exclusiveGateway id="g" name="In stock?"/><serviceTask id="ship" name="Ship the goods"/><task id="back" name="Create a back order"/><endEvent id="e" name="Order closed"/><sequenceFlow id="f1" sourceRef="s" targetRef="r"/><sequenceFlow id="f2" sourceRef="r" targetRef="g"/><sequenceFlow id="f3" sourceRef="g" targetRef="ship" name="yes"/><sequenceFlow id="f4" sourceRef="g" targetRef="back" name="no"/><sequenceFlow id="f5" sourceRef="back" targetRef="ship"/><sequenceFlow id="f6" sourceRef="ship" targetRef="e"/></process></definitions>'
  }
};

/** Editable mode with the palette, handles and inspector from the flow-editor entry. */
export const Editable: Story = {
  args: {
    editable: true,
    defaultValue: {
      version: 1,
      notation: 'flowchart',
      name: 'Expense approval',
      nodes: [
        { id: 'start', kind: 'start', label: 'Receipt received' },
        { id: 'check', kind: 'process', label: 'Check the receipt' },
        { id: 'ok', kind: 'decision', label: 'Valid?' },
        { id: 'pay', kind: 'io', label: 'Send the payment' },
        { id: 'end', kind: 'end', label: 'Done' }
      ],
      edges: [
        { id: 'e1', from: 'start', to: 'check' },
        { id: 'e2', from: 'check', to: 'ok' },
        { id: 'e3', from: 'ok', to: 'pay', label: 'yes' },
        { id: 'e4', from: 'ok', to: 'end', label: 'no' },
        { id: 'e5', from: 'pay', to: 'end' }
      ]
    }
  }
};

/** A controlled model: the host owns the value. */
export const WithValue: Story = {
  args: {
    label: 'Deal approval',
    value: {
      version: 1,
      notation: 'flowchart',
      name: 'Deal approval',
      nodes: [
        { id: 'new', kind: 'start', label: 'Deal created' },
        { id: 'review', kind: 'process', label: 'Review the deal' },
        { id: 'signed', kind: 'end', label: 'Contract signed' }
      ],
      edges: [
        { id: 'e1', from: 'new', to: 'review' },
        { id: 'e2', from: 'review', to: 'signed' }
      ]
    }
  }
};

/** Editing controls are disabled: the model can be read but not changed. */
export const ReadOnly: Story = {
  args: {
    editable: true,
    readOnly: true,
    label: 'Read-only approval flow',
    defaultValue: {
      version: 1,
      notation: 'flowchart',
      name: 'Expense approval',
      nodes: [
        { id: 'start', kind: 'start', label: 'Submitted' },
        { id: 'review', kind: 'process', label: 'Manager review' },
        { id: 'end', kind: 'end', label: 'Approved' }
      ],
      edges: [
        { id: 'e1', from: 'start', to: 'review' },
        { id: 'e2', from: 'review', to: 'end' }
      ]
    }
  }
};

/** Node and edge states are painted over the diagram. */
export const WithExecution: Story = {
  args: {
    label: 'Approval progress',
    execution: {
      nodes: { start: 'done', check: 'done', ok: 'active', pay: 'pending', end: 'pending' },
      edges: { e1: 'done', e2: 'done', e3: 'pending' }
    },
    defaultValue: {
      version: 1,
      notation: 'flowchart',
      name: 'Expense approval',
      nodes: [
        { id: 'start', kind: 'start', label: 'Submitted' },
        { id: 'check', kind: 'process', label: 'Check the receipt' },
        { id: 'ok', kind: 'decision', label: 'Valid?' },
        { id: 'pay', kind: 'io', label: 'Send payment' },
        { id: 'end', kind: 'end', label: 'Done' }
      ],
      edges: [
        { id: 'e1', from: 'start', to: 'check' },
        { id: 'e2', from: 'check', to: 'ok' },
        { id: 'e3', from: 'ok', to: 'pay', label: 'yes' },
        { id: 'e4', from: 'pay', to: 'end' }
      ]
    }
  }
};

/** A node selected by id gets the selected presentation. */
export const WithSelection: Story = {
  args: {
    label: 'Selected step',
    selected: 'check',
    defaultValue: {
      version: 1,
      notation: 'flowchart',
      name: 'Expense approval',
      nodes: [
        { id: 'start', kind: 'start', label: 'Submitted' },
        { id: 'check', kind: 'process', label: 'Check the receipt' },
        { id: 'end', kind: 'end', label: 'Done' }
      ],
      edges: [
        { id: 'e1', from: 'start', to: 'check' },
        { id: 'e2', from: 'check', to: 'end' }
      ]
    }
  }
};

/** Malformed source is reported through the parse-error list. */
export const InvalidSource: Story = {
  args: { label: 'Broken process', source: '{ "version": 1, "nodes": ' }
};

/** A model with no nodes yet. */
export const Empty: Story = {
  args: {
    label: 'Empty process',
    defaultValue: { version: 1, notation: 'flowchart', name: 'Empty process', nodes: [], edges: [] }
  }
};

/** A CRM approval process with a saved selection and live execution state. */
export const Realistic: Story = {
  args: {
    label: 'Enterprise deal approval',
    notation: 'flowchart',
    selected: 'finance',
    execution: {
      nodes: { submitted: 'done', credit: 'done', finance: 'active', signed: 'pending' },
      edges: { e1: 'done', e2: 'done' }
    },
    validate: true,
    defaultValue: {
      version: 1,
      notation: 'flowchart',
      name: 'Enterprise deal approval',
      nodes: [
        { id: 'submitted', kind: 'start', label: 'Deal submitted' },
        { id: 'credit', kind: 'process', label: 'Credit check' },
        { id: 'finance', kind: 'decision', label: 'Over 50,000?' },
        { id: 'manager', kind: 'process', label: 'Manager approval' },
        { id: 'signed', kind: 'end', label: 'Contract signed' }
      ],
      edges: [
        { id: 'e1', from: 'submitted', to: 'credit' },
        { id: 'e2', from: 'credit', to: 'finance' },
        { id: 'e3', from: 'finance', to: 'manager', label: 'yes' },
        { id: 'e4', from: 'manager', to: 'signed' },
        { id: 'e5', from: 'finance', to: 'signed', label: 'no' }
      ]
    }
  }
};
