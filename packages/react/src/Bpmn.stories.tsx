import type { Meta, StoryObj } from '@storybook/react-vite';
import { Bpmn } from './Bpmn';

const meta = {
  title: 'Components/Bpmn',
  component: Bpmn,
  tags: ['autodocs'],
  args: {
    xml: '<definitions xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL"><process id="p" name="Order handling"><startEvent id="s" name="Order received"/><userTask id="r" name="Review the order"/><exclusiveGateway id="g" name="In stock?"/><serviceTask id="ship" name="Ship the goods"/><task id="back" name="Create a back order"/><endEvent id="e" name="Order closed"/><sequenceFlow id="f1" sourceRef="s" targetRef="r"/><sequenceFlow id="f2" sourceRef="r" targetRef="g"/><sequenceFlow id="f3" sourceRef="g" targetRef="ship" name="yes"/><sequenceFlow id="f4" sourceRef="g" targetRef="back" name="no"/><sequenceFlow id="f5" sourceRef="back" targetRef="ship"/><sequenceFlow id="f6" sourceRef="ship" targetRef="e"/></process></definitions>'
  }
} satisfies Meta<typeof Bpmn>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithExecution: Story = {
  args: {
    execution: {
      nodes: { s: 'done', r: 'done', g: 'done', ship: 'active', back: 'pending', e: 'pending' },
      edges: { f1: 'done', f2: 'done', f3: 'active', f4: 'pending' }
    }
  }
};
export const ParallelPaths: Story = {
  args: {
    xml: '<definitions xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL"><process id="p" name="Fulfilment"><startEvent id="s" name="Paid"/><parallelGateway id="split"/><task id="a" name="Prepare the invoice"/><task id="b" name="Prepare the parcel"/><parallelGateway id="join"/><intermediateThrowEvent id="n" name="Notify the customer"/><endEvent id="e" name="Closed"/><sequenceFlow id="1" sourceRef="s" targetRef="split"/><sequenceFlow id="2" sourceRef="split" targetRef="a"/><sequenceFlow id="3" sourceRef="split" targetRef="b"/><sequenceFlow id="4" sourceRef="a" targetRef="join"/><sequenceFlow id="5" sourceRef="b" targetRef="join"/><sequenceFlow id="6" sourceRef="join" targetRef="n"/><sequenceFlow id="7" sourceRef="n" targetRef="e"/></process></definitions>'
  }
};
export const WithUnsupportedElements: Story = {
  args: {
    xml: '<definitions xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL"><process id="p" name="Review"><startEvent id="s" name="Start"/><subProcess id="sub" name="Inner work"/><endEvent id="e" name="End"/><sequenceFlow id="1" sourceRef="s" targetRef="e"/></process></definitions>'
  }
};
export const WithMinimapAndExport: Story = { args: { minimap: true, export: true } };
export const InvalidXml: Story = { args: { xml: '<definitions' } };
