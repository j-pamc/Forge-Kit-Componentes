'use client';

import { forwardRef, type ElementType, type HTMLAttributes } from 'react';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

export type ContainerSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';
export type ContainerPadding = 'none' | 'sm' | 'md' | 'lg';
type ContainerPartsProps = PartsProps<'root'>;

export interface ContainerProps extends HTMLAttributes<HTMLElement>, ContainerPartsProps {
  /** Element to render. */
  as?: ElementType;
  /** Maximum content width token. */
  size?: ContainerSize;
  /** Inline padding token. */
  padding?: ContainerPadding;
}

/** A centred readable page/card width. */
export const Container = forwardRef<HTMLElement, ContainerProps>(function Container(inputProps, ref) {
  const props = useDefaults('Container', inputProps);
  const part = useParts<'root'>('container', props);
  const {
    as: Tag = 'div',
    size = 'lg',
    padding = 'md',
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    ...rest
  } = props;
  const root = part('root');

  return withTooltip(
    <Tag
      {...rest}
      ref={ref}
      className={root.className}
      style={root.style}
      data-fkc-size={size}
      data-fkc-padding={padding}
    />,
    tooltip
  );
});

Container.displayName = 'Container';
