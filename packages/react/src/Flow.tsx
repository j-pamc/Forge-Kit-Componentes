'use client';

import { forwardRef, useEffect, useMemo, useState, type ComponentType, type Ref } from 'react';
import { messagesFor } from '@forgekc/core';
import { useForgeKC } from './context';
import { parseBpmnXml } from './Flowchart/bpmn-xml';
import { FlowView, type FlowViewProps } from './Flowchart/FlowView';
import { parseFlowJson } from './Flowchart/json';
import type { FlowExecution, FlowKind, FlowModel, FlowNotation, FlowParseResult } from './Flowchart/model';
import type { FlowIssue } from './Flowchart/validate';
import type { FlowEditorViewProps } from './Flow/editor';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { colorStyle } from './color-props';

/** The editing surface supplied by the flow-editor entry (or passed explicitly); keeps its code out of the diagrams entry. */
export type FlowEditorComponent = ComponentType<FlowEditorViewProps & { ref?: Ref<HTMLDivElement> }>;

type FlowPartsProps = PartsProps<'root'>;

export interface FlowProps
  extends Omit<
    FlowViewProps,
    | 'model'
    | 'errors'
    | 'warnings'
    | 'label'
    | 'execution'
    | 'onNodeMove'
    | 'fitKey'
    | 'selected'
    | 'onSelect'
    | 'onChange'
    | 'defaultValue'
  >,
    FlowPartsProps {
  /** The model to draw or edit (controlled); wins over `source`. */
  value?: FlowModel;
  /** The model to start from when `value` is not given (uncontrolled); wins over `source`. */
  defaultValue?: FlowModel;
  /** Called with the new model after every edit (only in edit mode). */
  onChange?: (model: FlowModel) => void;
  /** Alternative input: flow JSON or BPMN XML, detected by the leading `<`; ignored when a model is given. */
  source?: string;
  /** Shapes and markers to draw; the model itself keeps its own notation (default `flowchart`). */
  notation?: FlowNotation;
  /** Shows the palette, the handles and the inspector (default false). */
  editable?: boolean;
  /** The kinds offered by the palette in edit mode (default every kind of the notation). */
  kinds?: FlowKind[];
  /** State of a run, drawn on the nodes and the lines. */
  execution?: FlowExecution;
  /** Checks the model and shows the problems (default true). */
  validate?: boolean;
  /** Called with the issues when the list changes. */
  onIssues?: (issues: FlowIssue[]) => void;
  /** Id of the selected node. */
  selected?: string;
  /** Initial selected node when uncontrolled. */
  defaultSelected?: string;
  /** Called with the id of the selected node, or null when the selection is cleared. */
  onSelect?: (id: string | null) => void;
  /** Accessible name of the figure. */
  label?: string;
  /** Disables every editing control and the moving of nodes (only in edit mode). */
  readOnly?: boolean;
  /** How many steps back undo can go (defaults to 100). */
  historyLimit?: number;
  /**
   * The editing surface used when `editable` is set. The flow-editor entry supplies it so that this module can stay free of
   * Input, Select and the editing operations. Without one, Flow renders the read-only view.
   */
  editor?: FlowEditorComponent;
  /** Which registry namespace supplies the fallback label (defaults to `notation`). @internal */
  labelNamespace?: FlowNotation;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const FLOW_TEXTS = messagesFor('flowchart');
const BPMN_TEXTS = messagesFor('bpmn');

const NO_SOURCE: FlowParseResult = { model: null, errors: [{ code: 'no-source' }], warnings: [] };
const NO_MODE_SOURCE: FlowParseResult = { model: null, errors: [], warnings: [] };

/**
 * One component for process diagrams: the same model shown as a flowchart or as BPMN, read-only or as an editor
 * (spec: spec/components/Flow.md).
 */
export const Flow = forwardRef<HTMLDivElement, FlowProps>(function Flow(
  inputProps,
  ref
) {
  const props = useDefaults('Flow', inputProps);
  const part = useParts<'root'>('flow', props);
  const {
    value,
    defaultValue,
    onChange,
    source,
    notation: notationProp,
    editable = false,
    kinds,
    execution,
    validate,
    onIssues,
    selected,
    defaultSelected,
    onSelect,
    label,
    readOnly = false,
    historyLimit,
    editor,
    labelNamespace,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip: _tooltip,
    color: _color,
    background: _background,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const root = part('root', { style: colorStyle('flow', props.color, props.background) });
  const notation = notationProp ?? 'flowchart';

  const hasModel = value !== undefined || defaultValue !== undefined;
  const xmlSource = !hasModel && typeof source === 'string' && source.trimStart().startsWith('<') ? source : undefined;

  // DOMParser is a browser API: XML is read after mounting, so the server and the first client render agree.
  const [xmlResult, setXmlResult] = useState<FlowParseResult | null>(null);
  useEffect(() => {
    setXmlResult(xmlSource === undefined ? null : parseBpmnXml(xmlSource));
  }, [xmlSource]);

  // `editable` without an editor used to fall back silently; make the contract explicit in development.
  useEffect(() => {
    if (process.env.NODE_ENV === 'production') return;
    if (editable && !editor) {
      console.error('[ForgeKC] <Flow editable> requires an `editor`; rendering read-only.');
    }
  }, [editable, editor]);

  const waiting = !hasModel && xmlSource !== undefined && xmlResult === null;

  const parsed = useMemo<FlowParseResult>(() => {
    if (hasModel) return NO_MODE_SOURCE;
    if (typeof source !== 'string') return NO_SOURCE;
    if (xmlSource !== undefined) return xmlResult ?? NO_SOURCE;
    return parseFlowJson(source);
  }, [hasModel, source, xmlSource, xmlResult]);

  const model = hasModel ? (value ?? defaultValue)! : parsed.model;
  const displayModel = useMemo(
    () => (model && model.notation !== notation ? { ...model, notation } : model),
    [model, notation]
  );

  if (waiting) {
    const busyClassName = [
      'fkc-flowchart',
      notation === 'bpmn' ? 'fkc-bpmn' : '',
      root.className
    ].filter(Boolean).join(' ');
    return <div ref={ref} className={busyClassName} style={root.style} aria-busy="true" />;
  }

  if (editable && editor) {
    const Editor = editor;
    const editorDefault = hasModel ? defaultValue : parsed.model ?? undefined;
    return (
      <Editor
        {...rest}
        ref={ref}
        value={value}
        defaultValue={editorDefault}
        onChange={onChange}
        label={label}
        kinds={kinds}
        notation={notationProp}
        selected={selected}
        defaultSelected={defaultSelected}
        onSelect={onSelect}
        readOnly={readOnly}
        historyLimit={historyLimit}
        validate={validate}
        onIssues={onIssues}
        className={root.className}
        style={root.style}
      />
    );
  }

  const namespace = labelNamespace ?? notation;
  const fallbackLabel =
    namespace === 'bpmn' ? ctxTexts?.['bpmn.label'] ?? BPMN_TEXTS.label : ctxTexts?.['flowchart.label'] ?? FLOW_TEXTS.label;
  const viewClassName = [notation === 'bpmn' ? 'fkc-bpmn' : '', root.className]
    .filter(Boolean)
    .join(' ');

  return (
    <FlowView
      {...rest}
      ref={ref}
      className={viewClassName}
      style={root.style}
      model={displayModel}
      errors={parsed.errors}
      warnings={parsed.warnings}
      label={label ?? model?.name ?? fallbackLabel}
      execution={execution}
      validate={validate}
      onIssues={onIssues}
      selected={selected}
      defaultSelected={defaultSelected}
      onSelect={onSelect ?? undefined}
    />
  );
});

Flow.displayName = 'Flow';
