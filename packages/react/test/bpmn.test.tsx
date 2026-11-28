/**
 * Spec tests — Bpmn (spec/components/Bpmn.md; contract: src/Bpmn/component.json)
 */
import { describe, it, expect, afterEach } from 'vitest';
import { renderToString } from 'react-dom/server';
import { render, screen, cleanup } from '@testing-library/react';
import { Bpmn, type FlowModel } from '../src/entries/diagrams';

afterEach(cleanup);

const NS = 'http://www.omg.org/spec/BPMN/20100524/MODEL';
const xml =
  `<definitions xmlns="${NS}"><process id="p" name="Order handling">` +
  '<startEvent id="s" name="Received"/><userTask id="u" name="Review"/><serviceTask id="v" name="Ship"/>' +
  '<exclusiveGateway id="x" name="In stock?"/><parallelGateway id="par"/><inclusiveGateway id="inc" name="Extras?"/>' +
  '<intermediateCatchEvent id="w" name="Wait"/><endEvent id="e" name="Closed"/>' +
  '<sequenceFlow id="f1" sourceRef="s" targetRef="u"/><sequenceFlow id="f2" sourceRef="u" targetRef="x"/>' +
  '<sequenceFlow id="f3" sourceRef="x" targetRef="v" name="yes"/><sequenceFlow id="f4" sourceRef="x" targetRef="w" name="no"/>' +
  '<sequenceFlow id="f5" sourceRef="w" targetRef="par"/><sequenceFlow id="f6" sourceRef="v" targetRef="par"/>' +
  '<sequenceFlow id="f7" sourceRef="par" targetRef="inc"/>' +
  '<sequenceFlow id="f8" sourceRef="inc" targetRef="e" name="a"/><sequenceFlow id="f9" sourceRef="inc" targetRef="e" name="b"/>' +
  '</process></definitions>';

const node = (id: string) => document.querySelector<SVGGElement>(`.fkc-diagram__node[data-fkc-node="${id}"]`)!;

describe('Bpmn — shapes (rule 1)', () => {
  it('names the diagram from the process and draws every element', () => {
    render(<Bpmn xml={xml} />);
    expect(screen.getByRole('group', { name: 'Order handling' })).toBeTruthy();
    expect(document.querySelectorAll('.fkc-diagram__node')).toHaveLength(8);
    expect(document.querySelector('.fkc-bpmn.fkc-flowchart[data-fkc-notation="bpmn"]')).not.toBeNull();
  });

  it('draws events as ellipses with a thin, double or thick outline', () => {
    render(<Bpmn xml={xml} />);
    expect(node('s').getAttribute('data-fkc-shape')).toBe('ellipse');
    expect(node('s').hasAttribute('data-fkc-outline')).toBe(false);
    expect(node('w').getAttribute('data-fkc-outline')).toBe('double');
    expect(node('w').querySelector('.fkc-diagram__box-inner')).not.toBeNull();
    expect(node('e').getAttribute('data-fkc-outline')).toBe('thick');
  });

  it('draws task icons and gateway markers as shapes, never as letters', () => {
    render(<Bpmn xml={xml} />);
    expect(node('u').querySelector('[data-fkc-icon="user"]')).not.toBeNull();
    expect(node('v').querySelector('[data-fkc-icon="gear"]')).not.toBeNull();
    expect(node('x').querySelector('[data-fkc-marker="exclusive"] path')).not.toBeNull();
    expect(node('par').querySelector('[data-fkc-marker="parallel"] path')).not.toBeNull();
    expect(node('inc').querySelector('[data-fkc-marker="inclusive"] circle')).not.toBeNull();
    for (const id of ['u', 'v', 'x', 'par', 'inc']) expect(node(id).querySelector('.fkc-diagram__glyph')).toBeNull();
    expect(node('x').getAttribute('data-fkc-shape')).toBe('diamond');
  });

  it('centres the gateway marker and draws its label outside the diamond, above-right', () => {
    render(<Bpmn xml={xml} />);
    const marker = node('x').querySelector('[data-fkc-marker="exclusive"]')!;
    expect(marker.getAttribute('transform')).toBe('translate(80 28)');
    const label = node('x').querySelector('.fkc-diagram__label')!;
    expect(label.textContent).toBe('In stock?');
    expect(Number(label.getAttribute('x'))).toBeGreaterThan(80);
    expect(Number(label.getAttribute('y'))).toBeLessThan(0);
  });

  it('draws script, send and receive task icons from a model', () => {
    const tasks: FlowModel = {
      version: 1,
      notation: 'bpmn',
      nodes: [
        { id: 'script', kind: 'scriptTask', label: 'Script' },
        { id: 'send', kind: 'sendTask', label: 'Send' },
        { id: 'receive', kind: 'receiveTask', label: 'Receive' }
      ],
      edges: []
    };
    render(<Bpmn model={tasks} validate={false} />);
    expect(node('script').querySelector('[data-fkc-icon="script"]')).not.toBeNull();
    expect(node('send').querySelector('[data-fkc-icon="envelope"]')).not.toBeNull();
    expect(node('receive').querySelector('[data-fkc-icon="envelope-open"]')).not.toBeNull();
  });

  it('draws a clock inside a timer event', () => {
    const timerXml =
      `<definitions xmlns="${NS}"><process id="p">` +
      '<startEvent id="s"/><intermediateCatchEvent id="w" name="Wait"><timerEventDefinition/></intermediateCatchEvent><endEvent id="e"/>' +
      '<sequenceFlow id="f1" sourceRef="s" targetRef="w"/><sequenceFlow id="f2" sourceRef="w" targetRef="e"/>' +
      '</process></definitions>';
    render(<Bpmn xml={timerXml} />);
    expect(node('w').querySelector('[data-fkc-event="timer"]')).not.toBeNull();
  });

  it('puts the kind in the accessible name', () => {
    render(<Bpmn xml={xml} />);
    expect(node('u').getAttribute('aria-label')).toBe('Review. user task');
    expect(node('x').getAttribute('aria-label')).toBe('In stock?. exclusive gateway');
    expect(node('par').getAttribute('aria-label')).toBe('parallel gateway');
    expect(node('w').getAttribute('aria-label')).toBe('Wait. intermediate event');
  });
});

