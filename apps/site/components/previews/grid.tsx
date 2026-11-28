'use client';

import { Grid, GridItem } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <Grid columns={12} gap="sm">
            <GridItem span={6}>
              <div className="site-preview__card">6 columns</div>
            </GridItem>
            <GridItem span={6}>
              <div className="site-preview__card">6 columns</div>
            </GridItem>
          </Grid>
        </Preview>
      );
}
