'use client';

import { useState } from 'react';
import {
  Grid,
  Select,
  Slider,
  Stack,
  Text,
  type SliderValue,
  type StackAlign,
  type StackDirection,
  type StackGap,
  type StackJustify
} from '@forgekc/react';
import { CodeBlock } from './code-block';

const directionOptions = [
  { value: 'row', label: 'Row' },
  { value: 'column', label: 'Column' }
];

const gapOptions = [
  { value: 'none', label: 'None' },
  { value: 'xs', label: 'XS' },
  { value: 'sm', label: 'SM' },
  { value: 'md', label: 'MD' },
  { value: 'lg', label: 'LG' },
  { value: 'xl', label: 'XL' }
];

const alignOptions = [
  { value: 'start', label: 'Start' },
  { value: 'center', label: 'Center' },
  { value: 'end', label: 'End' },
  { value: 'stretch', label: 'Stretch' },
  { value: 'baseline', label: 'Baseline' }
];

const justifyOptions = [
  { value: 'start', label: 'Start' },
  { value: 'center', label: 'Center' },
  { value: 'end', label: 'End' },
  { value: 'between', label: 'Between' },
  { value: 'around', label: 'Around' }
];

const wrapOptions = [
  { value: 'no', label: 'No' },
  { value: 'yes', label: 'Yes' }
];

const colors = [
  { background: 'var(--fkc-color-primary)', color: 'var(--fkc-color-on-primary)' },
  { background: 'var(--fkc-color-info)', color: 'var(--fkc-color-on-info)' },
  { background: 'var(--fkc-color-success)', color: 'var(--fkc-color-on-success)' },
  { background: 'var(--fkc-color-warning)', color: 'var(--fkc-color-on-warning)' },
  { background: 'var(--fkc-color-danger)', color: 'var(--fkc-color-on-danger)' },
  { background: 'var(--fkc-color-primary)', color: 'var(--fkc-color-on-primary)' }
];

function Box({ index }: { index: number }) {
  const palette = colors[index % colors.length]!;
  return (
    <div
      style={{
        minInlineSize: 0,
        minBlockSize: `${2 + (index % 3) * 0.75}rem`,
        padding: 'var(--fkc-space-3)',
        borderRadius: 'var(--fkc-radius-sm)',
        ...palette,
        textAlign: 'center',
        fontWeight: 600
      }}
    >
      {index + 1}
    </div>
  );
}

const boxes = Array.from({ length: 6 }, (_, index) => <Box key={index} index={index} />);

const number = (value: SliderValue): number => (typeof value === 'number' ? value : value[0]);

const pick = (setter: (value: string) => void) => (value: string | undefined) => {
  if (value) setter(value);
};

/** Interactive Stack and Grid demo for the Layout guide. */
export function LayoutPlayground() {
  const [direction, setDirection] = useState<StackDirection>('row');
  const [gap, setGap] = useState<StackGap>('md');
  const [align, setAlign] = useState<StackAlign>('stretch');
  const [justify, setJustify] = useState<StackJustify>('start');
  const [wrap, setWrap] = useState('no');
  const [columns, setColumns] = useState(3);

  const stackCode = `<Stack direction="${direction}" gap="${gap}" align="${align}" justify="${justify}"${
    wrap === 'yes' ? ' wrap' : ''
  }>
${Array.from({ length: 6 }, (_, index) => `  <div className="box">${index + 1}</div>`).join('\n')}
</Stack>`;

  const gridCode = `<Grid columns={${columns}} gap="${gap}">
${Array.from({ length: 6 }, (_, index) => `  <div className="box">${index + 1}</div>`).join('\n')}
</Grid>`;

  return (
    <div className="site-playground" style={{ display: 'grid', gap: 'var(--fkc-space-4)' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(11rem, 1fr))',
          gap: 'var(--fkc-space-3)'
        }}
      >
        <Select
          label="Direction"
          options={directionOptions}
          value={direction}
          onChange={pick((value) => setDirection(value as StackDirection))}
        />
        <Select
          label="Gap"
          options={gapOptions}
          value={gap}
          onChange={pick((value) => setGap(value as StackGap))}
        />
        <Select
          label="Align"
          options={alignOptions}
          value={align}
          onChange={pick((value) => setAlign(value as StackAlign))}
        />
        <Select
          label="Justify"
          options={justifyOptions}
          value={justify}
          onChange={pick((value) => setJustify(value as StackJustify))}
        />
        <Select
          label="Wrap"
          options={wrapOptions}
          value={wrap}
          onChange={pick(setWrap)}
        />
        <Slider
          label="Grid columns"
          min={1}
          max={12}
          step={1}
          value={columns}
          onChange={(value) => setColumns(number(value))}
          showValue
          fullWidth
        />
      </div>

      <div className="site-preview">
        <Text as="span" size="sm" color="muted">
          Stack
        </Text>
        <Stack direction={direction} gap={gap} align={align} justify={justify} wrap={wrap === 'yes'}>
          {boxes}
        </Stack>
      </div>

      <div className="site-preview">
        <Text as="span" size="sm" color="muted">
          Grid, {columns} columns
        </Text>
        <Grid columns={columns} gap={gap}>
          {boxes}
        </Grid>
      </div>

      <CodeBlock code={`${stackCode}\n\n${gridCode}`} />
    </div>
  );
}