describe('Bpmn — validation (rule 3, 4)', () => {
  it('finds nothing wrong in a sound process', () => {
    render(<Bpmn xml={xml} />);
    expect(document.querySelector('.fkc-flowchart__issues')).toBeNull();
  });

  it('does not ask a parallel gateway for labelled branches', () => {
    const parallel = xml.replace(
      '<sequenceFlow id="f7" sourceRef="par" targetRef="inc"/>',
      '<sequenceFlow id="f7" sourceRef="par" targetRef="inc"/><sequenceFlow id="f7b" sourceRef="par" targetRef="e"/>'
    );
    render(<Bpmn xml={parallel} />);
    expect(document.querySelector('.fkc-flowchart__issues')).toBeNull();
  });

  it('reports what the reader left out as warnings in the same panel', () => {
    const odd = xml.replace('<endEvent', '<subProcess id="sub" name="Inner"/><boundaryEvent id="b" attachedToRef="sub"/><endEvent');
    render(<Bpmn xml={odd} />);
    const panel = document.querySelector('.fkc-flowchart__issues')!;
    expect(panel.textContent).toContain('The element subProcess is not supported and was left out.');
    expect(panel.textContent).toContain('The element boundaryEvent is not supported and was left out.');
    expect(screen.getByRole('status').textContent).toBe('0 errors, 2 warnings');
  });
});

describe('Bpmn — sources', () => {
  it('shows an alert for XML that cannot be read', () => {
    render(<Bpmn xml="<definitions" />);
    expect(screen.getByRole('alert').textContent).toContain('The text is not valid XML.');
    expect(document.querySelector('svg')).toBeNull();
  });

  it('shows an alert for a document that is not BPMN', () => {
    render(<Bpmn xml="<html/>" />);
    expect(screen.getByRole('alert').textContent).toContain('The root element is not definitions.');
  });

  it('prefers the model, then the XML, then the JSON', () => {
    const model: FlowModel = { version: 1, notation: 'bpmn', name: 'From model', nodes: [{ id: 'a', kind: 'startEvent', label: 'A' }], edges: [] };
    const json = JSON.stringify({ ...model, name: 'From json' });
    const { rerender } = render(<Bpmn model={model} xml={xml} json={json} />);
    expect(screen.getByRole('group', { name: 'From model' })).toBeTruthy();
    rerender(<Bpmn xml={xml} json={json} />);
    expect(screen.getByRole('group', { name: 'Order handling' })).toBeTruthy();
    rerender(<Bpmn json={json} />);
    expect(screen.getByRole('group', { name: 'From json' })).toBeTruthy();
  });

  it('falls back to the registry name for a process without one', () => {
    render(<Bpmn xml={`<definitions xmlns="${NS}"><process id="p"><startEvent id="s"/></process></definitions>`} />);
    expect(screen.getByRole('group', { name: 'Process' })).toBeTruthy();
  });

  it('shows execution state like Flowchart', () => {
    render(<Bpmn xml={xml} execution={{ nodes: { u: 'active' }, edges: { f2: 'active' } }} />);
    expect(node('u').getAttribute('aria-label')).toBe('Review. user task. Active');
    expect(document.querySelector('path[data-fkc-state="active"]')).not.toBeNull();
  });
});

describe('Bpmn — server rendering', () => {
  it('renders an empty busy container on the server for XML, so hydration agrees', () => {
    const html = renderToString(<Bpmn xml={xml} />);
    expect(html).toContain('aria-busy="true"');
    expect(html).not.toContain('<svg');
    expect(html).not.toContain('could not be read');
  });

  it('renders a model on the server', () => {
    const model: FlowModel = { version: 1, notation: 'bpmn', name: 'Served', nodes: [{ id: 'a', kind: 'startEvent', label: 'A' }], edges: [] };
    expect(renderToString(<Bpmn model={model} />)).toContain('<svg');
  });
});
